import type { StorageLike } from './treasures.ts';

const storageKey = 'xuejin-life-skills';

export interface FortuneDef {
  id: 'qi' | 'stone' | 'alchemy' | 'fishing';
  tier: string;
  title: string;
  poem: string;
  effectLabel: string;
  qiScale: number;
  stoneScale: number;
  alchemyTierBonus: number;
  fishingRareBoost: boolean;
}

export const fortunes: readonly FortuneDef[] = [
  {
    id: 'qi',
    tier: '大吉',
    title: '紫气东来 · 灵脉贯通',
    poem: '云开雪霁见灵峰，一吐青岚九窍通。',
    effectLabel: '今日修炼灵气收益 +30%',
    qiScale: 1.3,
    stoneScale: 1,
    alchemyTierBonus: 0,
    fishingRareBoost: false,
  },
  {
    id: 'stone',
    tier: '上吉',
    title: '商道通幽 · 灵石盈囊',
    poem: '行舟四海聚千珍，坊市奇货落掌心。',
    effectLabel: '今日击杀与行商灵石收益 +20%',
    qiScale: 1,
    stoneScale: 1.2,
    alchemyTierBonus: 0,
    fishingRareBoost: false,
  },
  {
    id: 'alchemy',
    tier: '上吉',
    title: '真火纯青 · 炉开九转',
    poem: '文武火候恰当时，丹成十里鹤先知。',
    effectLabel: '今日控火炼丹成丹品质额外 +1 档',
    qiScale: 1,
    stoneScale: 1,
    alchemyTierBonus: 1,
    fishingRareBoost: false,
  },
  {
    id: 'fishing',
    tier: '中吉',
    title: '碧潭有缘 · 沉匣出世',
    poem: '寒丝垂落雪泉深，一竿钓起古仙音。',
    effectLabel: '今日灵潭垂钓古匣装备与珍鱼概率翻倍',
    qiScale: 1,
    stoneScale: 1,
    alchemyTierBonus: 0,
    fishingRareBoost: true,
  },
];

export interface AlchemyRecipe {
  id: string;
  outputItem: string;
  name: string;
  summary: string;
  stoneCost: number;
  materials: Record<string, number>;
}

export const alchemyRecipes: readonly AlchemyRecipe[] = [
  {
    id: 'craft_healing',
    outputItem: 'healing_pill',
    name: '回春丹',
    summary: '恢复气血与稳固根基，控火达上品可多成丹药。',
    stoneCost: 12,
    materials: { frost_herb: 1 },
  },
  {
    id: 'craft_spirit',
    outputItem: 'spirit_pill',
    name: '聚灵丹',
    summary: '修炼吐纳极佳丹药，也可战斗瞬间回满灵力。',
    stoneCost: 18,
    materials: { frost_herb: 1, monster_core: 1 },
  },
  {
    id: 'craft_fury',
    outputItem: 'fury_pill',
    name: '狂雷暴血丹',
    summary: '45 秒内剑气与术法伤害 +30%，强攻首领利器。',
    stoneCost: 26,
    materials: { monster_core: 1 },
  },
  {
    id: 'craft_merit',
    outputItem: 'merit_pill',
    name: '洗髓丹',
    summary: '服之大增修为灵气与道行，助你速破小层。',
    stoneCost: 38,
    materials: { cold_iron: 1, monster_core: 1 },
  },
];

export interface DaoChoice {
  id: string;
  label: string;
  tendency: 'clarity' | 'resolve';
  outcomeText: string;
  stones?: number;
  qi?: number;
  itemId?: string;
  itemQty?: number;
  gearDrop?: boolean;
}

export interface DaoEncounter {
  id: string;
  title: string;
  scene: string;
  choices: readonly DaoChoice[];
}

