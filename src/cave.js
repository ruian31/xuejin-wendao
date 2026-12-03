export const caveCrops = {
  frost: { id: 'frost', name: '寒霜草', seedId: 'frost_seed', itemId: 'frost_herb', minutes: 4, yield: 2 },
  ember: { id: 'ember', name: '赤炎花', seedId: 'ember_seed', itemId: 'ember_bloom', minutes: 5, yield: 2 },
  thunder: { id: 'thunder', name: '紫雷藤', seedId: 'thunder_seed', itemId: 'thunder_vine', minutes: 6, yield: 2 },
};

export const cavePlots = ['plot-1', 'plot-2', 'plot-3'];

const storageKey = 'xuejin-cave';
const minute = 60_000;
const capHours = 8;
const maxOffline = capHours * 60 * minute;
const cyclesPerHerb = 4;
const veins = [
  null,
  { id: 1, name: '初醒灵脉', cost: 0, growthScale: 1, bonusYield: 0, cadenceMinutes: 30, meditationItem: 'frost_herb' },
  { id: 2, name: '暖泉灵脉', cost: 140, growthScale: .86, bonusYield: 0, cadenceMinutes: 24, meditationItem: 'ember_bloom' },
  { id: 3, name: '引雷灵脉', cost: 320, growthScale: .72, bonusYield: 1, cadenceMinutes: 20, meditationItem: 'thunder_vine' },
];

const isTime = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
const isRank = (value) => Number.isInteger(value) && value > 0 && value < veins.length;

function decode(raw, at) {
  const initial = { version: 1, rank: 1, meditateAt: at, herbProgress: 0, plots: {} };
  try {
    const data = JSON.parse(raw);
    if (data?.version !== 1) return initial;
    const plots = {};
    for (const id of cavePlots) {
      const plot = data.plots?.[id];
      if (plot && Object.hasOwn(caveCrops, plot.cropId) && isTime(plot.plantedAt) && isRank(plot.rank)) {
        plots[id] = { cropId: plot.cropId, plantedAt: plot.plantedAt, rank: plot.rank };
      }
    }
    return {
      ...initial, plots,
      rank: isRank(data.rank) ? data.rank : 1,
      meditateAt: isTime(data.meditateAt) ? data.meditateAt : at,
      herbProgress: Number.isInteger(data.herbProgress) && data.herbProgress >= 0 && data.herbProgress < cyclesPerHerb ? data.herbProgress : 0,
    };
  } catch {
    return initial;
  }
}

function plotState(id, plot, at) {
  if (!plot) return { id, cropId: null, crop: null, ready: false, remainingMs: 0, plantedAt: null, readyAt: null, quantity: 0 };
  const crop = caveCrops[plot.cropId];
  const vein = veins[plot.rank];
  const readyAt = plot.plantedAt + Math.round(crop.minutes * minute * vein.growthScale);
  return {
    id, cropId: crop.id, crop, ready: readyAt <= at, remainingMs: Math.max(0, readyAt - at),
    plantedAt: plot.plantedAt, readyAt, quantity: crop.yield + vein.bonusYield,
  };
}

