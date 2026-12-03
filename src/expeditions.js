const chapters = [
  ['寒灯引', '寒灯山祭坛、镇魂铃与守印石傀'],
  ['雪线以北', '断霜桥、两道元素回声与故灯抉择'],
  ['潮生观', '东西两路入观，追查漂流信与潮中的剑鸣'],
];

export const expeditionSites = {
  mirror: [
    { x: -6, z: 2, name: '霜镜', element: 'frost', elementName: '霜', foes: [['ember', -5, -1]], text: '第一面镜照见了山民埋灯的脚印。' },
    { x: 6, z: -3, name: '焰镜', element: 'fire', elementName: '火', foes: [['frost', 6, -6], ['frost', 3, -4]], text: '这片冰里竟冻着一把烧过的伞。' },
    { x: -5, z: -10, name: '雷镜', element: 'thunder', elementName: '雷', foes: [['sentinel', -3, -10], ['ember', -6, -13]], text: '墙上的名字随雷声翻转，出口就在北边。' },
    { x: 0, z: -15, name: '藏镜匣' },
  ],
  star: [
    { x: -6, z: 1, name: '西天星灯' },
    { x: 6, z: -7, name: '东天星灯' },
    { x: 0, z: -14, name: '天阶阵心' },
  ],
};

export const mirrorCache = { x: 7, z: 5, name: '行者遗匣', bonus: 8 };

const trials = [
  [['frost', -3.8, -1.8], ['ember', 3.8, -2.5]],
  [['ember', 0, -7], ['frost', -5.6, 0], ['ember', 5.6, 0]],
  [['sentinel', 0, -5.3], ['ember', -4.4, -4], ['frost', 4.4, -4]],
];

export const expeditions = {
  trial: { name: '荒灯试剑', summary: '连闯三轮妖阵，善用元素克制，末轮以闪避反击破潮卫。', first: 26, repeat: 12, chapter: 1, hint: '开局可入' },
  mirror: { name: '镜雪洞', summary: '沿洞壁寻找三面元素古镜，击退守镜妖物，再开北端藏镜匣。', first: 44, repeat: 20, chapter: 2, needs: 'trial', hint: '通关荒灯试剑或抵达第二章' },
  star: { name: '星陨天阶', summary: '在落星追击下点亮两座星灯，赶到阵心，挑战逐星将。', first: 66, repeat: 30, chapter: 3, needs: 'mirror', hint: '通关镜雪洞或抵达第三章' },
  tower: { name: '问剑雪塔', summary: '每层三选一叠出自己的流派。每五层一位守塔者，可在层间携灵砂撤离。', chapter: 1, hint: '开局可入' },
};

const upgrades = {
  health: { name: '淬体', summary: '每阶增加 12 点气血上限' },
  spirit: { name: '纳灵', summary: '每阶增加 10 点灵力上限' },
  damage: { name: '砺剑', summary: '每阶增加 6% 剑击与术法伤害' },
};

const costs = [20, 32, 48, 68];
const storageKey = 'xuejin-cultivation';
const count = (value, max) => Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0;

function readProfile(getStorage) {
  let data;
  try { data = JSON.parse(getStorage().getItem(storageKey)); } catch { data = null; }
  return {
    version: 1,
    essence: count(data?.essence, 99999),
    levels: Object.fromEntries(Object.keys(upgrades).map((id) => [id, count(data?.levels?.[id], costs.length)])),
    records: Object.fromEntries(Object.keys(expeditions).map((id) => {
      const saved = data?.records?.[id];
      const completions = count(saved?.completions, 99999);
      const record = { completions, best: completions ? count(saved?.best, 86400) : 0 };
      if (id === 'tower') record.highestFloor = count(saved?.highestFloor, 99999);
      return [id, record];
    })),
  };
}