export const daoEncounters: readonly DaoEncounter[] = [
  {
    id: 'injured_rogue',
    title: '雪林偶遇重伤散修',
    scene: '山道松下坐着一名气若游丝的青衫散修，怀中紧抱着一只刻有古篆的木匣，见你靠近便强撑剑诀。',
    choices: [
      {
        id: 'help',
        label: '赠药护法，送其下山（道心清明 +1）',
        tendency: 'clarity',
        outcomeText: '散修感激涕零，临别赠你一卷吐纳心诀与随身灵石，你顿觉道心澄澈。',
        stones: 32,
        qi: 35,
      },
      {
        id: 'trade',
        label: '公平议价，收其古匣秘藏（杀伐果断 +1）',
        tendency: 'resolve',
        outcomeText: '双方立誓两清，你打开木匣，竟得一件流光隐现的遗落装备！',
        gearDrop: true,
      },
    ],
  },
  {
    id: 'ancient_stele',
    title: '断崖残碑剑意',
    scene: '寒崖风雪间露出一截前人留下的剑痕石碑，灵识探入隐隐有凌厉剑气反噬。',
    choices: [
      {
        id: 'meditate',
        label: '静心临摹碑文，细悟剑理（道心清明 +1）',
        tendency: 'clarity',
        outcomeText: '半炷香后灵台清明，丹田灵气沛然涌动，并拾得碑下灵草。',
        qi: 48,
        itemId: 'frost_herb',
        itemQty: 2,
      },
      {
        id: 'shatter',
        label: '以剑破碑中残意，强取剑魄（杀伐果断 +1）',
        tendency: 'resolve',
        outcomeText: '剑光对撞间碑体崩裂，露出一块寒铁精髓与散落灵石。',
        stones: 45,
        itemId: 'cold_iron',
        itemQty: 1,
      },
    ],
  },
  {
    id: 'market_rust_blade',
    title: '坊市蒙尘古剑',
    scene: '云津坊市角落摊位上横着一柄锈迹斑斑的断剑，摊主漫不经心叫价，你的灵觉却察觉其中一丝寒芒。',
    choices: [
      {
        id: 'inspect',
        label: '诚言告知此物不凡，以礼换购（道心清明 +1）',
        tendency: 'clarity',
        outcomeText: '老摊主哈哈大笑，赞你君子之风，不仅赠你丹药，还将古剑原价相让。',
        itemId: 'spirit_pill',
        itemQty: 1,
        gearDrop: true,
      },
      {
        id: 'bargain',
        label: '不动声色压价捡漏，转手获利（杀伐果断 +1）',
        tendency: 'resolve',
        outcomeText: '你快刀斩乱麻收下并转手坊市熟客，净赚一笔可观灵石！',
        stones: 68,
      },
    ],
  },
  {
    id: 'ice_lotus',
    title: '寒潭冰莲初绽',
    scene: '雪崖灵泉深处罕见盛开一株九瓣冰莲，四周寒雾缭绕，似有灵鱼守护其旁。',
    choices: [
      {
        id: 'petal',
        label: '只采两片花瓣，留根续灵（道心清明 +1）',
        tendency: 'clarity',
        outcomeText: '潭中灵气回馈，你修为精进且获寒霜灵草与聚灵丹。',
        qi: 40,
        itemId: 'frost_herb',
        itemQty: 2,
      },
      {
        id: 'harvest_all',
        label: '连根采撷入炉，炼化精粹（杀伐果断 +1）',
        tendency: 'resolve',
        outcomeText: '冰莲精粹尽入囊中，换得洗髓丹与灵石赏赐。',
        stones: 28,
        itemId: 'merit_pill',
        itemQty: 1,
      },
    ],
  },
];

export interface MarketQuote {
  itemId: string;
  name: string;
  basePrice: number;
  multiplier: number;
  sellPrice: number;
  trend: 'surge' | 'steady';
  regionHint: string;
}

export interface TraderOffer {
  id: string;
  name: string;
  summary: string;
  price: number;
  rewardKind: 'item' | 'gear';
  itemId?: string;
  qty?: number;
  purchased: boolean;
}

