const entry = {
  name: '问剑雪塔',
  summary: '一层一阵，清场后从三项机缘里选一项，五层一位镇塔者。随时归山结算已清层数。',
};

const perks = {
  steam: { name: '雪烬融爆', category: '剑诀', summary: '霜火相交时扩大爆域，每阶多 2 步范围与 35% 爆破伤害。三阶可波及全场。' },
  shadow: { name: '雷影瞬步', category: '心法', summary: '完美闪避留下一道引雷剑阵。每阶额外返还 0.22 秒闪避冷却。' },
  swords: { name: '万剑归宗', category: '法宝', summary: '剑击积蓄剑意，满层唤飞剑追敌。各阶分别需要 6、5、4 次命中。' },
  cinder: { name: '焚霆引', category: '剑诀', summary: '每阶让火雷反应多引来一道追敌落雷。' },
  shatter: { name: '冰鉴碎锋', category: '剑诀', summary: '每阶提升寒雷碎甲对首领的 30% 韧性伤害。' },
  clarity: { name: '抱雪调息', category: '心法', summary: '每阶每秒额外恢复 3 点灵力。' },
  iron: { name: '寒铁炼身', category: '心法', summary: '每阶减少 8% 受到的伤害。' },
  temper: { name: '重铸剑心', category: '法宝', summary: '每阶提高 7% 剑击与术法的直接伤害。' },
  focus: { name: '藏锋玄诀', category: '心法', summary: '每阶缩短 8% 术法冷却。' },
};

const boons = {
  edge: { name: '锋芒一炷', category: '剑诀', summary: '仅下一层，剑击与术法的直接伤害提高 18%。' },
  ward: { name: '护雪符', category: '法宝', summary: '仅下一层，受到的伤害减少 20%。' },
  breath: { name: '回元香', category: '心法', summary: '仅下一层，术法冷却缩短 25%。' },
};

const maximumRank = 3;
const hallPositions = [[-4.6, -2.2], [4.6, -2.2], [0, -8.4], [-5.7, -6.8], [5.7, -6.8], [0, 0.7]];
const championPositions = [[-4.6, -4.4], [4.6, -4.4]];
const ordinary = ['frost', 'ember', 'sentinel'];
const champions = ['boss', 'warden', 'tideboss'];
const categories = ['剑诀', '心法', '法宝'];
const enemies = {
  frost: { hp: 50, speed: 3.15, damage: 12, name: '霜魈' },
  ember: { hp: 54, speed: 3.45, damage: 13, name: '烬魈' },
  sentinel: { hp: 68, speed: 3.25, damage: 16, name: '雪塔戍卫' },
  boss: { hp: 238, speed: 2.40, damage: 23, name: '镇雪石傀' },
  warden: { hp: 260, speed: 3.05, damage: 25, name: '巡灯凛将' },
  tideboss: { hp: 278, speed: 2.76, damage: 23, name: '听霜塔灵' },
};