export function createCultivation(getStorage = () => globalThis.localStorage) {
  const profile = readProfile(getStorage);
  let failedToSave = false;

  function save() {
    try { getStorage().setItem(storageKey, JSON.stringify(profile)); failedToSave = false; }
    catch { failedToSave = true; }
  }

  function unlocked(id, chapter) {
    const entry = expeditions[id];
    return chapter >= entry.chapter || (entry.needs && profile.records[entry.needs].completions > 0);
  }

  return {
    unlocked,
    stats() {
      const { health, spirit, damage } = profile.levels;
      return { maxHealth: 100 + health * 12, maxSpirit: 100 + spirit * 10, damageScale: 1 + damage * .06 };
    },
    view(chapter, active, inCombat) {
      return {
        active, inCombat, essence: profile.essence,
        chapters: chapters.map(([name, summary], i) => ({ name, summary, unlocked: chapter > i })),
        activities: Object.entries(expeditions).map(([id, entry]) => ({
          id, name: entry.name, summary: entry.summary, unlockText: entry.hint,
          reward: id === 'tower' ? '按清层数结算灵砂' : `首通 ${entry.first} · 重游 ${entry.repeat} 灵砂`,
          unlocked: Boolean(unlocked(id, chapter)), ...profile.records[id],
        })),
        upgrades: Object.entries(upgrades).map(([id, item]) => ({
          id, ...item, level: profile.levels[id], max: costs.length, cost: costs[profile.levels[id]] ?? 0,
        })),
      };
    },
    upgrade(id) {
      if (!Object.hasOwn(upgrades, id)) return null;
      const level = profile.levels[id];
      const cost = costs[level];
      if (!cost || cost > profile.essence) return null;
      profile.essence -= cost;
      profile.levels[id] += 1;
      save();
      return { name: upgrades[id].name, level: level + 1, saved: !failedToSave };
    },
    reward(id, elapsed, bonus = 0) {
      const entry = expeditions[id];
      const record = profile.records[id];
      const first = record.completions === 0;
      const earned = (first ? entry.first : entry.repeat) + bonus;
      const seconds = Math.max(1, Math.min(86400, Math.ceil(elapsed)));
      const recordSet = !record.best || seconds < record.best;
      if (recordSet) record.best = seconds;
      record.completions = Math.min(99999, record.completions + 1);
      profile.essence = Math.min(99999, profile.essence + earned);
      save();
      return { earned, first, seconds, recordSet, saved: !failedToSave };
    },
    towerReward(cleared, elapsed, retired) {
      const record = profile.records.tower;
      const floors = count(cleared, 99999);
      if (!floors) return { earned: 0, recordSet: false, seconds: 0, saved: !failedToSave };
      const total = floors * 8 + Math.floor(floors / 5) * 15;
      const earned = retired ? total : Math.ceil(total * .6);
      const seconds = Math.max(1, Math.min(86400, Math.ceil(elapsed)));
      const recordSet = floors > record.highestFloor || (floors === record.highestFloor && (!record.best || seconds < record.best));
      if (recordSet) Object.assign(record, { highestFloor: floors, best: seconds });
      record.completions = Math.min(99999, record.completions + 1);
      profile.essence = Math.min(99999, profile.essence + earned);
      save();
      return { earned, recordSet, seconds, saved: !failedToSave };
    },
  };
}

