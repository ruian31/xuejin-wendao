import type { StorageLike } from './treasures.ts';

const storageKey = 'xuejin-cultivation-v2';

export interface MajorRealmDef {
  rank: number;
  name: string;
  maxLayer: number;
  baseHp: number;
  baseSpirit: number;
  damageScale: number;
  unlockTitle: string;
  unlockSummary: string;
  trialName: string;
  breakthroughPill: string;
  baseStonePerLayer: number;
  baseQiPerLayer: number;
}

export const majorRealms: readonly MajorRealmDef[] = [
  {
    rank: 0, name: '凡人', maxLayer: 1, baseHp: 82, baseSpirit: 0, damageScale: 0.85,
    unlockTitle: '肉身凡胎', unlockSummary: '基础轻剑连击与翻滚闪避；引气入体即可踏入炼气一层。',
    trialName: '引气入体', breakthroughPill: '', baseStonePerLayer: 15, baseQiPerLayer: 10,
  },
  {
    rank: 1, name: '炼气', maxLayer: 10, baseHp: 96, baseSpirit: 75, damageScale: 1.0,
    unlockTitle: '强身引气', unlockSummary: '开启灵力槽、强化体魄力量与完美闪避反击，可穿戴凡/灵品装备。',
    trialName: '引雷筑基', breakthroughPill: 'foundation_pill', baseStonePerLayer: 22, baseQiPerLayer: 18,
  },
  {
    rank: 2, name: '筑基', maxLayer: 10, baseHp: 124, baseSpirit: 105, damageScale: 1.18,
    unlockTitle: '御剑与法宝', unlockSummary: '解锁低空御剑飞行（Shift）、本命法宝槽（Q）、九曲洞府与控火炼丹。',
    trialName: '两仪丹劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 40, baseQiPerLayer: 32,
  },
  {
    rank: 3, name: '金丹', maxLayer: 10, baseHp: 158, baseSpirit: 138, damageScale: 1.42,
    unlockTitle: '三系法术大成', unlockSummary: '解锁霜/火/雷三系元素灵诀（1/2/3+E）与元素反应，可开宗立派建 2.5D 山门。',
    trialName: '回锋婴劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 68, baseQiPerLayer: 52,
  },
  {
    rank: 4, name: '元婴', maxLayer: 10, baseHp: 202, baseSpirit: 175, damageScale: 1.72,
    unlockTitle: '元婴双命', unlockSummary: '天生两条命！肉身毁灭触发「元婴出窍」瞬移无敌续命；若元婴再陨则兵解跌境一重，保留全部装备与核心神通。',
    trialName: '九天化神劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 105, baseQiPerLayer: 80,
  },
  {
    rank: 5, name: '化神', maxLayer: 10, baseHp: 256, baseSpirit: 215, damageScale: 2.08,
    unlockTitle: '神识剑域', unlockSummary: '三段剑击自动唤出万剑追击，随身玄月法相，压制低阶妖物。',
    trialName: '虚空裂雷劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 150, baseQiPerLayer: 115,
  },
  {
    rank: 6, name: '炼虚', maxLayer: 10, baseHp: 320, baseSpirit: 260, damageScale: 2.52,
    unlockTitle: '缩地成寸', unlockSummary: '闪避进化为虚空瞬闪（冷却 -22%），可重铸天阶装备词条。',
    trialName: '天人合一劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 210, baseQiPerLayer: 160,
  },
  {
    rank: 7, name: '合体', maxLayer: 10, baseHp: 395, baseSpirit: 315, damageScale: 3.05,
    unlockTitle: '天人共鸣', unlockSummary: '本命飞剑与法宝共鸣（全伤害额外 +15%，减伤 12%）。',
    trialName: '紫霄大乘劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 290, baseQiPerLayer: 220,
  },
  {
    rank: 8, name: '大乘', maxLayer: 10, baseHp: 490, baseSpirit: 380, damageScale: 3.72,
    unlockTitle: '半步飞升', unlockSummary: '陆地真仙之境，可装备仙品至宝，全属性登峰造极，静候渡劫飞升。',
    trialName: '九霄飞升劫', breakthroughPill: 'foundation_pill', baseStonePerLayer: 390, baseQiPerLayer: 300,
  },
];

const chineseNums = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export function formatLayerLabel(rank: number, layer: number): string {
  const def = majorRealms[rank] ?? majorRealms[0];
  if (rank === 0) return '凡人';
  const clamped = Math.max(1, Math.min(def.maxLayer, layer));
  return `${def.name}${chineseNums[clamped] || clamped}层`;
}

export interface CultivationCapabilities {
  canSpiritPool: boolean;
  canCounter: boolean;
  canFlight: boolean;
  canRelic: boolean;
  canSpells: boolean;
  hasNascentSoul: boolean;
  canSwordDomain: boolean;
  canVoidDash: boolean;
  canDualResonance: boolean;
  canMahayana: boolean;
}

