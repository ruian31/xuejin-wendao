import type { StorageLike } from './treasures.ts';

const storageKey = 'xuejin-equipment';

export type EquipSlot = 'weapon' | 'armor' | 'accessory';

export interface RarityDef {
  id: number;
  name: string;
  color: string;
  mult: number;
  sellBase: number;
}

export const rarities: readonly RarityDef[] = [
  { id: 0, name: '凡品', color: '#cfd9e8', mult: 1.0, sellBase: 22 },
  { id: 1, name: '灵品', color: '#7de8c2', mult: 1.45, sellBase: 48 },
  { id: 2, name: '宝品', color: '#7ecfff', mult: 2.0, sellBase: 95 },
  { id: 3, name: '地阶', color: '#c8a6ff', mult: 2.75, sellBase: 175 },
  { id: 4, name: '天阶', color: '#ffb56b', mult: 3.7, sellBase: 310 },
  { id: 5, name: '仙品', color: '#ffe38a', mult: 5.0, sellBase: 520 },
];

export interface GearItem {
  uid: string;
  slot: EquipSlot;
  name: string;
  rarity: number;
  enhance: number;
  attackPct: number;
  hpBonus: number;
  spiritBonus: number;
  defensePct: number;
  stonePct: number;
  affix: string;
  sellPrice: number;
}

export interface GearBonuses {
  attackPct: number;
  hpBonus: number;
  spiritBonus: number;
  defensePct: number;
  stonePct: number;
}

const slotNames: Record<EquipSlot, readonly string[]> = {
  weapon: ['青霜剑', '寒渊剑', '听雪剑', '赤霄剑', '太虚剑', '雪烬问道剑'],
  armor: ['素布道衫', '听雪青袍', '澄潮法袍', '沧溟星袍', '紫霄玄甲', '太清仙衣'],
  accessory: ['松纹木佩', '寒灯玉佩', '澄潮灵戒', '招财聚灵玉', '九霄雷纹玦', '混沌道源佩'],
};

const affixes = [
  { label: '锋锐（剑伤+）', key: 'attackPct', val: 0.04 },
  { label: '厚土（气血+）', key: 'hpBonus', val: 14 },
  { label: '凝神（灵力+）', key: 'spiritBonus', val: 12 },
  { label: '护体（减伤+）', key: 'defensePct', val: 0.03 },
  { label: '招财（灵石掉率+）', key: 'stonePct', val: 0.08 },
] as const;

interface StoredEquipment {
  version: 1;
  nextId: number;
  equipped: Record<EquipSlot, string | null>;
  bag: GearItem[];
}

function starterItems(): StoredEquipment {
  const sword: GearItem = {
    uid: 'eq-1', slot: 'weapon', name: '凡品·青霜剑', rarity: 0, enhance: 0,
    attackPct: 0.05, hpBonus: 0, spiritBonus: 0, defensePct: 0, stonePct: 0,
    affix: '锋锐（入门制式）', sellPrice: 18,
  };
  const robe: GearItem = {
    uid: 'eq-2', slot: 'armor', name: '凡品·素布道衫', rarity: 0, enhance: 0,
    attackPct: 0, hpBonus: 12, spiritBonus: 4, defensePct: 0.02, stonePct: 0,
    affix: '御寒（宗门常服）', sellPrice: 18,
  };
  return {
    version: 1,
    nextId: 3,
    equipped: { weapon: sword.uid, armor: robe.uid, accessory: null },
    bag: [sword, robe],
  };
}