export function createCaveJourney(getStorage = () => globalThis.localStorage, now = () => Date.now()) {
  const time = () => Math.max(0, Math.min(8.64e15, Math.floor(Number(now()) || 0)));
  let profile = decode(null, time());
  let fromStorage;
  let saved = true;
  let transacting = false;

  function sync() {
    if (!saved || transacting) return;
    try {
      const raw = getStorage().getItem(storageKey);
      if (raw !== fromStorage) {
        profile = decode(raw, time());
        fromStorage = raw;
      }
    } catch {
      // An inaccessible save leaves the current session in memory.
    }
  }

  function save() {
    try {
      const raw = JSON.stringify(profile);
      getStorage().setItem(storageKey, raw);
      fromStorage = raw;
      saved = true;
    } catch {
      saved = false;
    }
  }

  sync();
  if (!fromStorage) save();

  function meditationAt(at) {
    const vein = veins[profile.rank];
    const cadence = vein.cadenceMinutes * minute;
    const elapsed = Math.max(0, Math.min(maxOffline, at - profile.meditateAt));
    const cycles = Math.floor(elapsed / cadence);
    const herbs = Math.floor((cycles + profile.herbProgress) / cyclesPerHerb);
    return {
      cycles, insight: cycles, items: herbs ? [{ id: vein.meditationItem, count: herbs }] : [],
      nextMs: cycles ? 0 : cadence - elapsed + Math.max(0, profile.meditateAt - at), capHours,
    };
  }

  function transfer(callback, argument, receipt) {
    if (transacting || typeof callback !== 'function') return false;
    transacting = true;
    try { return callback(argument, receipt) === true; }
    catch { return false; }
    finally { transacting = false; }
  }

  return {
    view() {
      sync();
      const at = time();
      return {
        plots: cavePlots.map((id) => plotState(id, profile.plots[id], at)),
        rank: veins[profile.rank], nextRank: veins[profile.rank + 1] ?? null,
        meditation: meditationAt(at), saved,
      };
    },
    plant(id, cropId, consumeSeed) {
      sync();
      if (!cavePlots.includes(id) || !Object.hasOwn(caveCrops, cropId)) return { ok: false, error: '无法在这块灵田播种。' };
      if (profile.plots[id]) return { ok: false, error: '这块灵田已有作物。' };
      const at = time();
      const crop = caveCrops[cropId];
      if (!transfer(consumeSeed, crop.seedId, `cave:plant:${id}:${at}`)) return { ok: false, error: `缺少${crop.name}种子。` };
      profile.plots[id] = { cropId, plantedAt: at, rank: profile.rank };
      save();
      return { ok: true, plot: plotState(id, profile.plots[id], at), saved };
    },
    harvest(id, grantItems) {
      sync();
      if (!cavePlots.includes(id)) return { ok: false, error: '找不到这块灵田。' };
      const plot = plotState(id, profile.plots[id], time());
      if (!plot.ready) return { ok: false, error: plot.crop ? '灵药还未成熟。' : '灵田尚未播种。' };
      const items = [{ id: plot.crop.itemId, count: plot.quantity }];
      if (!transfer(grantItems, items, `cave:harvest:${id}:${plot.plantedAt}`)) return { ok: false, error: '储物袋未能接收灵药。' };
      delete profile.plots[id];
      save();
      return { ok: true, crop: plot.crop, items, saved };
    },
    meditate(grant) {
      sync();
      const at = time();
      const result = meditationAt(at);
      if (!result.cycles) return { ok: false, error: '灵脉还在聚气。' };
      const rewards = { insight: result.insight, items: result.items };
      const anchor = Math.max(profile.meditateAt, at - maxOffline);
      const nextAnchor = anchor + result.cycles * veins[profile.rank].cadenceMinutes * minute;
      if (!transfer(grant, rewards, `cave:meditate:${profile.meditateAt}:${nextAnchor}`)) return { ok: false, error: '未能领取静修所得。' };
      profile.meditateAt = nextAnchor;
      profile.herbProgress = (profile.herbProgress + result.cycles) % cyclesPerHerb;
      save();
      return { ok: true, ...rewards, saved };
    },
    upgrade(payStones) {
      sync();
      const next = veins[profile.rank + 1];
      if (!next) return { ok: false, error: '灵脉已修至最高品级。' };
      const at = time();
      if (meditationAt(at).cycles) return { ok: false, error: '先领取已积累的静修所得，再疏通灵脉。' };
      if (!transfer(payStones, next.cost, `cave:vein:${next.id}`)) return { ok: false, error: `需要 ${next.cost} 灵石疏通灵脉。` };
      if (at >= profile.meditateAt) {
        const progress = at - profile.meditateAt;
        const previous = veins[profile.rank];
        profile.meditateAt = at - Math.floor(progress * next.cadenceMinutes / previous.cadenceMinutes);
      }
      profile.rank = next.id;
      save();
      return { ok: true, rank: next, saved };
    },
  };
}