interface StoredLifeSkills {
  version: 1;
  fortuneDate: string | null;
  fortuneId: FortuneDef['id'] | null;
  daoClarity: number;
  daoResolve: number;
  lastEncounterAt: number;
  encounterIndex: number;
  alchemyLevel: number;
  alchemyCount: number;
  fishingCount: number;
  purchasedOfferSlot: number;
  purchasedOfferIds: string[];
}

const defaultState: StoredLifeSkills = {
  version: 1,
  fortuneDate: null,
  fortuneId: null,
  daoClarity: 0,
  daoResolve: 0,
  lastEncounterAt: 0,
  encounterIndex: 0,
  alchemyLevel: 1,
  alchemyCount: 0,
  fishingCount: 0,
  purchasedOfferSlot: -1,
  purchasedOfferIds: [],
};

function todayKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashInt(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function readState(getStorage: () => StorageLike): StoredLifeSkills {
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey) || 'null');
    if (raw?.version !== 1) return { ...defaultState, purchasedOfferIds: [] };
    return {
      version: 1,
      fortuneDate: typeof raw.fortuneDate === 'string' ? raw.fortuneDate : null,
      fortuneId: fortunes.some((f) => f.id === raw.fortuneId) ? raw.fortuneId : null,
      daoClarity: Number.isFinite(raw.daoClarity) ? Math.max(0, Math.floor(raw.daoClarity)) : 0,
      daoResolve: Number.isFinite(raw.daoResolve) ? Math.max(0, Math.floor(raw.daoResolve)) : 0,
      lastEncounterAt: Number.isFinite(raw.lastEncounterAt) ? raw.lastEncounterAt : 0,
      encounterIndex: Number.isFinite(raw.encounterIndex) ? Math.max(0, Math.floor(raw.encounterIndex)) : 0,
      alchemyLevel: Number.isFinite(raw.alchemyLevel) ? Math.max(1, Math.floor(raw.alchemyLevel)) : 1,
      alchemyCount: Number.isFinite(raw.alchemyCount) ? Math.max(0, Math.floor(raw.alchemyCount)) : 0,
      fishingCount: Number.isFinite(raw.fishingCount) ? Math.max(0, Math.floor(raw.fishingCount)) : 0,
      purchasedOfferSlot: Number.isFinite(raw.purchasedOfferSlot) ? Math.floor(raw.purchasedOfferSlot) : -1,
      purchasedOfferIds: Array.isArray(raw.purchasedOfferIds) ? raw.purchasedOfferIds.filter((s: unknown): s is string => typeof s === 'string') : [],
    };
  } catch {
    return { ...defaultState, purchasedOfferIds: [] };
  }
}

const marketMaterials: ReadonlyArray<{ id: string; name: string; basePrice: number; regions: readonly string[] }> = [
  { id: 'frost_herb', name: '寒霜灵草', basePrice: 12, regions: ['丹霞赤焰谷急收', '云津药行热求'] },
  { id: 'ember_bloom', name: '赤炎花', basePrice: 18, regions: ['照雪铸剑坊收购', '云津药行热求'] },
  { id: 'thunder_vine', name: '紫雷藤', basePrice: 24, regions: ['九霄雷音阁高价收', '海市符师急求'] },
  { id: 'cold_iron', name: '寒铁精髓', basePrice: 28, regions: ['照雪铸剑坊急收', '云津器阁高价收'] },
  { id: 'monster_core', name: '妖兽内丹', basePrice: 22, regions: ['丹霞谷丹房急收', '黑市奇人高价收'] },
];

