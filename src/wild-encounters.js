const rotationLength = 10 * 60 * 1000;

const grounds = {
  'mist-reef': {
    regionName: '寒霜妖林',
    remains: [-4.2, 2.8], traveler: [3.9, 1.1], contest: [0, -10.6],
    stashes: [[-7.1, -14.9, '西北旧松下'], [8.3, -15.95, '东北崖脚'], [5.3, 5.7, '东南伏石旁']],
  },
  'cold-mountain': {
    regionName: '寒灯山',
    remains: [-6.4, 5.7], traveler: [5.3, 5.35], contest: [0.2, 3.2],
    stashes: [[-5.6, -7.25, '西侧雪坡脚'], [7.3, -4.1, '东坡外侧'], [-4.9, 10.35, '南麓松丛旁']],
  },
};

const kinds = ['remains', 'traveler', 'contest'];
const relics = [
  {
    name: '古修遗骸',
    label: '调查覆雪古修遗骸',
    message: '冻土下压着一柄无名剑。剑鞘刻着「愿后来者能走出此林」。',
    reward: { stones: 38, items: { cold_iron: 1 }, insight: 4 },
  },
  {
    name: '断剑冢',
    label: '拂去断剑冢上的积雪',
    message: '雪水流过裂痕，露出一道失传剑意。你记下了收锋回气的一笔。',
    reward: { stones: 30, items: { monster_core: 1 }, insight: 7 },
  },
];

const contests = [
  {
    kind: 'metal', name: '天坠陨铁', seconds: 32,
    greetings: '陨铁刚落地便引来林间妖物。驱退它们，趁铁心未冷收取灵材。',
    expiry: '陨铁已冷成凡石，争夺结束。',
    label: '趁铁心未冷收取陨铁',
    foes: [['ember', -2.6, -.9, .24], ['frost', 2.8, -1.25, .52], ['sentinel', .2, -3.25, .77]],
    reward: { stones: 58, items: { cold_iron: 2 }, insight: 8 },
  },
  {
    kind: 'herb', name: '百年灵草王', seconds: 28,
    greetings: '灵草王吐蕊只在此刻。守住这株苗，妖物散去后即可采摘。',
    expiry: '花期已过，灵草王收拢叶片遁入冻土。',
    label: '采下尚未遁地的灵草王',
    foes: [['frost', 2.7, -1.2, .23], ['ember', -2.35, -1.3, .48]],
    reward: { stones: 42, items: { frost_herb: 4, monster_core: 1 }, insight: 8 },
  },
];

const mapReward = { stones: 84, items: { frost_herb: 2, cold_iron: 1, thunder_talisman: 1 }, insight: 7 };

function hash(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return value >>> 0;
}

export function wildEncounterSeed(regionId = 'mist-reef', now = Date.now()) {
  const timestamp = Number.isFinite(now) ? Math.max(0, now) : 0;
  return `${regionId}:${Math.floor(timestamp / rotationLength)}`;
}

function makeChoices(seed, helped) {
  const list = [...kinds];
  if (hash(`${seed}:count`) % 3 !== 0) list.splice(hash(`${seed}:omit`) % list.length, 1);
  if (helped && list.includes('traveler')) {
    list.splice(list.indexOf('traveler'), 1);
    if (list.length < 2) list.push(kinds.find((kind) => kind !== 'traveler' && !list.includes(kind)));
  }
  return list;
}

function encounterNode(id, key, kind, x, z, label, name) {
  return { id, key, x, z, kind, label, name, radius: kind === 'stash' ? 2.25 : 2.05 };
}

const result = (code, message, extra = {}) => ({
  ok: !['gone', 'needs-pill', 'busy', 'claim-denied'].includes(code),
  code,
  message,
  ...extra,
});

