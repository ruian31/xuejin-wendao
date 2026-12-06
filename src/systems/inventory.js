const storageKey = 'xuejin-sect';
const maxNumber = 999999;

export const sectFactions = {
  snow_sword: {
    id: 'snow_sword', name: '青冥剑宗', short: '青冥', style: '剑修流',
    summary: '剑击伤害 +12%，精准弹反额外回复 8 点灵力并多削 15 点韧性。',
    bonus: { factionSwordScale: 1.12, parrySpiritBonus: 8, parryPoiseBonus: 15, alchemyExtra: 0, fireBonus: 0, thunderBonus: 0, talismanExtraBolts: 0, talismanDamageScale: 1, lootStoneScale: 1, sellPriceScale: 1 },
  },
  crimson_alchemy: {
    id: 'crimson_alchemy', name: '丹霞赤焰谷', short: '丹霞', style: '丹火流',
    summary: '开炉炼丹额外多成 1 枚丹药，玄火术法与火系攻击伤害 +18%。',
    bonus: { factionSwordScale: 1, parrySpiritBonus: 0, parryPoiseBonus: 0, alchemyExtra: 1, fireBonus: 0.18, thunderBonus: 0, talismanExtraBolts: 0, talismanDamageScale: 1, lootStoneScale: 1, sellPriceScale: 1 },
  },
  nine_thunder: {
    id: 'nine_thunder', name: '九霄雷音阁', short: '雷音', style: '雷符流',
    summary: '九霄引雷符追加第 4 道落雷且伤害 +25%，惊雷术法伤害 +18%。',
    bonus: { factionSwordScale: 1, parrySpiritBonus: 0, parryPoiseBonus: 0, alchemyExtra: 0, fireBonus: 0, thunderBonus: 0.18, talismanExtraBolts: 1, talismanDamageScale: 1.25, lootStoneScale: 1, sellPriceScale: 1 },
  },
  rogue: {
    id: 'rogue', name: '自由散修', short: '散修', style: '孤客黑市流',
    summary: '野外与首领灵石掉落 +25%，售卖灵材溢价 +20%，免阶位直入散修黑市购奇丹法宝。',
    bonus: { factionSwordScale: 1.05, parrySpiritBonus: 0, parryPoiseBonus: 0, alchemyExtra: 0, fireBonus: 0.05, thunderBonus: 0.05, talismanExtraBolts: 0, talismanDamageScale: 1, lootStoneScale: 1.25, sellPriceScale: 1.2 },
  },
  custom: {
    id: 'custom', name: '自建仙宗', short: '宗主', style: '开宗立派',
    summary: '统御自建山门，享灵脉税收、弟子委派与护山镇宗印成长加成。',
    bonus: { factionSwordScale: 1.06, parrySpiritBonus: 4, parryPoiseBonus: 8, alchemyExtra: 0, fireBonus: 0.06, thunderBonus: 0.06, talismanExtraBolts: 0, talismanDamageScale: 1.08, lootStoneScale: 1.1, sellPriceScale: 1.08 },
  },
};

export const sectRanks = [
  { id: 0, name: '外门弟子', contribution: 0, stipend: 40, pavilionFloor: 1, title: '初入青冥剑宗外门，可自由出入藏宝阁一层与任务殿。' },
  { id: 1, name: '内门弟子', contribution: 60, stipend: 85, pavilionFloor: 2, title: '于演武台胜过内门师兄，开启藏宝阁二层丹方与高阶剑诀。' },
  { id: 2, name: '真传弟子', contribution: 160, stipend: 150, pavilionFloor: 3, title: '剑心通明，开启藏宝阁三层绝品秘录与古宝铸炼。' },
  { id: 3, name: '剑宗首席', contribution: 320, stipend: 240, pavilionFloor: 3, title: '青冥剑宗当代首席，剑压群峰，俸禄丰厚。' },
];

export const swordTiers = [
  { tier: 0, name: '凡铁 · 青霜剑', damageBonus: 0, stones: 0, iron: 0, minRank: 0, summary: '入门制式长剑，剑锋尚可引动霜火雷三气。' },
  { tier: 1, name: '灵器 · 寒渊剑', damageBonus: 0.12, stones: 160, iron: 2, minRank: 0, summary: '融入寒铁精髓重铸，全伤害 +12%，剑光愈加澄澈。' },
  { tier: 2, name: '法宝 · 青冥剑', damageBonus: 0.25, stones: 340, iron: 5, minRank: 1, summary: '内门真火淬炼，全伤害 +25%，剑气范围扩大。' },
  { tier: 3, name: '古宝 · 问心剑', damageBonus: 0.42, stones: 620, iron: 9, minRank: 2, summary: '引天雷入锋，全伤害 +42%，三段剑击更易破势。' },
];