export function createExpedition(id, hooks) {
  const entry = expeditions[id];
  const sites = expeditionSites[id];
  const run = { id, stage: 0, seals: 0, elapsed: 0, timer: 18, rest: 0, engaged: false, complete: false, defeated: false, cache: false };

  const spawn = (foes) => foes.forEach(([kind, x, z], i) => hooks.spawn(kind, x, z, i * .28 + .25));
  function startWave() {
    spawn(trials[run.stage]);
    hooks.signal(`第 ${run.stage + 1} 阵 · ${['霜火相逐', '三面围炉', '潮卫压阵'][run.stage]}`);
  }

  function finish(success, reason) {
    if (run.complete || run.defeated) return;
    run.complete = success;
    run.defeated = !success;
    hooks.finish(success, reason);
  }

  function objective(remaining) {
    if (id === 'trial') {
      return run.rest > 0
        ? ['暂歇 · 下一阵将至', '已恢复部分气血与灵力。站到阵边，可先拉开妖物。']
        : [`荒灯试剑 · 第 ${run.stage + 1} / 3 阵`, `尚有 ${remaining} 只妖物 · ${['用火破霜、以霜制烬。', '分隔妖物，留出闪避路线。', '潮卫蓄势时侧闪，可趁势反击。'][run.stage]}`];
    }
    const site = sites[run.stage];
    if (id === 'mirror') {
      if (run.stage === 3) return ['开启北端藏镜匣', '三面古镜已经复明。沿洞中水纹行至尽头。'];
      if (run.engaged && remaining) return [`击退${site.name}守卫`, `还有 ${remaining} 只。妖物散去后回到镜前。`];
      if (run.engaged) return [`回到${site.name}`, `调查封印，已点亮 ${run.seals} / 3 面古镜。`];
      const detail = run.stage === 0 && !run.cache ? '洞口东侧还有一抹微光。古镜需切换「霜」才会响应。' : `顺着光标去镜前，切换「${site.elementName}」后调查。`;
      return [`寻找${site.name} · ${run.seals} / 3`, detail];
    }
    if (run.engaged) return ['击败逐星将·衡', '躲开落星，再趁逐星将收招近身。此时不限时。'];
    return [`抵达${site.name} · ${Math.ceil(run.timer)} 秒`, '调查星灯推进限时路段，离开脚下的落星预警。'];
  }

  return {
    run, entry, objective,
    begin() { if (id === 'trial') startWave(); },
    landmark() { return !run.engaged || id === 'mirror' ? sites?.[run.stage] ?? null : null; },
    prompt(remaining) {
      const site = sites?.[run.stage];
      if (!site || (run.engaged && (id === 'star' || remaining))) return null;
      const action = id === 'mirror' ? (run.stage === 3 ? '开启' : run.engaged ? '解开' : '照亮') : '点亮';
      return `${action}${site.name}`;
    },
    interact(element, remaining) {
      if (!this.prompt(remaining)) return;
      const site = sites[run.stage];
      if (id === 'mirror') {
        if (run.stage === 3) return finish(true);
        if (!run.engaged) {
          if (element !== site.element) return hooks.signal(`${site.name}需要「${site.elementName}」，切换元素后再调查。`);
          run.engaged = true;
          spawn(site.foes);
          hooks.signal(`${site.name}现出守卫`);
        } else {
          run.seals += 1;
          run.stage += 1;
          run.engaged = false;
          hooks.recover();
          hooks.signal(site.text);
        }
        return;
      }
      if (run.stage < 2) {
        run.stage += 1;
        run.seals += 1;
        run.timer = run.stage === 1 ? 14 : 12;
        hooks.signal(`${site.name}已亮 · 赶往${sites[run.stage].name}`);
        return;
      }
      run.engaged = true;
      hooks.recover();
      hooks.spawn('warden', 0, -12, .7, { hp: 230, damage: 21, name: '逐星将·衡' });
      hooks.signal('逐星将现身 · 落星仍会追来');
    },
    openCache() {
      if (id !== 'mirror' || run.cache) return;
      run.cache = true;
      hooks.signal(`找到行者遗匣 · 通关后额外获得 ${mirrorCache.bonus} 灵砂`);
    },
    tick(dt, remaining) {
      if (run.complete || run.defeated) return;
      run.elapsed += dt;
      if (id === 'trial') {
        if (remaining) return;
        if (run.stage === trials.length - 1) return finish(true);
        if (!run.rest) {
          run.rest = 2.1;
          hooks.recover();
        } else {
          run.rest = Math.max(0, run.rest - dt);
          if (!run.rest) {
            run.stage += 1;
            startWave();
          }
        }
      } else if (id === 'star') {
        if (run.engaged) {
          if (!remaining) finish(true);
        } else {
          run.timer = Math.max(0, run.timer - dt);
          if (!run.timer) finish(false, '星灯熄灭了。点亮每一站后，下一段会重新计时。');
        }
      }
    },
    fail() { finish(false, '道身已陨。可以从秘境入口立刻重试。'); },
  };
}