export function createWildEncounter({
  seed,
  regionId = 'mist-reef',
  alreadyHelped = false,
  mapPending = false,
  claimed = [],
  hooks = {},
} = {}) {
  const ground = grounds[regionId];
  const rotation = String(seed ?? wildEncounterSeed(regionId));
  const keyFor = (kind) => `${regionId}:${hash(rotation).toString(36)}:${kind}`;
  const selected = ground ? makeChoices(rotation, alreadyHelped) : [];
  const claimedKeys = new Set(Array.isArray(claimed) || claimed instanceof Set ? claimed : []);
  const relic = relics[hash(`${rotation}:remains`) % relics.length];
  const event = contests[hash(`${rotation}:contest`) % contests.length];
  const stash = ground?.stashes[hash(`${rotation}:cache`) % ground.stashes.length];
  const known = new Map();
  if (ground) {
    known.set('encounter:remains', encounterNode('encounter:remains', keyFor('remains'), 'remains', ...ground.remains, relic.label, relic.name));
    known.set('encounter:traveler', encounterNode('encounter:traveler', keyFor('traveler'), 'traveler', ...ground.traveler, '送重伤散修一颗回春丹', '重伤散修'));
    known.set('encounter:contest', encounterNode('encounter:contest', keyFor('contest'), event.kind, ...ground.contest, `争夺${event.name}`, event.name));
    known.set('encounter:stash', encounterNode('encounter:stash', keyFor('stash'), 'stash', stash[0], stash[1], '按藏宝图发掘藏物', '散修留下的宝匣'));
  }
  let helped = alreadyHelped;
  let hasMap = Boolean(mapPending && stash);
  let current = null;

  function nodes() {
    const visible = selected.flatMap((kind) => {
      const node = known.get(`encounter:${kind}`);
      if (claimedKeys.has(node.key) || (kind === 'traveler' && helped)) return [];
      if (kind !== 'contest' || !current) return [node];
      if (current.stage === 'cache') return [{ ...node, label: event.label }];
      return [];
    });
    if (hasMap) visible.push(known.get('encounter:stash'));
    return visible;
  }

  function tick(dt, alive) {
    if (!current || !['fight', 'cache'].includes(current.stage) || !Number.isFinite(dt) || dt <= 0) return null;
    current.remaining = Math.max(0, current.remaining - dt);
    if (!current.remaining) {
      current.stage = 'expired';
      return result('expired', event.expiry);
    }
    if (current.stage === 'fight' && alive === 0) {
      current.stage = 'cache';
      return result('cache', `妖物已散，还剩 ${Math.ceil(current.remaining)} 秒可收取${event.name}。`);
    }
    return null;
  }

  function interact(id, { alive = 0 } = {}) {
    const node = nodes().find((entry) => entry.id === id);
    if (!node) return result('gone', '此处已没有可追查的奇遇。');
    if (id === 'encounter:traveler') {
      if (!hooks.help?.()) return result('needs-pill', '须有一颗回春丹，方能救治散修。');
      helped = true;
      return result('helped', '散修收下丹药，约定先在林中养伤。下次来时，记得收他留下的藏宝图。', { title: node.name });
    }
    if (id === 'encounter:stash') {
      if (!hooks.claimCache?.(mapReward)) return result('claim-denied', '宝匣暂未能开启。');
      hasMap = false;
      return result('treasure', '循图掘出一只旧木匣。盖内还留着散修的字条：「这一回，算我还你的药。」', { title: node.name, reward: mapReward });
    }
    if (id === 'encounter:remains') {
      if (!hooks.claim?.(node.key, relic.reward)) return result('claim-denied', '这份遗藏已有人收存。');
      claimedKeys.add(node.key);
      return result('remains', relic.message, { title: node.name, reward: relic.reward });
    }
    if (current?.stage === 'cache') {
      if (alive > 0) return result('busy', '先赶走还盘踞在附近的妖物。');
      if (!hooks.claim?.(node.key, event.reward)) return result('claim-denied', '这份珍材已有人收存。');
      claimedKeys.add(node.key);
      current.stage = 'claimed';
      return result('reward', `你赶在最后一息之前收走了${event.name}。`, { title: event.name, reward: event.reward });
    }
    current = { stage: 'fight', remaining: event.seconds, seconds: event.seconds, x: node.x, z: node.z, name: event.name, kind: event.kind, key: node.key };
    const spawns = event.foes.map(([kind, dx, dz, delay]) => ({ kind, x: node.x + dx, z: node.z + dz, delay }));
    return result('fight', event.greetings, { title: event.name, spawns });
  }

  return {
    nodes, interact, tick,
    cancel() {
      if (!current || !['fight', 'cache'].includes(current.stage)) return null;
      current.stage = 'expired';
      current.remaining = 0;
      return result('expired', '你已离开争夺之地，这场奇遇就此结束。');
    },
    view() {
      return {
        regionId, rotation,
        contest: current ? { ...current } : null,
        mapHint: hasMap ? `收到一张手绘藏宝图 · ${ground.regionName}${stash[2]}` : '',
      };
    },
  };
}