function readState(getStorage: () => StorageLike): StoredEquipment {
  const initial = starterItems();
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey) || 'null');
    if (raw?.version !== 1 || !Array.isArray(raw.bag)) return initial;
    const bag: GearItem[] = raw.bag.slice(0, 60).filter((item: unknown): item is GearItem =>
      Boolean(item && typeof item === 'object' && typeof (item as GearItem).uid === 'string' && typeof (item as GearItem).name === 'string'));
    if (!bag.length) return initial;
    const ids = new Set(bag.map((g) => g.uid));
    return {
      version: 1,
      nextId: Number.isSafeInteger(raw.nextId) && raw.nextId > bag.length ? raw.nextId : bag.length + 5,
      equipped: {
        weapon: typeof raw.equipped?.weapon === 'string' && ids.has(raw.equipped.weapon) ? raw.equipped.weapon : null,
        armor: typeof raw.equipped?.armor === 'string' && ids.has(raw.equipped.armor) ? raw.equipped.armor : null,
        accessory: typeof raw.equipped?.accessory === 'string' && ids.has(raw.equipped.accessory) ? raw.equipped.accessory : null,
      },
      bag,
    };
  } catch {
    return initial;
  }
}

export function createEquipmentVault(getStorage: () => StorageLike = () => globalThis.localStorage) {
  let state = readState(getStorage);

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep playable when storage is disabled.
    }
  }

  function equippedItems(): GearItem[] {
    const ids = new Set(Object.values(state.equipped).filter(Boolean));
    return state.bag.filter((g) => ids.has(g.uid));
  }

  return {
    reload() {
      state = readState(getStorage);
    },
    bonuses(): GearBonuses {
      const list = equippedItems();
      let attackPct = 0, hpBonus = 0, spiritBonus = 0, defensePct = 0, stonePct = 0;
      for (const item of list) {
        const enhScale = 1 + item.enhance * 0.14;
        attackPct += item.attackPct * enhScale;
        hpBonus += Math.round(item.hpBonus * enhScale);
        spiritBonus += Math.round(item.spiritBonus * enhScale);
        defensePct += item.defensePct * enhScale;
        stonePct += item.stonePct * enhScale;
      }
      return {
        attackPct: Number(attackPct.toFixed(3)),
        hpBonus,
        spiritBonus,
        defensePct: Math.min(0.45, Number(defensePct.toFixed(3))),
        stonePct: Number(stonePct.toFixed(3)),
      };
    },
    rollLoot(realmRank: number, { boss = false, slot: forcedSlot, seed }: { boss?: boolean; slot?: EquipSlot; seed?: number } = {}): GearItem {
      const rand = () => {
        if (seed !== undefined) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return seed / 4294967296;
        }
        return Math.random();
      };
      const slots: EquipSlot[] = ['weapon', 'armor', 'accessory'];
      const slot = forcedSlot ?? slots[Math.floor(rand() * slots.length)];
      // Rarity scales with realmRank (0..8) and boss status
      const maxRarity = Math.min(5, Math.max(1, Math.floor((realmRank + (boss ? 2 : 0)) / 1.5)));
      const minRarity = Math.min(maxRarity, Math.max(0, Math.floor((realmRank - 1) / 2)));
      const rarityIdx = Math.min(5, minRarity + Math.floor(rand() * (maxRarity - minRarity + 1)));
      const rDef = rarities[rarityIdx];
      const baseName = slotNames[slot][rarityIdx];
      const affixPick = affixes[Math.floor(rand() * affixes.length)];

      const item: GearItem = {
        uid: `eq-${state.nextId++}`,
        slot,
        name: `${rDef.name}·${baseName}`,
        rarity: rarityIdx,
        enhance: 0,
        attackPct: slot === 'weapon' ? Number((0.06 * rDef.mult).toFixed(3)) : 0,
        hpBonus: slot === 'armor' ? Math.round(18 * rDef.mult) : slot === 'accessory' ? Math.round(8 * rDef.mult) : 0,
        spiritBonus: slot === 'accessory' ? Math.round(14 * rDef.mult) : slot === 'armor' ? Math.round(6 * rDef.mult) : 0,
        defensePct: slot === 'armor' ? Number((0.025 * rDef.mult).toFixed(3)) : 0,
        stonePct: slot === 'accessory' ? Number((0.06 * rDef.mult).toFixed(3)) : 0,
        affix: affixPick.label,
        sellPrice: Math.round(rDef.sellBase * (boss ? 1.2 : 1)),
      };
      if (affixPick.key === 'attackPct') item.attackPct = Number((item.attackPct + affixPick.val * rDef.mult).toFixed(3));
      if (affixPick.key === 'hpBonus') item.hpBonus += Math.round(affixPick.val * rDef.mult);
      if (affixPick.key === 'spiritBonus') item.spiritBonus += Math.round(affixPick.val * rDef.mult);
      if (affixPick.key === 'defensePct') item.defensePct = Number((item.defensePct + affixPick.val * rDef.mult).toFixed(3));
      if (affixPick.key === 'stonePct') item.stonePct = Number((item.stonePct + affixPick.val * rDef.mult).toFixed(3));

      // Keep bag bounded at 36 items (auto-trim oldest unequipped lowest rarity if full)
      if (state.bag.length >= 36) {
        const equippedSet = new Set(Object.values(state.equipped));
        const dropIdx = state.bag.findIndex((g) => !equippedSet.has(g.uid));
        if (dropIdx >= 0) state.bag.splice(dropIdx, 1);
      }
      state.bag.unshift(item);
      // Auto-equip if slot is empty
      if (!state.equipped[slot]) state.equipped[slot] = item.uid;
      save();
      return item;
    },
    equip(uid: string): { ok: boolean; error?: string; item?: GearItem } {
      const item = state.bag.find((g) => g.uid === uid);
      if (!item) return { ok: false, error: '未找到该装备。' };
      state.equipped[item.slot] = item.uid;
      save();
      return { ok: true, item };
    },
    enhance(uid: string, ctx: { stones: number; spendStones: (n: number) => boolean }): { ok: boolean; error?: string; item?: GearItem; cost?: number } {
      const item = state.bag.find((g) => g.uid === uid);
      if (!item) return { ok: false, error: '未找到该装备。' };
      if (item.enhance >= 5) return { ok: false, error: '该装备已淬炼至 +5 圆满。' };
      const cost = 40 + (item.rarity + 1) * 35 + item.enhance * 45;
      if (ctx.stones < cost || !ctx.spendStones(cost)) return { ok: false, error: `淬炼灵石不足（需 ${cost} 灵石）。` };
      item.enhance += 1;
      item.sellPrice += Math.round(cost * 0.4);
      save();
      return { ok: true, item, cost };
    },
    sell(uid: string, sellPriceScale = 1): { ok: boolean; error?: string; item?: GearItem; earned?: number } {
      const idx = state.bag.findIndex((g) => g.uid === uid);
      if (idx < 0) return { ok: false, error: '未找到该装备。' };
      const item = state.bag[idx];
      if (state.equipped[item.slot] === item.uid) return { ok: false, error: '请先卸下或替换该部位装备再出售。' };
      const earned = Math.max(1, Math.round(item.sellPrice * sellPriceScale));
      state.bag.splice(idx, 1);
      save();
      return { ok: true, item, earned };
    },
    view() {
      const eq = state.equipped;
      return {
        equipped: {
          weapon: state.bag.find((g) => g.uid === eq.weapon) ?? null,
          armor: state.bag.find((g) => g.uid === eq.armor) ?? null,
          accessory: state.bag.find((g) => g.uid === eq.accessory) ?? null,
        },
        bag: state.bag.map((g) => ({
          ...g,
          rarityName: rarities[g.rarity]?.name ?? '凡品',
          rarityColor: rarities[g.rarity]?.color ?? '#cfd9e8',
          isEquipped: eq[g.slot] === g.uid,
          enhanceCost: g.enhance >= 5 ? 0 : 40 + (g.rarity + 1) * 35 + g.enhance * 45,
        })),
        bonuses: this.bonuses(),
      };
    },
  };
}