export const itemCatalog = {
  heal_pill: {
    id: 'heal_pill', name: '回春丹', category: '丹药', floor: 1, price: 45, sellPrice: 20,
    summary: '战斗中按 4 服用，立刻恢复 48 点气血。',
  },
  spirit_pill: {
    id: 'spirit_pill', name: '聚灵丹', category: '丹药', floor: 1, price: 40, sellPrice: 18,
    summary: '战斗中按 5 服用，立刻恢复 65 点灵力并清空灵诀冷却。',
  },
  thunder_talisman: {
    id: 'thunder_talisman', name: '九霄引雷符', category: '符箓', floor: 1, price: 75, sellPrice: 32,
    summary: '战斗中按 6 祭出，引三道追踪落雷轰击周围妖物。',
  },
  ward_talisman: {
    id: 'ward_talisman', name: '护雪金符', category: '符箓', floor: 2, price: 85, sellPrice: 38,
    summary: '在储物袋使用，15 秒内减免 40% 所受伤害。',
  },
  foundation_pill: {
    id: 'foundation_pill', name: '筑基护劫丹', category: '丹药', floor: 2, price: 140, sellPrice: 65,
    summary: '破境或首领战前服用，获得 30 秒护劫灵盾（减伤 45%）。',
  },
  revive_pill: {
    id: 'revive_pill', name: '九转还魂丹', category: '丹药', floor: 2, price: 190, sellPrice: 85,
    summary: '存于储物袋中，濒死时自动生效免死，恢复 60% 气血并护体 2 秒。',
  },
  merit_pill: {
    id: 'merit_pill', name: '紫霄洗髓丹', category: '丹药', floor: 2, price: 160, sellPrice: 70,
    summary: '服用立刻精进 25 点道行修为，直逼渡劫门槛。',
  },
  temper_pill: {
    id: 'temper_pill', name: '凝元培基丹', category: '丹药', floor: 2, price: 150, sellPrice: 65,
    summary: '洗髓培元，永久 +15 气血上限与 +10 灵力上限（每大境界限服 2 枚）。',
  },
  fury_pill: {
    id: 'fury_pill', name: '赤焰狂灵丹', category: '丹药', floor: 1, price: 95, sellPrice: 42,
    summary: '散修黑市奇丹：服用后 30 秒全伤害 +30%（所受伤害 +15%）。',
  },
  fortune_pill: {
    id: 'fortune_pill', name: '聚财招灵丹', category: '丹药', floor: 1, price: 90, sellPrice: 40,
    summary: '服用后 5 分钟内击杀与采矿灵石掉落 +50%（配合血月翻至 3 倍！）。',
  },
  perfect_foundation_pill: {
    id: 'perfect_foundation_pill', name: '极品筑基护劫丹', category: '丹药', floor: 99, price: 0, sellPrice: 0,
    summary: '仙楼拍品，服用后获得 42 秒护劫灵盾，减伤 60%。',
  },
  mutant_egg: {
    id: 'mutant_egg', name: '变异灵宠蛋', category: '灵宠', floor: 99, price: 0, sellPrice: 0,
    summary: '到伴灵谱选择以霜、火或雷唤醒一种尚未结契的灵宠。',
  },
  ancient_blade: {
    id: 'ancient_blade', name: '古宝剑胚', category: '灵材', floor: 99, price: 0, sellPrice: 0,
    summary: '重铸本命飞剑时自动消耗一枚，把灵石费用减去 60，寒铁精髓需求减去最多 3 枚。',
  },
  frost_seed: { id: 'frost_seed', name: '寒霜草种', category: '种子', floor: 99, price: 0, sellPrice: 4, summary: '可在洞府灵田种下。' },
  ember_seed: { id: 'ember_seed', name: '赤炎花种', category: '种子', floor: 99, price: 0, sellPrice: 5, summary: '妖林灵草吐蕊后所得，可在洞府种下。' },
  thunder_seed: { id: 'thunder_seed', name: '紫雷藤种', category: '种子', floor: 99, price: 0, sellPrice: 6, summary: '常寄生寒铁矿与陨铁旁，可在洞府种下。' },
  ember_bloom: { id: 'ember_bloom', name: '赤炎花', category: '灵材', floor: 99, price: 0, sellPrice: 34, summary: '带真火余温。可与妖兽内丹同炼聚灵丹。' },
  thunder_vine: { id: 'thunder_vine', name: '紫雷藤', category: '灵材', floor: 99, price: 0, sellPrice: 45, summary: '引雷入符，可炼制九霄引雷符。' },
  frost_herb: {
    id: 'frost_herb', name: '寒霜灵草', category: '灵材', floor: 99, price: 0, sellPrice: 24,
    summary: '寒霜妖林采集所得，可炼制回春丹或在云津坊市售出换灵石。',
  },
  monster_core: {
    id: 'monster_core', name: '妖兽内丹', category: '灵材', floor: 99, price: 0, sellPrice: 30,
    summary: '斩杀妖物凝结的灵丹，可用于任务悬赏、炼丹或在坊市出售。',
  },
  cold_iron: {
    id: 'cold_iron', name: '寒铁精髓', category: '灵材', floor: 99, price: 0, sellPrice: 68,
    summary: '采矿或击败首领所得珍材，用于铸炼进阶本命飞剑。',
  },
};