interface StoredCultivationV2 {
  version: 2;
  rank: number;
  layer: number;
  qi: number;
  peakRank: number;
  nascentIntact: boolean;
  soulForm: boolean;
  claimedKeys: string[];
  fallsCount: number;
}

function defaultState(): StoredCultivationV2 {
  return {
    version: 2,
    rank: 0,
    layer: 1,
    qi: 0,
    peakRank: 0,
    nascentIntact: true,
    soulForm: false,
    claimedKeys: [],
    fallsCount: 0,
  };
}

function readState(getStorage: () => StorageLike): StoredCultivationV2 {
  const initial = defaultState();
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey) || 'null');
    if (raw?.version === 2) {
      const rank = Number.isSafeInteger(raw.rank) ? Math.max(0, Math.min(majorRealms.length - 1, raw.rank)) : 0;
      const maxLayer = majorRealms[rank].maxLayer;
      const layer = Number.isSafeInteger(raw.layer) ? Math.max(1, Math.min(maxLayer, raw.layer)) : 1;
      const peakRank = Number.isSafeInteger(raw.peakRank) ? Math.max(rank, Math.min(majorRealms.length - 1, raw.peakRank)) : rank;
      return {
        version: 2,
        rank,
        layer,
        qi: Number.isSafeInteger(raw.qi) ? Math.max(0, Math.min(999999, raw.qi)) : 0,
        peakRank,
        nascentIntact: raw.nascentIntact !== false,
        soulForm: raw.soulForm === true && rank >= 4,
        claimedKeys: Array.isArray(raw.claimedKeys) ? raw.claimedKeys.filter((k: unknown) => typeof k === 'string').slice(-256) : [],
        fallsCount: Number.isSafeInteger(raw.fallsCount) ? Math.max(0, raw.fallsCount) : 0,
      };
    }
    // Seamless migration from legacy v1 `xuejin-realms` if present!
    const legacy = JSON.parse(getStorage().getItem('xuejin-realms') || 'null');
    if (legacy?.version === 1 && Number.isSafeInteger(legacy.rank)) {
      const migratedRank = Math.max(1, Math.min(5, legacy.rank + 1)); // legacy 0(炼气)->1, 1(筑基)->2, 2(金丹)->3, 3(元婴)->4, 4(化神)->5
      return {
        ...initial,
        rank: migratedRank,
        layer: 1,
        qi: Number.isSafeInteger(legacy.insight) ? Math.max(0, legacy.insight) : 0,
        peakRank: migratedRank,
      };
    }
    return initial;
  } catch {
    return initial;
  }
}

export interface CultivationView {
  rank: number;
  name: string;
  layer: number;
  maxLayer: number;
  fullLabel: string;
  qi: number;
  qiRequired: number;
  stoneCost: number;
  atLayerCap: boolean;
  canAdvanceLayer: boolean;
  canBreakthroughMajor: boolean;
  nextMajorName: string | null;
  nextMajorUnlock: string;
  peakRank: number;
  nascentIntact: boolean;
  soulForm: boolean;
  fallsCount: number;
  capabilities: CultivationCapabilities;
  stats: {
    maxHealth: number;
    maxSpirit: number;
    damageScale: number;
    dashCooldownScale: number;
    damageTakenScale: number;
  };
  unlockTitle: string;
  unlockSummary: string;
}

