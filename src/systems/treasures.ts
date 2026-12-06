import type { TreasureItemView } from '../ui/app/types.ts';

const storageKey = 'xuejin-treasures';

export interface TreasureDefinition {
  id: string;
  name: string;
  source: string;
  activeLabel: string;
  passiveLabel: string;
  costStones: number;
  requiredFaction?: string;
  requiresOwnSect?: boolean;
  defaultOwned?: boolean;
}

export const treasureCatalog: readonly TreasureDefinition[] = [
  {
    id: 'bell',
    name: '镇魂铃',
    source: '寒灯山初得',
    activeLabel: 'Q 摇铃弹反、打断蓄势并处决破势首领',
    passiveLabel: '精准弹反额外凝神回灵',
    costStones: 0,
    defaultOwned: true,
  },
  {
    id: 'frost_mirror',
    name: '青冥照影镜',
    source: '青冥剑宗秘宝',
    activeLabel: 'Q 折射寒魄镜光，冰封周围妖物并挂霜印',
    passiveLabel: '寒霜伤害 +15%，闪避冷却 -10%',
    costStones: 220,
  },
  {
    id: 'crimson_furnace',
    name: '丹霞九龙炉',
    source: '丹霞赤焰谷秘宝',
    activeLabel: 'Q 祭出离火炉阵灼烧敌群并回复 20% 气血',
    passiveLabel: '玄火伤害 +12%，气血上限 +12',
    costStones: 240,
  },
  {
    id: 'thunder_seal',
    name: '九霄引雷印',
    source: '九霄雷音阁秘宝',
    activeLabel: 'Q 引落五道连环紫雷轰击周围敌群',
    passiveLabel: '惊雷伤害 +15%，灵诀冷却 -12%',
    costStones: 260,
  },
  {
    id: 'soul_banner',
    name: '玄冥摄魂幡',
    source: '散修黑市专属',
    activeLabel: 'Q 震荡冥幡横扫敌群并凝 6 秒护体灵盾',
    passiveLabel: '每斩杀 1 妖叠加 4% 全伤（最高 5 层 +20%）',
    costStones: 210,
  },
  {
    id: 'sect_seal',
    name: '护山镇宗印',
    source: '开宗立派镇山至宝',
    activeLabel: 'Q 唤动门下剑阵齐射，伤害随自建宗门建筑等级大增',
    passiveLabel: '每级自建宗门建筑提供 +2.5% 全伤与 +6 气血上限',
    costStones: 0,
    requiresOwnSect: true,
  },
];

const catalogMap = new Map(treasureCatalog.map((item) => [item.id, item]));

export interface TreasureBonuses {
  frostDamageScale: number;
  fireDamageScale: number;
  thunderDamageScale: number;
  allDamageScale: number;
  dashCooldownScale: number;
  skillCooldownScale: number;
  maxHealthBonus: number;
}

interface StoredTreasures {
  version: 1;
  owned: string[];
  equipped: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function readStorage(getStorage: () => StorageLike): StoredTreasures {
  const initial: StoredTreasures = { version: 1, owned: ['bell'], equipped: 'bell' };
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey) || 'null');
    if (raw?.version !== 1) return initial;
    const owned = Array.isArray(raw.owned)
      ? [...new Set<string>(['bell', ...raw.owned.filter((id: unknown) => typeof id === 'string' && catalogMap.has(id))])]
      : ['bell'];
    const equipped = typeof raw.equipped === 'string' && owned.includes(raw.equipped) ? raw.equipped : 'bell';
    return { version: 1, owned, equipped };
  } catch {
    return initial;
  }
}

export interface TreasureContext {
  stones: number;
  factionId: string;
  ownSectFounded: boolean;
  spendStones: (amount: number) => boolean;
}