export function createLifeSkills(getStorage: () => StorageLike = () => globalThis.localStorage) {
  let state = readState(getStorage);

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep playable when storage is disabled.
    }
  }

  function activeFortune(now = Date.now()): FortuneDef | null {
    if (state.fortuneDate !== todayKey(now) || !state.fortuneId) return null;
    return fortunes.find((f) => f.id === state.fortuneId) ?? null;
  }

  function marketSlot(now = Date.now()): number {
    return Math.floor(now / (15 * 60 * 1000));
  }

  function marketQuotes(now = Date.now(), sellPriceScale = 1): MarketQuote[] {
    const slot = marketSlot(now);
    const surgeA = hashInt(slot * 31 + 7) % marketMaterials.length;
    const surgeB = (surgeA + 1 + (hashInt(slot * 17 + 13) % (marketMaterials.length - 1))) % marketMaterials.length;
    return marketMaterials.map((mat, idx) => {
      const isSurge = idx === surgeA || idx === surgeB;
      const mult = isSurge
        ? Number((1.45 + ((hashInt(slot + idx * 19) % 21) / 100)).toFixed(2))
        : Number((1.0 + ((hashInt(slot + idx * 11) % 15) / 100)).toFixed(2));
      const sellPrice = Math.max(1, Math.round(mat.basePrice * mult * sellPriceScale));
      return {
        itemId: mat.id,
        name: mat.name,
        basePrice: mat.basePrice,
        multiplier: mult,
        sellPrice,
        trend: isSurge ? 'surge' : 'steady',
        regionHint: isSurge ? mat.regions[slot % mat.regions.length] : '平价常收',
      };
    });
  }

  function traderOffers(now = Date.now()): TraderOffer[] {
    const slot = marketSlot(now);
    const bought = state.purchasedOfferSlot === slot ? new Set(state.purchasedOfferIds) : new Set<string>();
    const pool: Omit<TraderOffer, 'purchased'>[] = [
      { id: 'offer_herbs', name: '寒霜灵草包（×3）', summary: '行脚商特惠药材，适合炼丹或直接修炼。', price: 24, rewardKind: 'item', itemId: 'frost_herb', qty: 3 },
      { id: 'offer_spirit', name: '特惠聚灵丹（×2）', summary: '比坊市低三成，引灵破层利器。', price: 42, rewardKind: 'item', itemId: 'spirit_pill', qty: 2 },
      { id: 'offer_box', name: '蒙尘仙缘古匣', summary: '开启必得一件随当前境界缩放的随机装备！', price: 65, rewardKind: 'gear' },
      { id: 'offer_iron', name: '精选寒铁精髓（×2）', summary: '铸剑炼洗髓丹稀缺灵材。', price: 44, rewardKind: 'item', itemId: 'cold_iron', qty: 2 },
    ];
    const start = hashInt(slot * 53 + 5) % pool.length;
    const picks = [0, 1, 2].map((i) => pool[(start + i) % pool.length]);
    // Always include the mystery gear box for excitement if not already in the 3
    if (!picks.some((p) => p.id === 'offer_box')) picks[2] = pool[2];
    return picks.map((p) => ({ ...p, purchased: bought.has(p.id) }));
  }

  return {
    reload() {
      state = readState(getStorage);
    },
    activeFortune,
    drawDailyFortune(now = Date.now(), seed?: number): { ok: boolean; error?: string; fortune?: FortuneDef; bonusStones?: number } {
      const today = todayKey(now);
      if (state.fortuneDate === today && state.fortuneId) {
        return { ok: false, error: '今日已求得灵签，明日再来问卜天机。' };
      }
      const pick = seed !== undefined
        ? Math.abs(seed) % fortunes.length
        : hashInt(now + state.alchemyCount * 17 + state.fishingCount * 29) % fortunes.length;
      const fortune = fortunes[pick];
      state.fortuneDate = today;
      state.fortuneId = fortune.id;
      save();
      return { ok: true, fortune, bonusStones: 25 };
    },
    currentEncounter(now = Date.now()): { ready: boolean; cooldownSec: number; encounter: DaoEncounter } {
      const cooldownMs = 90 * 1000;
      const elapsed = now - state.lastEncounterAt;
      const ready = state.lastEncounterAt === 0 || elapsed >= cooldownMs;
      const encounter = daoEncounters[state.encounterIndex % daoEncounters.length];
      return {
        ready,
        cooldownSec: ready ? 0 : Math.ceil((cooldownMs - elapsed) / 1000),
        encounter,
      };
    },
    resolveEncounter(choiceId: string, now = Date.now()): { ok: boolean; error?: string; choice?: DaoChoice } {
      const status = this.currentEncounter(now);
      if (!status.ready) return { ok: false, error: `机缘尚未凝聚（${status.cooldownSec} 秒后再寻机缘）。` };
      const choice = status.encounter.choices.find((c) => c.id === choiceId);
      if (!choice) return { ok: false, error: '无效的道心抉择。' };
      if (choice.tendency === 'clarity') state.daoClarity += 1;
      else state.daoResolve += 1;
      state.lastEncounterAt = now;
      state.encounterIndex += 1;
      save();
      return { ok: true, choice };
    },
    resolveAlchemy(
      recipeId: string,
      accuracyScore: number,
      ctx: {
        stones: number;
        items: Record<string, number>;
        spendStones: (n: number) => boolean;
        consumeItem: (id: string, qty?: number) => boolean;
        factionAlchemyBonus?: number;
        now?: number;
      },
    ): {
      ok: boolean;
      error?: string;
      quality?: '下品' | '中品' | '上品' | '极品';
      outputItem?: string;
      recipeName?: string;
      yieldCount?: number;
      bonusStones?: number;
    } {
      const recipe = alchemyRecipes.find((r) => r.id === recipeId);
      if (!recipe) return { ok: false, error: '未找到丹方。' };
      if (ctx.stones < recipe.stoneCost) return { ok: false, error: `灵石不足（需 ${recipe.stoneCost} 灵石起火）。` };
      for (const [mat, qty] of Object.entries(recipe.materials)) {
        if ((ctx.items[mat] ?? 0) < qty) return { ok: false, error: '炼丹灵材不足，请先采集或购买所需药材。' };
      }
      if (!ctx.spendStones(recipe.stoneCost)) return { ok: false, error: '灵石扣除失败。' };
      for (const [mat, qty] of Object.entries(recipe.materials)) {
        ctx.consumeItem(mat, qty);
      }

      const fort = activeFortune(ctx.now ?? Date.now());
      let tier = accuracyScore >= 88 ? 3 : accuracyScore >= 68 ? 2 : accuracyScore >= 42 ? 1 : 0;
      if (fort?.alchemyTierBonus) tier = Math.min(3, tier + fort.alchemyTierBonus);
      const qualities = ['下品', '中品', '上品', '极品'] as const;
      const quality = qualities[tier];
      const baseYield = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const yieldCount = baseYield + (ctx.factionAlchemyBonus ?? 0);
      const bonusStones = tier === 3 ? 24 : tier === 1 ? 8 : 0;

      state.alchemyCount += 1;
      state.alchemyLevel = Math.min(9, 1 + Math.floor(state.alchemyCount / 3));
      save();
      return {
        ok: true,
        quality,
        outputItem: recipe.outputItem,
        recipeName: recipe.name,
        yieldCount,
        bonusStones,
      };
    },
    resolveFishing(
      quality: 'perfect' | 'good' | 'miss',
      now = Date.now(),
      seed?: number,
    ): {
      caught: boolean;
      title: string;
      detail: string;
      stones: number;
      itemId?: string;
      itemQty?: number;
      gearDrop?: boolean;
    } {
      if (quality === 'miss') {
        return { caught: false, title: '提竿稍慢 · 灵鱼脱钩', detail: '水面泛起涟漪，再甩一竿静候咬钩吧。', stones: 0 };
      }
      state.fishingCount += 1;
      save();
      const fort = activeFortune(now);
      const roll = (seed !== undefined ? Math.abs(seed) : hashInt(now + state.fishingCount * 97)) % 100;
      const rareCut = (quality === 'perfect' ? 35 : 16) * (fort?.fishingRareBoost ? 2 : 1);
      if (roll < rareCut) {
        return {
          caught: true,
          title: '✦ 钓起「沉海古匣」！',
          detail: '古匣寒气四溢，开匣获得一件随境界缩放的奇珍装备！',
          stones: 18,
          gearDrop: true,
        };
      }
      if (roll < rareCut + 28) {
        return {
          caught: true,
          title: '钓获「碧鳞灵鲤」',
          detail: '灵鲤跃出寒潭，交予坊市换得丰厚灵石！',
          stones: quality === 'perfect' ? 54 : 38,
        };
      }
      if (roll < rareCut + 56) {
        return {
          caught: true,
          title: '钓获「水底寒霜灵草」',
          detail: '钩上缠着两株品相完好的灵草与散落碎灵石。',
          stones: 16,
          itemId: 'frost_herb',
          itemQty: 2,
        };
      }
      return {
        caught: true,
        title: '钓获「沉水寒铁精髓」',
        detail: '寒潭深处藏有陨铁矿髓，正是铸剑炼丹佳材！',
        stones: 20,
        itemId: 'cold_iron',
        itemQty: 1,
      };
    },
    marketQuotes,
    traderOffers,
    buyTraderOffer(
      offerId: string,
      ctx: { stones: number; spendStones: (n: number) => boolean; now?: number },
    ): { ok: boolean; error?: string; offer?: TraderOffer } {
      const now = ctx.now ?? Date.now();
      const slot = marketSlot(now);
      const offers = traderOffers(now);
      const offer = offers.find((o) => o.id === offerId);
      if (!offer) return { ok: false, error: '该特惠货品本轮未上架。' };
      if (offer.purchased) return { ok: false, error: '本轮已购过此特惠奇货，下轮行商刷新后再来。' };
      if (ctx.stones < offer.price || !ctx.spendStones(offer.price)) {
        return { ok: false, error: `灵石不足（需 ${offer.price} 灵石）。` };
      }
      if (state.purchasedOfferSlot !== slot) {
        state.purchasedOfferSlot = slot;
        state.purchasedOfferIds = [];
      }
      state.purchasedOfferIds.push(offer.id);
      save();
      return { ok: true, offer };
    },
    bonuses(now = Date.now()) {
      const fort = activeFortune(now);
      return {
        qiScale: fort?.qiScale ?? 1,
        stoneScale: fort?.stoneScale ?? 1,
      };
    },
    view(now = Date.now(), sellPriceScale = 1) {
      const fort = activeFortune(now);
      const enc = this.currentEncounter(now);
      const daoTitle = state.daoClarity > state.daoResolve
        ? '道心清明（仁侠正道）'
        : state.daoResolve > state.daoClarity
          ? '杀伐果断（逍遥霸道）'
          : '道心初澄（不偏不倚）';
      const anglerTitle = state.fishingCount >= 12 ? '碧海玄翁' : state.fishingCount >= 5 ? '寒潭钓客' : '初持竹竿';
      return {
        fortune: fort,
        fortuneDrawnToday: Boolean(fort),
        daoClarity: state.daoClarity,
        daoResolve: state.daoResolve,
        daoTitle,
        encounterReady: enc.ready,
        encounterCooldownSec: enc.cooldownSec,
        encounter: enc.encounter,
        alchemyLevel: state.alchemyLevel,
        alchemyCount: state.alchemyCount,
        recipes: alchemyRecipes,
        fishingCount: state.fishingCount,
        anglerTitle,
        marketQuotes: marketQuotes(now, sellPriceScale),
        traderOffers: traderOffers(now),
      };
    },
  };
}
