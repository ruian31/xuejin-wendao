const storageKey = 'xuejin-sect';
const maxNumber = 999999;

export const sectRanks = [
  { id: 0, name: '外门弟子', contribution: 0, stipend: 40, pavilionFloor: 1, title: '初入照雪剑宗外门，可自由出入藏宝阁一层与任务殿。' },
  { id: 1, name: '内门弟子', contribution: 60, stipend: 85, pavilionFloor: 2, title: '于演武台胜过内门师兄，开启藏宝阁二层丹方与高阶剑诀。' },
  { id: 2, name: '真传弟子', contribution: 160, stipend: 150, pavilionFloor: 3, title: '剑心通明，开启藏宝阁三层绝品秘录与古宝铸炼。' },
  { id: 3, name: '剑宗首席', contribution: 320, stipend: 240, pavilionFloor: 3, title: '照雪剑宗当代首席，剑压群峰，俸禄丰厚。' },
];

export const swordTiers = [
  { tier: 0, name: '凡铁 · 青霜剑', damageBonus: 0, stones: 0, iron: 0, minRank: 0, summary: '入门制式长剑，剑锋尚可引动霜火雷三气。' },
  { tier: 1, name: '灵器 · 寒渊剑', damageBonus: 0.12, stones: 160, iron: 2, minRank: 0, summary: '融入寒铁精髓重铸，全伤害 +12%，剑光愈加澄澈。' },
  { tier: 2, name: '法宝 · 照雪剑', damageBonus: 0.25, stones: 340, iron: 5, minRank: 1, summary: '内门真火淬炼，全伤害 +25%，剑气范围扩大。' },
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
];

const safeInt = (value, max = maxNumber) => Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0;

function readProfile(getStorage) {
  const initial = {
    version: 1,
    stones: 90,
    contribution: 0,
    sectRank: 0,
    swordTier: 0,
    items: { heal_pill: 2, spirit_pill: 1, thunder_talisman: 1 },
    manuals: [],
    lastStipendAt: 0,
    lastMeditateAt: 0,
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
      swordTier: safeInt(raw.swordTier, swordTiers.length - 1),
      items,
      manuals,
      lastStipendAt: Number.isFinite(raw.lastStipendAt) ? Math.max(0, raw.lastStipendAt) : 0,
      lastMeditateAt: Number.isFinite(raw.lastMeditateAt) ? Math.max(0, raw.lastMeditateAt) : 0,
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

  return {
    reload() {
      profile = readProfile(getStorage);
    },
    get saved() {
      return !failedToSave;
    },
    bonuses() {
      return {
        damageBonus: swordInfo().damageBonus,
        rangeScale: hasManual('green_lotus') ? 1.15 : 1,
        speedScale: hasManual('green_lotus') ? 1.07 : 1,
        skillCooldownScale: hasManual('cloud_thunder') ? 0.84 : 1,
        spiritRegenScale: hasManual('cloud_thunder') ? 1.2 : 1,
        myriadSwords: hasManual('myriad_swords'),
      };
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
      const earned = Math.max(1, Math.round(item.sellPrice * qty * bonus));
      profile.items[id] -= qty;
      if (profile.items[id] <= 0) delete profile.items[id];
      profile.stones = Math.min(maxNumber, profile.stones + earned);
      save();
      return { ok: true, item, qty, earned };
    },
    buyManual(id) {
      const manual = manualsCatalog[id];
      if (!manual) return { ok: false, error: '未知功法玉简。' };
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
      profile.items[recipe.output] = Math.min(999, (profile.items[recipe.output] ?? 0) + recipe.quantity);
      save();
      return { ok: true, recipe, outputItem: itemCatalog[recipe.output] };
    },
    forgeNextSword() {
      const next = swordTiers[profile.swordTier + 1];
      if (!next) return { ok: false, error: '本命飞剑已臻古宝圆满。' };
      if (profile.sectRank < next.minRank) {
        return { ok: false, error: `需先晋升至「${sectRanks[next.minRank].name}」方可铸炼。` };
      }
      if (profile.stones < next.stones) return { ok: false, error: `灵石不足（需 ${next.stones} 灵石）。` };
      if ((profile.items.cold_iron ?? 0) < next.iron) return { ok: false, error: `寒铁精髓不足（需 ${next.iron}）。` };
      profile.stones -= next.stones;
      profile.items.cold_iron -= next.iron;
      if (profile.items.cold_iron <= 0) delete profile.items.cold_iron;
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
      const nextSword = swordTiers[profile.swordTier + 1] ?? null;
      return {
        stones: profile.stones,
        contribution: profile.contribution,
        sectRank: profile.sectRank,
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
