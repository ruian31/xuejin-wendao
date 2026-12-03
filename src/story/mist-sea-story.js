const storageKey = 'xuejin-mist-sea';

export const mistSeaGapNear = -3.2;
export const mistSeaGapFar = -9.2;

export const mistBeacons = [
  {
    id: 'west',
    x: -9.4,
    z: -11.6,
    name: '西礁残灯',
    line: '「盐九之兄那艘船没赶上潮水，却把灯绑在桅杆顶，替后船照了半夜。」',
  },
  {
    id: 'east',
    x: 9.4,
    z: -11.6,
    name: '东礁风灯',
    line: '「礁石上刻着许青砚的剑字：雾海最深处有人不肯靠岸，去念他的名字。」',
  },
  {
    id: 'wreck',
    x: 0,
    z: -14.8,
    name: '沉舟桅灯',
    line: '「三盏礁灯齐明，迷雾退散。残船舵台之上，沉舟渡人沧溟缓缓睁眼。」',
  },
];

export function constrainMistSeaGap(position, fromZ, radius, { iceBridge = false, flying = false } = {}) {
  if (flying) return;
  if (position.z >= mistSeaGapNear || position.z <= mistSeaGapFar) return;
  if (iceBridge && Math.abs(position.x) <= 2.45 - radius) return;
  if (fromZ >= mistSeaGapNear) {
    position.z = mistSeaGapNear;
  } else if (fromZ <= mistSeaGapFar) {
    position.z = mistSeaGapFar;
  } else if (iceBridge) {
    const half = Math.max(0.8, 2.45 - radius);
    position.x = Math.min(half, Math.max(-half, position.x));
  } else {
    position.z = Math.abs(position.z - mistSeaGapNear) < Math.abs(position.z - mistSeaGapFar)
      ? mistSeaGapNear
      : mistSeaGapFar;
  }
}

export function isOverMistSeaGap(point, { iceBridge = false } = {}) {
  if (point.z >= mistSeaGapNear || point.z <= mistSeaGapFar) return false;
  if (iceBridge && Math.abs(point.x) <= 2.45) return false;
  return true;
}

function readSave(getStorage) {
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey));
    if (raw?.version !== 1) return { cleared: false, claimedLedger: false };
    return { cleared: raw.cleared === true, claimedLedger: raw.claimedLedger === true };
  } catch {
    return { cleared: false, claimedLedger: false };
  }
}

export function createMistSeaState(getStorage = () => globalThis.localStorage) {
  let persisted = readSave(getStorage);
  let iceBridge = false;
  const lit = new Set();
  let bossDefeatedThisVisit = false;

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify({ version: 1, ...persisted }));
    } catch {
      // Keep running in memory if storage is blocked.
    }
  }

  return {
    reload() {
      persisted = readSave(getStorage);
    },
    resetVisit() {
      iceBridge = false;
      lit.clear();
      bossDefeatedThisVisit = false;
    },
    freezeBridge() {
      if (iceBridge) return false;
      iceBridge = true;
      return true;
    },
    lightBeacon(id) {
      const beacon = mistBeacons.find((item) => item.id === id);
      if (!beacon || lit.has(id)) return null;
      lit.add(id);
      return { beacon, litCount: lit.size, allLit: lit.size >= mistBeacons.length };
    },
    markBossDefeated() {
      bossDefeatedThisVisit = true;
      persisted.cleared = true;
      save();
      return true;
    },
    claimLedger() {
      if (!bossDefeatedThisVisit) return { ok: false, error: '需先平息沉舟渡人的执念。' };
      const firstTime = !persisted.claimedLedger;
      persisted.claimedLedger = true;
      save();
      return {
        ok: true,
        firstTime,
        reward: firstTime
          ? { stones: 145, insight: 42, iron: 2 }
          : { stones: 55, insight: 14, iron: 1 },
        epilogue: '「三十七人之外，海上还有三艘未归的船。寒灯山只是起点，你如今既能御剑，也能替他们点灯了。」——许青砚',
      };
    },
    view() {
      return {
        iceBridge,
        lit: [...lit],
        litCount: lit.size,
        totalBeacons: mistBeacons.length,
        allLit: lit.size >= mistBeacons.length,
        bossDefeated: bossDefeatedThisVisit,
        cleared: persisted.cleared,
        claimedLedger: persisted.claimedLedger,
        fogDensity: Math.max(0.015, 0.032 - lit.size * 0.0055),
      };
    },
  };
}