export const manualsCatalog = {
  green_lotus: {
    id: 'green_lotus', name: '《青莲疾风剑谱》', floor: 1, stones: 120, contribution: 20,
    summary: '习得后剑击攻击范围 +15%，移动速度小幅提升。',
  },
  cloud_thunder: {
    id: 'cloud_thunder', name: '《流云御雷诀》', floor: 2, stones: 240, contribution: 60,
    summary: '习得后元素术法冷却缩短 16%，灵力自动回复 +20%。',
  },
  myriad_swords: {
    id: 'myriad_swords', name: '《万剑朝宗残卷》', floor: 3, stones: 420, contribution: 140,
    summary: '习得后每打出三段剑击或反击，额外唤出飞剑追击周围妖物。',
  },
  snowsea: {
    id: 'snowsea', name: '《雪海覆潮残卷》', floor: 99, stones: 0, contribution: 0,
    summary: '天阶剑诀残卷。研习后剑击伤害提高 10%，攻击范围提高 12%。',
  },
};

export const alchemyRecipes = [
  {
    id: 'brew_heal', output: 'heal_pill', quantity: 2, name: '炼制 · 回春丹 ×2',
    stones: 25, materials: { frost_herb: 2 },
    summary: '以寒霜灵草入炉炼成两枚回春丹，远比直接采买划算。',
  },
  {
    id: 'brew_spirit', output: 'spirit_pill', quantity: 2, name: '炼制 · 聚灵丹 ×2',
    stones: 25, materials: { monster_core: 1, frost_herb: 1 },
    summary: '提炼妖兽内丹与寒草灵气，成丹两枚。',
  },
  {
    id: 'brew_foundation', output: 'foundation_pill', quantity: 1, name: '炼制 · 筑基护劫丹',
    stones: 60, materials: { monster_core: 2, cold_iron: 1 },
    summary: '渡劫与首领决战前的护身奇丹，大幅减免天雷与重击伤害。',
  },
  { id: 'brew_ember', output: 'spirit_pill', quantity: 2, name: '炼制 · 赤炎聚灵丹 ×2', stones: 18, materials: { ember_bloom: 1, monster_core: 1 }, summary: '用赤炎花代替寒霜草，成丹更省灵石。' },
  { id: 'brew_thunder', output: 'thunder_talisman', quantity: 2, name: '炼制 · 九霄引雷符 ×2', stones: 38, materials: { thunder_vine: 1, monster_core: 1 }, summary: '以紫雷藤染符，留用妖兽内丹中的灵火。' },
  { id: 'brew_fury', output: 'fury_pill', quantity: 1, name: '炼制 · 赤焰狂灵丹', stones: 40, materials: { ember_bloom: 1, monster_core: 1 }, summary: '催动赤炎真火成狂灵奇丹，30 秒全伤暴涨 30%。' },
  { id: 'brew_fortune', output: 'fortune_pill', quantity: 1, name: '炼制 · 聚财招灵丹', stones: 35, materials: { frost_herb: 2, monster_core: 1 }, summary: '服下后 5 分钟内猎妖灵石掉落大增 +50%。' },
  { id: 'brew_merit', output: 'merit_pill', quantity: 1, name: '炼制 · 紫霄洗髓丹', stones: 75, materials: { thunder_vine: 1, ember_bloom: 1 }, summary: '凝紫霄雷露入丹，服之立增 25 点道行修为。' },
  { id: 'brew_temper', output: 'temper_pill', quantity: 1, name: '炼制 · 凝元培基丹', stones: 70, materials: { frost_herb: 2, cold_iron: 1 }, summary: '淬体培基，永久提升气血与灵力上限。' },
  { id: 'brew_revive', output: 'revive_pill', quantity: 1, name: '炼制 · 九转还魂丹', stones: 95, materials: { ember_bloom: 1, thunder_vine: 1, cold_iron: 1 }, summary: '绝境续命至宝，濒死自动复生 60% 气血。' },
];

