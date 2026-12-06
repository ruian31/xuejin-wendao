const storageKey = 'xuejin-quests';

export const questTemplates = [
  {
    id: 'bounty_wild_beasts',
    title: '外门悬赏 · 肃清寒林妖群',
    category: '除妖悬赏',
    regionId: 'mist-reef',
    summary: '前往寒霜妖林或寒灯山，斩杀 4 只普通妖物（霜魈/烬魈/戍卫）。',
    goalType: 'kill_any',
    target: 4,
    reward: { stones: 75, contribution: 22, insight: 10 },
    repeatable: true,
  },
  {
    id: 'gather_frost_herbs',
    title: '丹房委托 · 采摘寒霜灵草',
    category: '灵材采集',
    regionId: 'mist-reef',
    summary: '在寒霜妖林采集 3 株寒霜灵草，交由宗门炼丹房入药。',
    goalType: 'gather_herb',
    target: 3,
    reward: { stones: 65, contribution: 20, insight: 8 },
    repeatable: true,
  },
  {
    id: 'gather_cold_iron',
    title: '器堂委托 · 寻觅寒铁精髓',
    category: '灵材采集',
    regionId: 'mist-reef',
    summary: '在寒霜妖林开采寒铁灵矿脉或击败任意首领，取得 2 块寒铁精髓。',
    goalType: 'gather_iron',
    target: 2,
    reward: { stones: 110, contribution: 30, insight: 14 },
    repeatable: true,
  },
  {
    id: 'hunt_boss',
    title: '镇妖密令 · 斩落一方妖王',
    category: '首领悬赏',
    regionId: 'mist-reef',
    summary: '在寒霜妖林妖王祭坛、主线或秘境中击败任意首领 1 次。',
    goalType: 'kill_boss',
    target: 1,
    reward: { stones: 135, contribution: 40, insight: 18, item: { id: 'cold_iron', count: 1 } },
    repeatable: true,
  },
  {
    id: 'market_trade',
    title: '云津商路 · 坊市易物',
    category: '宗门游历',
    regionId: 'market',
    summary: '御剑前往云津坊市，向云津商会出售任意灵材或购入丹符 1 次。',
    goalType: 'market_trade',
    target: 1,
    reward: { stones: 60, contribution: 18, insight: 8 },
    repeatable: false,
  },
  {
    id: 'sect_duel',
    title: '演武问道 · 切磋同门剑修',
    category: '宗门大比',
    regionId: 'sect',
    summary: '在青冥剑宗演武台发起宗门大比并击败同门剑修 1 次。',
    goalType: 'sect_duel',
    target: 1,
    reward: { stones: 120, contribution: 45, insight: 16 },
    repeatable: true,
  },
];

const templateIndex = new Map(questTemplates.map((item) => [item.id, item]));

function readState(getStorage) {
  const initial = {
    version: 1,
    active: {
      bounty_wild_beasts: { progress: 0 },
      gather_frost_herbs: { progress: 0 },
    },
    completed: {},
  };
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey));
    if (raw?.version !== 1) return initial;
    const active = {};
    if (raw.active && typeof raw.active === 'object') {
      for (const [id, entry] of Object.entries(raw.active)) {
        const tpl = templateIndex.get(id);
        if (!tpl) continue;
        const progress = Number.isSafeInteger(entry?.progress) ? Math.min(tpl.target, Math.max(0, entry.progress)) : 0;
        active[id] = { progress };
      }
    }
    const completed = {};
    if (raw.completed && typeof raw.completed === 'object') {
      for (const [id, count] of Object.entries(raw.completed)) {
        if (templateIndex.has(id) && Number.isSafeInteger(count) && count > 0) {
          completed[id] = Math.min(9999, count);
        }
      }
    }
    return { version: 1, active, completed };
  } catch {
    return initial;
  }
}

export function createQuestBoard(getStorage = () => globalThis.localStorage) {
  let state = readState(getStorage);

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep running in memory if storage is blocked.
    }
  }

  return {
    reload() {
      state = readState(getStorage);
    },
    accept(id) {
      const tpl = templateIndex.get(id);
      if (!tpl) return { ok: false, error: '未知悬赏任务。' };
      if (state.active[id]) return { ok: false, error: '已接取该任务。' };
      if (!tpl.repeatable && (state.completed[id] ?? 0) > 0) return { ok: false, error: '该一次性游历已完成。' };
      state.active[id] = { progress: 0 };
      save();
      return { ok: true, quest: tpl };
    },
    record(goalType, amount = 1) {
      const delta = Number.isSafeInteger(amount) && amount > 0 ? amount : 1;
      const updated = [];
      for (const [id, entry] of Object.entries(state.active)) {
        const tpl = templateIndex.get(id);
        if (!tpl || tpl.goalType !== goalType || entry.progress >= tpl.target) continue;
        entry.progress = Math.min(tpl.target, entry.progress + delta);
        updated.push({ id, title: tpl.title, progress: entry.progress, target: tpl.target, ready: entry.progress >= tpl.target });
      }
      if (updated.length) save();
      return updated;
    },
    claim(id) {
      const tpl = templateIndex.get(id);
      const entry = state.active[id];
      if (!tpl || !entry) return { ok: false, error: '未接取该任务。' };
      if (entry.progress < tpl.target) return { ok: false, error: `任务尚未完成（${entry.progress}/${tpl.target}）。` };
      delete state.active[id];
      state.completed[id] = (state.completed[id] ?? 0) + 1;
      save();
      return { ok: true, quest: tpl, reward: tpl.reward };
    },
    view() {
      return questTemplates.map((tpl) => {
        const active = state.active[tpl.id];
        const completions = state.completed[tpl.id] ?? 0;
        const status = active
          ? active.progress >= tpl.target ? 'ready' : 'active'
          : (!tpl.repeatable && completions > 0) ? 'done' : 'available';
        return {
          ...tpl,
          status,
          progress: active ? active.progress : 0,
          completions,
        };
      });
    },
    summaryForRegion(regionId) {
      const items = this.view().filter((q) => q.regionId === regionId && (q.status === 'active' || q.status === 'ready'));
      return {
        activeCount: items.filter((q) => q.status === 'active').length,
        readyCount: items.filter((q) => q.status === 'ready').length,
      };
    },
  };
}