export function createCultivationV2(getStorage: () => StorageLike = () => globalThis.localStorage) {
  let state = readState(getStorage);

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep playable when storage is disabled.
    }
  }

  function currentDef(): MajorRealmDef {
    return majorRealms[state.rank] ?? majorRealms[0];
  }

  function qiRequiredForCurrent(): number {
    const def = currentDef();
    if (state.rank === 0) return def.baseQiPerLayer;
    return Math.round(def.baseQiPerLayer * (1 + (state.layer - 1) * 0.22));
  }

  function stoneCostForCurrent(discount = 1): number {
    const def = currentDef();
    const raw = state.rank === 0
      ? def.baseStonePerLayer
      : Math.round(def.baseStonePerLayer * (1 + (state.layer - 1) * 0.18));
    return Math.max(5, Math.round(raw * discount));
  }

  function capabilities(): CultivationCapabilities {
    // Remember peak capabilities selectively on realm drop (preserves flight/relic/spells once mastered!)
    const effective = Math.max(state.rank, Math.min(state.peakRank, 3));
    return {
      canSpiritPool: state.rank >= 1 || effective >= 1,
      canCounter: state.rank >= 1 || effective >= 1,
      canFlight: state.rank >= 2 || effective >= 2,
      canRelic: state.rank >= 2 || effective >= 2,
      canSpells: state.rank >= 3 || effective >= 3,
      hasNascentSoul: state.rank >= 4,
      canSwordDomain: state.rank >= 5,
      canVoidDash: state.rank >= 6,
      canDualResonance: state.rank >= 7,
      canMahayana: state.rank >= 8,
    };
  }

  function computedStats() {
    const def = currentDef();
    const layerRatio = state.rank === 0 ? 0 : (state.layer - 1) / 9;
    const nextDef = majorRealms[state.rank + 1];
    const hpSpan = nextDef ? (nextDef.baseHp - def.baseHp) * 0.72 : 95;
    const spSpan = nextDef ? (nextDef.baseSpirit - def.baseSpirit) * 0.72 : 65;
    const dmgSpan = nextDef ? (nextDef.damageScale - def.damageScale) * 0.72 : 0.65;
    const caps = capabilities();
    return {
      maxHealth: Math.round(def.baseHp + hpSpan * layerRatio),
      maxSpirit: Math.round(def.baseSpirit + spSpan * layerRatio),
      damageScale: Number(((def.damageScale + dmgSpan * layerRatio) * (caps.canDualResonance ? 1.15 : 1) * (caps.canMahayana ? 1.15 : 1)).toFixed(3)),
      dashCooldownScale: caps.canVoidDash ? 0.78 : 1,
      damageTakenScale: caps.canDualResonance ? 0.88 : 1,
    };
  }

  return {
    reload() {
      state = readState(getStorage);
    },
    gainQi(amount: number, uniqueKey?: string): number {
      if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
      if (uniqueKey) {
        if (state.claimedKeys.includes(uniqueKey)) return 0;
        state.claimedKeys.push(uniqueKey);
      }
      state.qi = Math.min(999999, state.qi + amount);
      save();
      return amount;
    },
    addBonusQi(amount: number) {
      if (!Number.isFinite(amount) || amount <= 0) return 0;
      state.qi = Math.min(999999, state.qi + Math.floor(amount));
      const def = currentDef();
      const neededQi = qiRequiredForCurrent();
      if (state.rank === 0 && state.qi >= neededQi) {
        state.qi -= neededQi;
        state.rank = 1;
        state.layer = 1;
        state.peakRank = Math.max(state.peakRank, 1);
      } else if (state.rank > 0 && state.layer < def.maxLayer && state.qi >= neededQi) {
        state.qi -= neededQi;
        state.layer += 1;
      }
      save();
      return Math.floor(amount);
    },
    /**
     * Active resource-driven cultivation: spend Spirit Stones (or optional Qi herb/pill) to gain Qi and break through sub-layers (1 -> 10).
     */
    cultivate(ctx: {
      stones: number;
      spendStones: (n: number) => boolean;
      veinDiscount?: number;
      herbId?: string;
      consumeItem?: (id: string) => boolean;
    }): { ok: boolean; error?: string; leveledUp?: boolean; majorReady?: boolean; qiGained?: number; cost?: number; label?: string } {
      const def = currentDef();
      const atCap = state.rank > 0 && state.layer >= def.maxLayer;
      const neededQi = qiRequiredForCurrent();
      if (atCap && state.qi >= neededQi) {
        return { ok: false, error: `已达「${formatLayerLabel(state.rank, state.layer)}圆满」，请突破至「${majorRealms[state.rank + 1]?.name ?? '飞升'}境」！` };
      }
      const discount = ctx.veinDiscount ?? 1;
      const cost = stoneCostForCurrent(discount);
      let bonusQi = 0;
      if (ctx.herbId && ctx.consumeItem && ctx.consumeItem(ctx.herbId)) {
        bonusQi = ctx.herbId === 'merit_pill' ? Math.max(neededQi, 45)
          : ctx.herbId === 'spirit_pill' ? Math.round(neededQi * 0.7)
            : Math.round(neededQi * 0.45);
      } else {
        if (ctx.stones < cost || !ctx.spendStones(cost)) {
          return { ok: false, error: `灵石不足（本次引灵吐纳需 ${cost} 灵石）。` };
        }
      }
      const qiGained = bonusQi > 0 ? bonusQi : neededQi;
      state.qi = Math.min(999999, state.qi + qiGained);

      let leveledUp = false;
      if (state.rank === 0 && state.qi >= neededQi) {
        // Mortal -> Qi Condensation Layer 1 directly upon Qi Awakening!
        state.qi -= neededQi;
        state.rank = 1;
        state.layer = 1;
        state.peakRank = Math.max(state.peakRank, 1);
        leveledUp = true;
      } else if (state.rank > 0 && state.layer < def.maxLayer && state.qi >= neededQi) {
        state.qi -= neededQi;
        state.layer += 1;
        leveledUp = true;
      }
      save();
      const nowDef = currentDef();
      const majorReady = state.rank > 0 && state.layer >= nowDef.maxLayer && state.qi >= qiRequiredForCurrent() && state.rank < majorRealms.length - 1;
      return {
        ok: true,
        leveledUp,
        majorReady,
        qiGained,
        cost: bonusQi > 0 ? 0 : cost,
        label: formatLayerLabel(state.rank, state.layer),
      };
    },
    canBreakthroughMajor(): boolean {
      if (state.rank >= majorRealms.length - 1) return false;
      const def = currentDef();
      return state.layer >= def.maxLayer && state.qi >= qiRequiredForCurrent();
    },
    /**
     * Completes a Major Realm Ascension (e.g. 炼气十层圆满 -> 筑基一层, ... -> 大乘一层).
     */
    completeMajorBreakthrough(): { ok: boolean; error?: string; newRank?: number; name?: string; unlockTitle?: string; unlockSummary?: string } {
      if (!this.canBreakthroughMajor()) {
        return { ok: false, error: '需先修炼至当前大境十层圆满且灵气充盈，方可破境。' };
      }
      const neededQi = qiRequiredForCurrent();
      state.qi = Math.max(0, state.qi - neededQi);
      state.rank += 1;
      state.layer = 1;
      state.peakRank = Math.max(state.peakRank, state.rank);
      if (state.rank >= 4) {
        state.nascentIntact = true;
        state.soulForm = false;
      }
      save();
      const next = currentDef();
      return {
        ok: true,
        newRank: state.rank,
        name: next.name,
        unlockTitle: next.unlockTitle,
        unlockSummary: next.unlockSummary,
      };
    },
    /**
     * Nascent Soul (元婴+) Second Life handler when mortal HP hits 0.
     */
    handleFatalBlow(): { outcome: 'nascent-escape' | 'realm-drop' | 'normal-defeat'; newLabel: string; droppedFrom?: string } {
      if (state.rank < 4) {
        return { outcome: 'normal-defeat', newLabel: formatLayerLabel(state.rank, state.layer) };
      }
      if (state.nascentIntact && !state.soulForm) {
        state.nascentIntact = false;
        state.soulForm = true;
        save();
        return { outcome: 'nascent-escape', newLabel: formatLayerLabel(state.rank, state.layer) };
      }
      // Second death while in Nascent Soul form -> 兵解跌落一个大境界, preserving peakRank abilities & gear!
      const prev = formatLayerLabel(state.rank, state.layer);
      state.rank = Math.max(3, state.rank - 1);
      state.layer = majorRealms[state.rank].maxLayer;
      state.qi = Math.floor(qiRequiredForCurrent() * 0.5);
      state.nascentIntact = true;
      state.soulForm = false;
      state.fallsCount += 1;
      save();
      return { outcome: 'realm-drop', newLabel: formatLayerLabel(state.rank, state.layer), droppedFrom: prev };
    },
    repairNascentBody(ctx: { stones: number; spendStones: (n: number) => boolean }): { ok: boolean; error?: string; cost?: number } {
      if (!state.soulForm && state.nascentIntact) return { ok: false, error: '道体无恙，无需重塑肉身。' };
      const cost = 45 + state.rank * 15;
      if (ctx.stones < cost || !ctx.spendStones(cost)) return { ok: false, error: `重塑肉身需 ${cost} 灵石。` };
      state.nascentIntact = true;
      state.soulForm = false;
      save();
      return { ok: true, cost };
    },
    capabilities,
    view(veinDiscount = 1): CultivationView {
      const def = currentDef();
      const nextMajor = majorRealms[state.rank + 1] ?? null;
      const qiReq = qiRequiredForCurrent();
      const atLayerCap = state.rank > 0 && state.layer >= def.maxLayer;
      return {
        rank: state.rank,
        name: def.name,
        layer: state.layer,
        maxLayer: def.maxLayer,
        fullLabel: formatLayerLabel(state.rank, state.layer),
        qi: state.qi,
        qiRequired: qiReq,
        stoneCost: stoneCostForCurrent(veinDiscount),
        atLayerCap,
        canAdvanceLayer: !atLayerCap || state.qi < qiReq,
        canBreakthroughMajor: this.canBreakthroughMajor(),
        nextMajorName: nextMajor?.name ?? null,
        nextMajorUnlock: nextMajor ? `${nextMajor.unlockTitle}：${nextMajor.unlockSummary}` : '已达大乘圆满，静候飞升',
        peakRank: state.peakRank,
        nascentIntact: state.nascentIntact,
        soulForm: state.soulForm,
        fallsCount: state.fallsCount,
        capabilities: capabilities(),
        stats: computedStats(),
        unlockTitle: def.unlockTitle,
        unlockSummary: def.unlockSummary,
      };
    },
  };
}