const safeInt = (value, max = maxNumber) => Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0;
const auctionGoods = { manual: null, pill: 'perfect_foundation_pill', egg: 'mutant_egg', blade: 'ancient_blade' };
const pets = ['fox', 'spirit', 'crane'];
const petThresholds = [0, 18, 48, 90];
const roadStages = ['marked', 'loot'];
const validReceipt = (key) => typeof key === 'string' && key.length > 0 && key.length <= 100;

function receipts(value) {
  return Array.isArray(value) ? [...new Set(value.filter(validReceipt))].slice(-192) : [];
}

function wildernessProfile(data) {
  return { helped: data?.helped === true, mapPending: data?.helped === true && data.mapPending === true, claimed: receipts(data?.claimed) };
}

function companionProfile(data) {
  const owned = {};
  for (const id of pets) {
    if (data?.owned && Object.hasOwn(data.owned, id)) owned[id] = safeInt(data.owned[id], petThresholds.at(-1));
  }
  return { owned, active: Object.hasOwn(owned, data?.active) ? data.active : null };
}

function auctionProfile(data) {
  const ambush = data?.ambush;
  return {
    window: safeInt(data?.window, Number.MAX_SAFE_INTEGER),
    wins: Array.isArray(data?.wins) ? [...new Set(data.wins.filter((id) => Object.hasOwn(auctionGoods, id)))] : [],
    ambush: roadStages.includes(ambush?.stage) && Object.hasOwn(auctionGoods, ambush.lot) ? { stage: ambush.stage, lot: ambush.lot } : null,
  };
}

function companionInfo(id, xp) {
  const rank = petThresholds.findLastIndex((value) => xp >= value) + 1;
  return { id, xp, rank, next: petThresholds[rank] ?? null };
}

function readProfile(getStorage) {
  const initial = {
    version: 1,
    stones: 90,
    contribution: 0,
    sectRank: 0,
    faction: 'snow_sword',
    swordTier: 0,
    items: { heal_pill: 2, spirit_pill: 1, thunder_talisman: 1 },
    manuals: [],
    lastStipendAt: 0,
    lastMeditateAt: 0,
    auction: auctionProfile(),
    companion: companionProfile(),
    caveKit: false,
    caveReceipts: [],
    wilderness: wildernessProfile(),
    temperPillsUsed: 0,
  };
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey));
    if (raw?.version !== 1) return initial;
    const items = {};
    if (raw.items && typeof raw.items === 'object') {
      for (const id of Object.keys(itemCatalog)) {
        const qty = safeInt(raw.items[id], 999);
        if (qty > 0) items[id] = qty;
      }
    }
    const manuals = Array.isArray(raw.manuals)
      ? [...new Set(raw.manuals.filter((id) => Object.hasOwn(manualsCatalog, id)))]
      : [];
    return {
      version: 1,
      stones: safeInt(raw.stones, maxNumber),
      contribution: safeInt(raw.contribution, maxNumber),
      sectRank: safeInt(raw.sectRank, sectRanks.length - 1),
      faction: Object.hasOwn(sectFactions, raw.faction) ? raw.faction : 'snow_sword',
      swordTier: safeInt(raw.swordTier, swordTiers.length - 1),
      items,
      manuals,
      lastStipendAt: Number.isFinite(raw.lastStipendAt) ? Math.max(0, raw.lastStipendAt) : 0,
      lastMeditateAt: Number.isFinite(raw.lastMeditateAt) ? Math.max(0, raw.lastMeditateAt) : 0,
      auction: auctionProfile(raw.auction),
      companion: companionProfile(raw.companion),
      caveKit: raw.caveKit === true,
      caveReceipts: receipts(raw.caveReceipts),
      wilderness: wildernessProfile(raw.wilderness),
      temperPillsUsed: safeInt(raw.temperPillsUsed, 10),
    };
  } catch {
    return initial;
  }
}