export function createTreasureVault(getStorage: () => StorageLike = () => globalThis.localStorage) {
  let state = readStorage(getStorage);

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep playable when storage is restricted.
    }
  }

  return {
    reload() {
      state = readStorage(getStorage);
    },
    equipped(): TreasureDefinition {
      return catalogMap.get(state.equipped) ?? treasureCatalog[0];
    },
    owns(id: string): boolean {
      return state.owned.includes(id);
    },
    grantFree(id: string): boolean {
      if (!catalogMap.has(id) || state.owned.includes(id)) return false;
      state.owned.push(id);
      save();
      return true;
    },
    unlock(id: string, ctx: TreasureContext): { ok: boolean; error?: string; treasure?: TreasureDefinition; cost?: number } {
      const def = catalogMap.get(id);
      if (!def) return { ok: false, error: '未知法宝。' };
      if (state.owned.includes(id)) return { ok: false, error: `已拥有「${def.name}」。` };
      if (def.requiresOwnSect && !ctx.ownSectFounded) {
        return { ok: false, error: '需先开宗立派，方可凝炼护山镇宗印。' };
      }
      // Faction / Rogue discounts for matching treasures
      let discount = 1;
      if (id === 'frost_mirror' && ctx.factionId === 'snow_sword') discount = 0.8;
      if (id === 'crimson_furnace' && ctx.factionId === 'crimson_alchemy') discount = 0.8;
      if (id === 'thunder_seal' && ctx.factionId === 'nine_thunder') discount = 0.8;
      if (id === 'soul_banner' && ctx.factionId === 'rogue') discount = 0.78;
      const cost = Math.round(def.costStones * discount);
      if (cost > 0 && (ctx.stones < cost || !ctx.spendStones(cost))) {
        return { ok: false, error: `灵石不足（需 ${cost} 灵石）。` };
      }
      state.owned.push(id);
      state.equipped = id;
      save();
      return { ok: true, treasure: def, cost };
    },
    equip(id: string): { ok: boolean; error?: string; treasure?: TreasureDefinition } {
      const def = catalogMap.get(id);
      if (!def) return { ok: false, error: '未知法宝。' };
      if (!state.owned.includes(id)) return { ok: false, error: `尚未获得「${def.name}」。` };
      state.equipped = id;
      save();
      return { ok: true, treasure: def };
    },
    bonuses(ownSectTotalLevel = 0, soulStacks = 0): TreasureBonuses {
      const eq = state.equipped;
      const clampedLevel = Math.max(0, Math.min(10, ownSectTotalLevel));
      const clampedStacks = Math.max(0, Math.min(5, soulStacks));
      return {
        frostDamageScale: eq === 'frost_mirror' ? 1.15 : 1,
        fireDamageScale: eq === 'crimson_furnace' ? 1.12 : 1,
        thunderDamageScale: eq === 'thunder_seal' ? 1.15 : 1,
        allDamageScale:
          (eq === 'soul_banner' ? 1 + clampedStacks * 0.04 : 1)
          * (eq === 'sect_seal' ? 1 + clampedLevel * 0.025 : 1),
        dashCooldownScale: eq === 'frost_mirror' ? 0.9 : 1,
        skillCooldownScale: eq === 'thunder_seal' ? 0.88 : 1,
        maxHealthBonus:
          (eq === 'crimson_furnace' ? 12 : 0)
          + (eq === 'sect_seal' ? clampedLevel * 6 : 0),
      };
    },
    view(ctx: Pick<TreasureContext, 'stones' | 'factionId' | 'ownSectFounded'>): TreasureItemView[] {
      return treasureCatalog.map((def) => {
        const owned = state.owned.includes(def.id);
        let discount = 1;
        if (def.id === 'frost_mirror' && ctx.factionId === 'snow_sword') discount = 0.8;
        if (def.id === 'crimson_furnace' && ctx.factionId === 'crimson_alchemy') discount = 0.8;
        if (def.id === 'thunder_seal' && ctx.factionId === 'nine_thunder') discount = 0.8;
        if (def.id === 'soul_banner' && ctx.factionId === 'rogue') discount = 0.78;
        const cost = Math.round(def.costStones * discount);
        const lockedReason = def.requiresOwnSect && !ctx.ownSectFounded
          ? '需先开宗立派'
          : !owned && ctx.stones < cost
            ? `需 ${cost} 灵石`
            : '';
        return {
          id: def.id,
          name: def.name,
          source: def.source,
          activeLabel: def.activeLabel,
          passiveLabel: def.passiveLabel,
          owned,
          equipped: state.equipped === def.id,
          canUnlock: !owned && !lockedReason,
          unlockCostLabel: cost > 0 ? `${cost} 灵石${discount < 1 ? '（流派特惠）' : ''}` : '立宗即赠',
          lockedReason,
        };
      });
    },
  };
}