function randomSource(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let sample = Math.imul(state ^ (state >>> 15), state | 1);
    sample ^= sample + Math.imul(sample ^ (sample >>> 7), sample | 61);
    return ((sample ^ (sample >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, random) {
  const order = [...items];
  for (let index = order.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order;
}

function floorEnemies(seed, floor) {
  const random = randomSource(`${seed}:waves:${floor}`);
  if (floor % 5 === 0) {
    const championOrder = shuffled(champions, randomSource(`${seed}:champions`));
    const champion = championOrder[(floor / 5 - 1) % championOrder.length];
    const escorts = shuffled(ordinary, random).slice(0, floor >= 15 ? 2 : 1);
    return [[champion, [0, -6.15]], ...escorts.map((kind, index) => [kind, championPositions[index]])];
  }

  const patterns = [
    [['frost', 'ember']],
    [['ember', 'frost', 'ember'], ['frost', 'ember', 'frost']],
    [['sentinel', 'ember', 'frost'], ['sentinel', 'ember', 'ember']],
    [['sentinel', 'frost', 'frost', 'ember'], ['sentinel', 'frost', 'ember', 'ember']],
  ];
  const variants = patterns[(floor - 1) % 5];
  const kinds = [...variants[Math.floor(random() * variants.length)]];
  const reinforcements = Math.min(2, Math.floor(floor / 10));
  for (let index = 0; index < reinforcements; index++) kinds.push(ordinary[Math.floor(random() * ordinary.length)]);
  const positions = shuffled(hallPositions, random);
  return kinds.map((kind, index) => [kind, positions[index]]);
}

function choiceDetails(id, build) {
  if (Object.hasOwn(perks, id)) return { id, ...perks[id], rank: build[id] ?? 0, max: maximumRank };
  return { id, ...boons[id], rank: 0, max: 1, temporary: true };
}

export function createSnowTower(seed, hooks) {
  const run = {
    id: 'tower', seed: String(seed ?? 'snowbound'), floor: 1, cleared: 0, stage: 'ready', elapsed: 0,
    complete: false, defeated: false, build: {}, boon: null,
  };
  let offers = [];

  function startFloor() {
    run.stage = 'combat';
    const floor = run.floor;
    const depth = floor - 1;
    const positions = floorEnemies(run.seed, floor);
    const champion = floor % 5 === 0;

    for (const [index, [kind, [x, z]]] of positions.entries()) {
      const foe = enemies[kind];
      const hp = Math.round(foe.hp * (1.12 + depth * .064));
      const damage = Math.round(foe.damage * (1 + Math.min(depth, 34) * .032));
      const speed = foe.speed * (1 + Math.min(depth, 25) * .009);
      hooks.spawn(kind, x, z, .46 + index * (champion ? .48 : .24), { hp, damage, speed, name: foe.name });
    }
    hooks.signal(`问剑雪塔 · 第 ${floor} 层${champion ? ' · 镇塔者已醒' : ''}`);
  }

  function offer() {
    run.stage = 'draft';
    run.cleared = run.floor;
    run.boon = null;
    const random = randomSource(`${run.seed}:draft:${run.cleared}`);
    const eligible = run.cleared === 1 ? ['steam', 'shadow', 'swords'] : Object.keys(perks).filter((id) => (run.build[id] ?? 0) < maximumRank);
    const available = shuffled(eligible, random);
    offers = categories.map((category) => available.find((id) => perks[id].category === category)).filter(Boolean);
    offers.push(...available.filter((id) => !offers.includes(id)).slice(0, 3 - offers.length));
    offers = shuffled(offers, random);
    if (offers.length < 3) offers.push(...shuffled(Object.keys(boons), random).slice(0, 3 - offers.length));
    hooks.offer();
  }

  function finish(success, reason) {
    if (run.stage === 'closed') return false;
    run.stage = 'closed';
    run.complete = success;
    run.defeated = !success;
    run.boon = null;
    offers = [];
    hooks.finish(success, reason);
    return true;
  }

  return {
    run, entry,
    begin() { if (run.stage === 'ready') startFloor(); },
    tick(dt, remaining) {
      if (run.stage !== 'combat') return;
      run.elapsed += dt;
      if (remaining === 0) offer();
    },
    objective(remaining) {
      const detail = run.floor % 5 === 0
        ? '留意镇塔者的落印，破势后是追击的机会。'
        : `尚有 ${remaining} 只妖物，清场后可从三项机缘中择一。`;
      return [`问剑雪塔 · 第 ${run.floor} 层`, detail];
    },
    landmark: () => null,
    prompt: () => null,
    interact() {},
    draft() {
      return {
        floor: run.cleared,
        choices: offers.map((id) => choiceDetails(id, run.build)),
        build: Object.entries(run.build).map(([id, rank]) => ({ name: perks[id].name, rank })),
        seed: run.seed,
      };
    },
    choose(id) {
      if (run.stage !== 'draft' || !offers.includes(id)) return false;
      run.boon = Object.hasOwn(boons, id) ? id : null;
      if (!run.boon) run.build[id] = (run.build[id] ?? 0) + 1;
      offers = [];
      run.floor = run.cleared + 1;
      hooks.recover();
      startFloor();
      return true;
    },
    retire() { return run.cleared > 0 && finish(true, `主动归山 · 已闯过 ${run.cleared} 层。`); },
    fail() { return finish(false, `止步第 ${run.floor} 层 · 已闯过 ${run.cleared} 层。`); },
  };
}