export function createSectEconomy(getStorage = () => globalThis.localStorage) {
  let profile = readProfile(getStorage);
  let failedToSave = false;

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(profile));
      failedToSave = false;
    } catch {
      failedToSave = true;
    }
  }

  function rankInfo() {
    return sectRanks[profile.sectRank] ?? sectRanks[0];
  }

  function nextRankInfo() {
    return sectRanks[profile.sectRank + 1] ?? null;
  }

  function swordInfo() {
    return swordTiers[profile.swordTier] ?? swordTiers[0];
  }

  function hasManual(id) {
    return profile.manuals.includes(id);
  }

  function nextSwordInfo() {
    const next = swordTiers[profile.swordTier + 1];
    if (!next || !(profile.items.ancient_blade > 0)) return next ?? null;
    return { ...next, stones: next.stones - 60, iron: Math.max(0, next.iron - 3), usesBlade: true };
  }

  function addQuantity(id, amount = 1) {
    profile.items[id] = Math.min(999, (profile.items[id] ?? 0) + amount);
  }

  function consumeQuantity(id, quantity = 1) {
    const left = (profile.items[id] ?? 0) - quantity;
    if (left > 0) profile.items[id] = left;
    else delete profile.items[id];
  }

  function canBuyAuction(id, window) {
    if (!Object.hasOwn(auctionGoods, id) || (profile.auction.window === window && profile.auction.wins.includes(id))) return false;
    if (id === 'manual') return !hasManual('snowsea');
    if (id === 'egg' && (Object.keys(profile.companion.owned).length + (profile.items.mutant_egg ?? 0) >= pets.length)) return false;
    return (profile.items[auctionGoods[id]] ?? 0) < 999;
  }

  function acquireCompanion(id) {
    profile.companion.owned[id] = 0;
    profile.companion.active = id;
    save();
  }

  function rememberReceipt(list, key) {
    if (!validReceipt(key)) return;
    if (list.length >= 192) list.shift();
    list.push(key);
  }

  function grantBundle({ stones = 0, items = {} }) {
    profile.stones = Math.min(maxNumber, profile.stones + safeInt(stones));
    for (const [id, count] of Object.entries(items)) if (Object.hasOwn(itemCatalog, id) && safeInt(count, 999)) addQuantity(id, safeInt(count, 999));
  }

  return {
    reload() {
      profile = readProfile(getStorage);
    },
    get saved() {
      return !failedToSave;
    },
    get stones() { return profile.stones; },
    auctionAvailable(window) { return Object.keys(auctionGoods).filter((id) => canBuyAuction(id, window)); },
    buyAuctionLot(id, price, ambush, window) {
      if (!Number.isSafeInteger(price) || price <= 0 || profile.stones < price || !canBuyAuction(id, window)) return false;
      if (!Number.isSafeInteger(window) || window < 0) return false;
      if (profile.auction.window !== window) {
        profile.auction.window = window;
        profile.auction.wins = [];
      }
      profile.stones -= price;
      profile.auction.wins.push(id);
      if (id === 'manual') profile.manuals.push('snowsea');
      else addQuantity(auctionGoods[id]);
      if (ambush && !profile.auction.ambush) profile.auction.ambush = { stage: 'marked', lot: id };
      save();
      return true;
    },
    roadAmbush() { return profile.auction.ambush?.stage ?? null; },
    defeatAmbusher() {
      if (profile.auction.ambush?.stage !== 'marked') return false;
      profile.auction.ambush.stage = 'loot';
      save();
      return true;
    },
    claimAmbushBag() {
      if (profile.auction.ambush?.stage !== 'loot') return false;
      profile.auction.ambush = null;
      profile.stones = Math.min(maxNumber, profile.stones + 176);
      addQuantity('heal_pill', 2);
      addQuantity('spirit_pill');
      addQuantity('thunder_talisman');
      save();
      return true;
    },
    hasCompanion(id) { return Object.hasOwn(profile.companion.owned, id); },
    activeCompanion() {
      const id = profile.companion.active;
      return id ? companionInfo(id, profile.companion.owned[id]) : null;
    },
    companionView() {
      return {
        ...profile.companion, owned: Object.entries(profile.companion.owned).map(([id, xp]) => companionInfo(id, xp)),
        eggs: profile.items.mutant_egg ?? 0, cores: profile.items.monster_core ?? 0,
      };
    },
    hatchCompanion(id) {
      if (!pets.includes(id) || Object.hasOwn(profile.companion.owned, id) || !(profile.items.mutant_egg > 0)) return false;
      consumeQuantity('mutant_egg');
      acquireCompanion(id);
      return true;
    },
    rescueFox() {
      if (Object.hasOwn(profile.companion.owned, 'fox') || !(profile.items.heal_pill > 0)) return false;
      consumeQuantity('heal_pill');
      acquireCompanion('fox');
      return true;
    },
    equipCompanion(id) {
      if (id !== null && !Object.hasOwn(profile.companion.owned, id)) return false;
      profile.companion.active = id;
      save();
      return true;
    },
    companionBond(amount, id = profile.companion.active, offerCore = false) {
      if (typeof id !== 'string' || !Object.hasOwn(profile.companion.owned, id) || !Number.isSafeInteger(amount) || amount < 1) return false;
      const cap = petThresholds.at(-1);
      const next = Math.min(cap, profile.companion.owned[id] + amount);
      if (next === profile.companion.owned[id] || (offerCore && !(profile.items.monster_core > 0))) return false;
      if (offerCore) consumeQuantity('monster_core');
      profile.companion.owned[id] = next;
      save();
      return true;
    },
    caveWelcomeKit() {
      if (profile.caveKit) return false;
      profile.caveKit = true;
      grantBundle({ items: { frost_seed: 1, ember_seed: 1, thunder_seed: 1 } });
      save();
      return true;
    },
    caveTransfer({ seed, cost, items }, receipt) {
      if (!validReceipt(receipt)) return false;
      if (profile.caveReceipts.includes(receipt)) return true;
      if (seed !== undefined && (!Object.hasOwn(itemCatalog, seed) || itemCatalog[seed].category !== '种子' || !(profile.items[seed] > 0))) return false;
      if (cost !== undefined && (!Number.isSafeInteger(cost) || cost < 0 || profile.stones < cost)) return false;
      if (seed) consumeQuantity(seed);
      if (cost) profile.stones -= cost;
      if (items) grantBundle({ items: Object.fromEntries(items.map(({ id, count }) => [id, count])) });
      rememberReceipt(profile.caveReceipts, receipt);
      save();
      return true;
    },
    wildernessView() { return { ...profile.wilderness, claimed: [...profile.wilderness.claimed] }; },
    helpWildernessTraveler() {
      if (profile.wilderness.helped || !(profile.items.heal_pill > 0)) return false;
      consumeQuantity('heal_pill');
      profile.wilderness.helped = profile.wilderness.mapPending = true;
      save();
      return true;
    },
    claimWildernessReward(key, reward) {
      if (!validReceipt(key) || profile.wilderness.claimed.includes(key)) return false;
      rememberReceipt(profile.wilderness.claimed, key);
      grantBundle(reward);
      save();
      return true;
    },
    claimWildernessCache(reward) {
      if (!profile.wilderness.mapPending) return false;
      profile.wilderness.mapPending = false;
      grantBundle(reward);
      save();
      return true;
    },
    bonuses() {
      const f = (sectFactions[profile.faction] ?? sectFactions.snow_sword).bonus;
      return {
        damageBonus: swordInfo().damageBonus,
        rangeScale: (hasManual('green_lotus') ? 1.15 : 1) * (hasManual('snowsea') ? 1.12 : 1),
        swordDamageScale: hasManual('snowsea') ? 1.10 : 1,
        factionSwordScale: f.factionSwordScale,
        speedScale: hasManual('green_lotus') ? 1.07 : 1,
        skillCooldownScale: hasManual('cloud_thunder') ? 0.84 : 1,
        spiritRegenScale: hasManual('cloud_thunder') ? 1.2 : 1,
        myriadSwords: hasManual('myriad_swords'),
        parrySpiritBonus: f.parrySpiritBonus,
        parryPoiseBonus: f.parryPoiseBonus,
        alchemyExtra: f.alchemyExtra,
        fireBonus: f.fireBonus,
        thunderBonus: f.thunderBonus,
        talismanExtraBolts: f.talismanExtraBolts,
        talismanDamageScale: f.talismanDamageScale,
        lootStoneScale: f.lootStoneScale ?? 1,
        sellPriceScale: f.sellPriceScale ?? 1,
        temperHpBonus: (profile.temperPillsUsed ?? 0) * 15,
        temperSpiritBonus: (profile.temperPillsUsed ?? 0) * 10,
      };
    },
    joinFaction(factionId, { free = false } = {}) {
      const target = sectFactions[factionId];
      if (!target) return { ok: false, error: '未知宗门或身份。' };
      const currentId = Object.hasOwn(sectFactions, profile.faction) ? profile.faction : 'snow_sword';
      if (currentId === factionId) return { ok: false, error: `你当前已处于「${target.name}」。` };
      const cost = free || factionId === 'rogue' ? 0 : 30;
      if (profile.stones < cost) return { ok: false, error: `拜师贴礼金不足（需 ${cost} 灵石）。` };
      profile.stones -= cost;
      profile.faction = factionId;
      save();
      return { ok: true, faction: target, cost };
    },
    spendStones(amount) {
      const value = safeInt(amount);
      if (value <= 0 || profile.stones < value) return false;
      profile.stones -= value;
      save();
      return true;
    },
    useTemperPill(realmRank = 0) {
      const limit = (Math.max(0, Math.min(4, realmRank)) + 1) * 2;
      if ((profile.temperPillsUsed ?? 0) >= limit) {
        return { ok: false, error: `当前境界培基已达上限（${profile.temperPillsUsed}/${limit}），突破至下一大境后可继续服用。` };
      }
      if ((profile.items.temper_pill ?? 0) <= 0) return { ok: false, error: '储物袋中没有凝元培基丹。' };
      consumeQuantity('temper_pill', 1);
      profile.temperPillsUsed = (profile.temperPillsUsed ?? 0) + 1;
      save();
      return { ok: true, used: profile.temperPillsUsed, limit };
    },
    buyBlackMarket(id) {
      const item = itemCatalog[id];
      if (!item || item.price <= 0) return { ok: false, error: '该物品不可购入。' };
      const isRogue = profile.faction === 'rogue';
      const cost = Math.max(1, Math.round(item.price * (isRogue ? 0.92 : 1.15)));
      if (profile.stones < cost) return { ok: false, error: `灵石不足（需 ${cost} 灵石）。` };
      profile.stones -= cost;
      profile.items[id] = Math.min(999, (profile.items[id] ?? 0) + 1);
      save();
      return { ok: true, item, cost };
    },
    count(id) {
      return profile.items[id] ?? 0;
    },
    addStones(amount) {
      const value = safeInt(amount);
      if (value <= 0) return 0;
      profile.stones = Math.min(maxNumber, profile.stones + value);
      save();
      return value;
    },
    addContribution(amount) {
      const value = safeInt(amount);
      if (value <= 0) return 0;
      profile.contribution = Math.min(maxNumber, profile.contribution + value);
      save();
      return value;
    },
    addItem(id, amount = 1) {
      if (!Object.hasOwn(itemCatalog, id)) return 0;
      const value = safeInt(amount, 999);
      if (value <= 0) return 0;
      profile.items[id] = Math.min(999, (profile.items[id] ?? 0) + value);
      save();
      return value;
    },
    consumeItem(id) {
      if (!Object.hasOwn(itemCatalog, id) || (profile.items[id] ?? 0) <= 0) return false;
      profile.items[id] -= 1;
      if (profile.items[id] <= 0) delete profile.items[id];
      save();
      return true;
    },
    buyItem(id, { discount = 1 } = {}) {
      const item = itemCatalog[id];
      if (!item || item.price <= 0) return { ok: false, error: '该物品不可购入。' };
      const floor = rankInfo().pavilionFloor;
      if (item.floor > floor) return { ok: false, error: `需晋升解锁藏宝阁第 ${item.floor} 层。` };
      const cost = Math.max(1, Math.round(item.price * discount));
      if (profile.stones < cost) return { ok: false, error: `灵石不足（需 ${cost} 灵石）。` };
      profile.stones -= cost;
      profile.items[id] = Math.min(999, (profile.items[id] ?? 0) + 1);
      save();
      return { ok: true, item, cost };
    },
    sellItem(id, quantity = 1, { bonus = 1 } = {}) {
      const item = itemCatalog[id];
      const qty = safeInt(quantity, 999);
      if (!item || item.sellPrice <= 0 || qty <= 0) return { ok: false, error: '该物品无法出售。' };
      if ((profile.items[id] ?? 0) < qty) return { ok: false, error: '储物袋中数量不足。' };
      const earned = Math.max(1, Math.round(item.sellPrice * qty * bonus * this.bonuses().sellPriceScale));
      profile.items[id] -= qty;
      if (profile.items[id] <= 0) delete profile.items[id];
      profile.stones = Math.min(maxNumber, profile.stones + earned);
      save();
      return { ok: true, item, qty, earned };
    },
    buyManual(id) {
      const manual = manualsCatalog[id];
      if (!manual) return { ok: false, error: '未知功法玉简。' };
      if (id === 'snowsea') return { ok: false, error: '此功法只在云津仙楼拍卖。' };
      if (hasManual(id)) return { ok: false, error: '已研习该功法。' };
      if (manual.floor > rankInfo().pavilionFloor) return { ok: false, error: `需解锁藏宝阁第 ${manual.floor} 层。` };
      if (profile.stones < manual.stones) return { ok: false, error: `灵石不足（需 ${manual.stones} 灵石）。` };
      if (profile.contribution < manual.contribution) return { ok: false, error: `宗门贡献不足（需 ${manual.contribution}）。` };
      profile.stones -= manual.stones;
      profile.contribution -= manual.contribution;
      profile.manuals.push(id);
      save();
      return { ok: true, manual };
    },
    craftRecipe(recipeId) {
      const recipe = alchemyRecipes.find((item) => item.id === recipeId);
      if (!recipe) return { ok: false, error: '未知丹方。' };
      if (profile.stones < recipe.stones) return { ok: false, error: `灵石不足（需 ${recipe.stones} 灵石）。` };
      for (const [matId, needed] of Object.entries(recipe.materials)) {
        if ((profile.items[matId] ?? 0) < needed) {
          return { ok: false, error: `${itemCatalog[matId]?.name || matId}不足（需 ${needed}）。` };
        }
      }
      profile.stones -= recipe.stones;
      for (const [matId, needed] of Object.entries(recipe.materials)) {
        profile.items[matId] -= needed;
        if (profile.items[matId] <= 0) delete profile.items[matId];
      }
      const extra = itemCatalog[recipe.output]?.category === '丹药' ? this.bonuses().alchemyExtra : 0;
      const produced = recipe.quantity + extra;
      profile.items[recipe.output] = Math.min(999, (profile.items[recipe.output] ?? 0) + produced);
      save();
      return { ok: true, recipe, produced, extra, outputItem: itemCatalog[recipe.output] };
    },
    forgeNextSword() {
      const next = nextSwordInfo();
      if (!next) return { ok: false, error: '本命飞剑已臻古宝圆满。' };
      if (profile.sectRank < next.minRank) {
        return { ok: false, error: `需先晋升至「${sectRanks[next.minRank].name}」方可铸炼。` };
      }
      if (profile.stones < next.stones) return { ok: false, error: `灵石不足（需 ${next.stones} 灵石）。` };
      if ((profile.items.cold_iron ?? 0) < next.iron) return { ok: false, error: `寒铁精髓不足（需 ${next.iron}）。` };
      profile.stones -= next.stones;
      consumeQuantity('cold_iron', next.iron);
      if (next.usesBlade) consumeQuantity('ancient_blade');
      profile.swordTier = next.tier;
      save();
      return { ok: true, sword: next };
    },
    canPromote() {
      const next = nextRankInfo();
      return Boolean(next && profile.contribution >= next.contribution);
    },
    promoteSectRank() {
      const next = nextRankInfo();
      if (!next) return { ok: false, error: '已位列剑宗首席。' };
      if (profile.contribution < next.contribution) {
        return { ok: false, error: `宗门贡献尚缺（需 ${next.contribution}，当前 ${profile.contribution}）。` };
      }
      profile.sectRank = next.id;
      profile.stones = Math.min(maxNumber, profile.stones + next.stipend);
      save();
      return { ok: true, rank: next };
    },
    claimCaveRewards(nowMs = Date.now()) {
      const cooldownMs = 3 * 60 * 1000;
      const elapsed = nowMs - profile.lastMeditateAt;
      if (profile.lastMeditateAt > 0 && elapsed < cooldownMs) {
        const wait = Math.ceil((cooldownMs - elapsed) / 1000);
        return { ok: false, waitSeconds: wait, error: `灵脉尚在汇聚，请 ${wait} 秒后再来吐纳。` };
      }
      const rank = rankInfo();
      const stones = rank.stipend;
      const insight = 8 + profile.sectRank * 4;
      profile.stones = Math.min(maxNumber, profile.stones + stones);
      profile.lastMeditateAt = nowMs;
      profile.lastStipendAt = nowMs;
      save();
      return { ok: true, stones, insight, rankName: rank.name };
    },
    view() {
      const rank = rankInfo();
      const nextRank = nextRankInfo();
      const sword = swordInfo();
      const nextSword = nextSwordInfo();
      const faction = sectFactions[profile.faction] ?? sectFactions.snow_sword;
      return {
        stones: profile.stones,
        contribution: profile.contribution,
        sectRank: profile.sectRank,
        faction,
        factions: Object.values(sectFactions),
        rank,
        nextRank,
        canPromote: Boolean(nextRank && profile.contribution >= nextRank.contribution),
        sword,
        nextSword,
        items: { ...profile.items },
        manuals: [...profile.manuals],
        quickBar: {
          heal_pill: profile.items.heal_pill ?? 0,
          spirit_pill: profile.items.spirit_pill ?? 0,
          thunder_talisman: profile.items.thunder_talisman ?? 0,
        },
        bonuses: this.bonuses(),
      };
    },
  };
}
