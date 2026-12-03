import type { OwnSectPanelView } from '../ui/app/types.ts';
import type { StorageLike } from './treasures.ts';

const storageKey = 'xuejin-own-sect';
const hourMs = 60 * 60 * 1000;
const minuteMs = 60 * 1000;
const maxOfflineHours = 8;

export const FOUND_COST_STONES = 360;
export const FOUND_MIN_REALM_RANK = 0; // 炼气期攒够灵石即可立宗，筑基更佳

export const ownSectDoctrines = [
  { id: 'sword', name: '青莲剑脉', summary: '剑击伤害 +10%，攻击范围 +8%。' },
  { id: 'alchemy', name: '太清丹脉', summary: '炼丹额外多成 1 枚，气血上限 +18。' },
  { id: 'thunder', name: '九霄雷脉', summary: '灵诀冷却 -10%，惊雷伤害 +14%。' },
  { id: 'array', name: '镇岳阵脉', summary: '所受伤害减免 8%，聚灵税收 +20%。' },
] as const;

export const ownSectBanners = [
  { id: 'azure', name: '霜雪青', hex: '#7ee0ff', tint: 0x7ee0ff },
  { id: 'crimson', name: '丹霞赤', hex: '#ff966b', tint: 0xff966b },
  { id: 'violet', name: '紫霄雷', hex: '#c5a6ff', tint: 0xc5a6ff },
  { id: 'gold', name: '鎏金玄', hex: '#f3cb78', tint: 0xf3cb78 },
] as const;

const buildingMeta = [
  {
    id: 'vein', name: '聚灵主脉', maxLevel: 4,
    costs: [0, 180, 320, 520],
    summary: (lv: number) => `离线/在线每小时产 ${veinStoneRate(lv)} 灵石与 ${4 + lv * 3} 道行（上限 8 小时）`,
  },
  {
    id: 'garden', name: '灵药矿坊', maxLevel: 3,
    costs: [0, 200, 360],
    summary: (lv: number) => lv === 1 ? '每 20 分钟自动产寒霜灵草' : lv === 2 ? '自动产寒霜灵草与赤炎花' : '自动产三色灵草与寒铁精髓',
  },
  {
    id: 'treasury', name: '炼器宝库', maxLevel: 3,
    costs: [0, 220, 400],
    summary: (lv: number) => `强化护山镇宗印与宗门威望加成（当前 Lv.${lv}）`,
  },
  {
    id: 'hall', name: '传功堂', maxLevel: 3,
    costs: [0, 190, 340],
    summary: (lv: number) => `门下弟子上限 ${lv * 2} 名，委派历练赚灵石与灵材`,
  },
] as const;

export const ownSectMissions = [
  {
    id: 'patrol', name: '寒霜妖林巡猎', minutes: 3, costStones: 20,
    baseStones: 68, materials: { monster_core: 2, frost_herb: 2 }, prestige: 18,
    rewardSummary: '约 68 灵石 · 妖兽内丹 ×2 · 寒霜灵草 ×2',
  },
  {
    id: 'trade', name: '云津坊市行商', minutes: 5, costStones: 35,
    baseStones: 125, materials: { ember_bloom: 1 }, prestige: 26,
    rewardSummary: '约 125 灵石 · 赤炎花 ×1 · 宗门威望 +26',
  },
  {
    id: 'expedition', name: '雾海古迹探宝', minutes: 8, costStones: 55,
    baseStones: 185, materials: { cold_iron: 2, thunder_vine: 1 }, prestige: 42,
    rewardSummary: '约 185 灵石 · 寒铁精髓 ×2 · 紫雷藤 ×1',
  },
] as const;

const disciplePool = [
  { name: '顾清河', role: '剑修弟子', trait: '巡猎灵石 +25%', bonusKind: 'patrol' },
  { name: '林晚照', role: '炼丹药童', trait: '带回灵草 +1', bonusKind: 'herb' },
  { name: '陆尘舟', role: '行商执事', trait: '坊市行商灵石 +30%', bonusKind: 'trade' },
  { name: '沈听霜', role: '寻矿弟子', trait: '探宝额外携寒铁 +1', bonusKind: 'expedition' },
  { name: '周玄霆', role: '符雷弟子', trait: '全委派威望 +35%', bonusKind: 'prestige' },
  { name: '苏霁月', role: '守山弟子', trait: '全委派灵石 +20%', bonusKind: 'all' },
] as const;

function veinStoneRate(level: number): number {
  return [45, 85, 130, 180][Math.max(0, Math.min(3, level - 1))];
}

interface DiscipleRecord {
  id: string;
  name: string;
  role: string;
  trait: string;
  bonusKind: string;
  missionId: string | null;
  startedAt: number;
  finishAt: number;
}

interface OwnSectState {
  version: 1;
  founded: boolean;
  name: string;
  motto: string;
  doctrineId: string;
  bannerId: string;
  prestige: number;
  buildings: Record<string, number>;
  lastCollectAt: number;
  disciples: DiscipleRecord[];
}

function defaultState(nowMs: number): OwnSectState {
  return {
    version: 1,
    founded: false,
    name: '凌霄剑阁',
    motto: '以剑问道，庇护一方灵脉',
    doctrineId: 'sword',
    bannerId: 'azure',
    prestige: 0,
    buildings: { vein: 1, garden: 1, treasury: 1, hall: 1 },
    lastCollectAt: nowMs,
    disciples: [],
  };
}

function readState(getStorage: () => StorageLike, nowMs: number): OwnSectState {
  const initial = defaultState(nowMs);
  try {
    const raw = JSON.parse(getStorage().getItem(storageKey) || 'null');
    if (raw?.version !== 1) return initial;
    const buildings: Record<string, number> = { ...initial.buildings };
    for (const meta of buildingMeta) {
      const lv = Number.isSafeInteger(raw.buildings?.[meta.id])
        ? Math.max(1, Math.min(meta.maxLevel, raw.buildings[meta.id]))
        : 1;
      buildings[meta.id] = lv;
    }
    const disciples: DiscipleRecord[] = Array.isArray(raw.disciples)
      ? raw.disciples.slice(0, 6).filter((d: unknown): d is DiscipleRecord =>
        Boolean(d && typeof d === 'object' && typeof (d as DiscipleRecord).id === 'string' && typeof (d as DiscipleRecord).name === 'string'))
      : [];
    return {
      version: 1,
      founded: raw.founded === true,
      name: typeof raw.name === 'string' && raw.name.trim().length >= 2 ? raw.name.trim().slice(0, 8) : initial.name,
      motto: typeof raw.motto === 'string' && raw.motto.trim() ? raw.motto.trim().slice(0, 24) : initial.motto,
      doctrineId: ownSectDoctrines.some((d) => d.id === raw.doctrineId) ? raw.doctrineId : 'sword',
      bannerId: ownSectBanners.some((b) => b.id === raw.bannerId) ? raw.bannerId : 'azure',
      prestige: Number.isSafeInteger(raw.prestige) ? Math.max(0, raw.prestige) : 0,
      buildings,
      lastCollectAt: Number.isFinite(raw.lastCollectAt) && raw.lastCollectAt > 0 ? raw.lastCollectAt : nowMs,
      disciples,
    };
  } catch {
    return initial;
  }
}

export interface OwnSectAccrual {
  stones: number;
  merit: number;
  materials: Record<string, number>;
}

export function createOwnSect(getStorage: () => StorageLike = () => globalThis.localStorage, now: () => number = () => Date.now()) {
  let state = readState(getStorage, now());

  function save() {
    try {
      getStorage().setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep session playable if storage fails.
    }
  }

  function computePending(atMs: number): OwnSectAccrual {
    if (!state.founded) return { stones: 0, merit: 0, materials: {} };
    const elapsedMs = Math.max(0, Math.min(maxOfflineHours * hourMs, atMs - state.lastCollectAt));
    const hours = elapsedMs / hourMs;
    const doctrineScale = state.doctrineId === 'array' ? 1.2 : 1;
    const stones = Math.floor(veinStoneRate(state.buildings.vein) * hours * doctrineScale);
    const merit = Math.floor((4 + state.buildings.vein * 3) * hours);
    const cycles = Math.floor(elapsedMs / (20 * minuteMs));
    const materials: Record<string, number> = {};
    if (cycles > 0) {
      materials.frost_herb = cycles;
      if (state.buildings.garden >= 2) materials.ember_bloom = Math.max(1, Math.floor(cycles * 0.6));
      if (state.buildings.garden >= 3) {
        materials.thunder_vine = Math.max(1, Math.floor(cycles * 0.4));
        materials.cold_iron = Math.max(1, Math.floor(cycles * 0.35));
      }
    }
    return { stones, merit, materials };
  }

  function totalBuildingLevel(): number {
    if (!state.founded) return 0;
    return Object.values(state.buildings).reduce((sum, lv) => sum + lv, 0);
  }

  function recruitCost(): number {
    return 100 + state.disciples.length * 45;
  }

  return {
    reload() {
      state = readState(getStorage, now());
    },
    isFounded(): boolean {
      return state.founded;
    },
    name(): string {
      return state.name;
    },
    bannerTint(): number {
      return (ownSectBanners.find((b) => b.id === state.bannerId) ?? ownSectBanners[0]).tint;
    },
    totalLevel(): number {
      return totalBuildingLevel();
    },
    doctrineBonuses() {
      if (!state.founded) {
        return { swordScale: 1, rangeScale: 1, alchemyExtra: 0, maxHpBonus: 0, skillCooldownScale: 1, thunderBonus: 0, damageTakenScale: 1 };
      }
      return {
        swordScale: state.doctrineId === 'sword' ? 1.1 : 1,
        rangeScale: state.doctrineId === 'sword' ? 1.08 : 1,
        alchemyExtra: state.doctrineId === 'alchemy' ? 1 : 0,
        maxHpBonus: state.doctrineId === 'alchemy' ? 18 : 0,
        skillCooldownScale: state.doctrineId === 'thunder' ? 0.9 : 1,
        thunderBonus: state.doctrineId === 'thunder' ? 0.14 : 0,
        damageTakenScale: state.doctrineId === 'array' ? 0.92 : 1,
      };
    },
    found(
      options: { name: string; doctrineId?: string; bannerId?: string },
      ctx: { stones: number; realmRank: number; spendStones: (n: number) => boolean },
    ) {
      if (state.founded) return { ok: false, error: `你已建立「${state.name}」。` };
      if (ctx.realmRank < FOUND_MIN_REALM_RANK) return { ok: false, error: '境界尚浅，无法立宗。' };
      const cleanName = (options.name || '').trim().slice(0, 8);
      if (cleanName.length < 2) return { ok: false, error: '宗门名号需在 2~8 个字之间。' };
      if (ctx.stones < FOUND_COST_STONES || !ctx.spendStones(FOUND_COST_STONES)) {
        return { ok: false, error: `开宗立派需 ${FOUND_COST_STONES} 灵石。` };
      }
      const atMs = now();
      state.founded = true;
      state.name = cleanName;
      state.doctrineId = ownSectDoctrines.some((d) => d.id === options.doctrineId) ? options.doctrineId! : 'sword';
      state.bannerId = ownSectBanners.some((b) => b.id === options.bannerId) ? options.bannerId! : 'azure';
      state.prestige = 30;
      state.lastCollectAt = atMs;
      const first = disciplePool[0];
      state.disciples = [{
        id: 'd-0',
        name: first.name,
        role: first.role,
        trait: first.trait,
        bonusKind: first.bonusKind,
        missionId: null,
        startedAt: 0,
        finishAt: 0,
      }];
      save();
      return { ok: true, name: state.name };
    },
    collectProduction(atMs = now()): { ok: boolean; accrual: OwnSectAccrual; error?: string } {
      if (!state.founded) return { ok: false, accrual: { stones: 0, merit: 0, materials: {} }, error: '尚未开宗立派。' };
      const accrual = computePending(atMs);
      const hasAny = accrual.stones > 0 || accrual.merit > 0 || Object.keys(accrual.materials).length > 0;
      if (!hasAny) return { ok: false, accrual, error: '灵脉正在积蓄，稍后再来收取。' };
      state.lastCollectAt = atMs;
      state.prestige += Math.max(4, Math.floor(accrual.stones / 15));
      save();
      return { ok: true, accrual };
    },
    upgradeBuilding(id: string, ctx: { stones: number; spendStones: (n: number) => boolean }) {
      if (!state.founded) return { ok: false, error: '尚未开宗立派。' };
      const meta = buildingMeta.find((b) => b.id === id);
      if (!meta) return { ok: false, error: '未知建筑。' };
      const cur = state.buildings[id] ?? 1;
      if (cur >= meta.maxLevel) return { ok: false, error: `${meta.name}已升至满级。` };
      const cost = meta.costs[cur];
      if (ctx.stones < cost || !ctx.spendStones(cost)) return { ok: false, error: `灵石不足（需 ${cost} 灵石）。` };
      state.buildings[id] = cur + 1;
      state.prestige += 25 * cur;
      save();
      return { ok: true, building: meta.name, level: cur + 1, cost };
    },
    recruitDisciple(ctx: { stones: number; spendStones: (n: number) => boolean }) {
      if (!state.founded) return { ok: false, error: '尚未开宗立派。' };
      const maxCap = state.buildings.hall * 2;
      if (state.disciples.length >= maxCap) {
        return { ok: false, error: `门下弟子已满（${state.disciples.length}/${maxCap}），请先升级传功堂。` };
      }
      const cost = recruitCost();
      if (ctx.stones < cost || !ctx.spendStones(cost)) return { ok: false, error: `招徒安家费不足（需 ${cost} 灵石）。` };
      const tpl = disciplePool[state.disciples.length % disciplePool.length];
      const disciple: DiscipleRecord = {
        id: `d-${state.disciples.length}`,
        name: tpl.name,
        role: tpl.role,
        trait: tpl.trait,
        bonusKind: tpl.bonusKind,
        missionId: null,
        startedAt: 0,
        finishAt: 0,
      };
      state.disciples.push(disciple);
      state.prestige += 15;
      save();
      return { ok: true, disciple, cost };
    },
    dispatchMission(discipleId: string, missionId: string, ctx: { stones: number; spendStones: (n: number) => boolean }, atMs = now()) {
      if (!state.founded) return { ok: false, error: '尚未开宗立派。' };
      const disciple = state.disciples.find((d) => d.id === discipleId);
      if (!disciple) return { ok: false, error: '未找到该弟子。' };
      if (disciple.missionId) return { ok: false, error: `${disciple.name}正在外出历练中。` };
      const mission = ownSectMissions.find((m) => m.id === missionId);
      if (!mission) return { ok: false, error: '未知委派任务。' };
      if (ctx.stones < mission.costStones || !ctx.spendStones(mission.costStones)) {
        return { ok: false, error: `盘缠灵石不足（需 ${mission.costStones} 灵石）。` };
      }
      disciple.missionId = mission.id;
      disciple.startedAt = atMs;
      disciple.finishAt = atMs + mission.minutes * minuteMs;
      save();
      return { ok: true, disciple, mission };
    },
    collectMission(discipleId: string, atMs = now()) {
      const disciple = state.disciples.find((d) => d.id === discipleId);
      if (!disciple || !disciple.missionId) return { ok: false, error: '该弟子当前无已完成委派。' };
      if (atMs < disciple.finishAt) return { ok: false, error: '弟子尚在归途，请稍候。' };
      const mission = ownSectMissions.find((m) => m.id === disciple.missionId) ?? ownSectMissions[0];
      let stones: number = mission.baseStones;
      if (disciple.bonusKind === 'patrol' && mission.id === 'patrol') stones = Math.round(stones * 1.25);
      if (disciple.bonusKind === 'trade' && mission.id === 'trade') stones = Math.round(stones * 1.3);
      if (disciple.bonusKind === 'all') stones = Math.round(stones * 1.2);
      const materials: Record<string, number> = { ...mission.materials };
      if (disciple.bonusKind === 'herb') materials.frost_herb = (materials.frost_herb ?? 0) + 1;
      if (disciple.bonusKind === 'expedition' && mission.id === 'expedition') materials.cold_iron = (materials.cold_iron ?? 0) + 1;
      const prestige = disciple.bonusKind === 'prestige' ? Math.round(mission.prestige * 1.35) : mission.prestige;

      disciple.missionId = null;
      disciple.startedAt = 0;
      disciple.finishAt = 0;
      state.prestige += prestige;
      save();
      return { ok: true, discipleName: disciple.name, missionName: mission.name, stones, materials, prestige };
    },
    hasReadyAction(atMs = now()): boolean {
      if (!state.founded) return false;
      const pending = computePending(atMs);
      if (pending.stones >= 20 || Object.keys(pending.materials).length > 0) return true;
      return state.disciples.some((d) => Boolean(d.missionId && atMs >= d.finishAt));
    },
    view(ctx: { stones: number; realmRank: number }, atMs = now()): OwnSectPanelView {
      const pending = computePending(atMs);
      const doctrine = ownSectDoctrines.find((d) => d.id === state.doctrineId) ?? ownSectDoctrines[0];
      const banner = ownSectBanners.find((b) => b.id === state.bannerId) ?? ownSectBanners[0];
      const canFound = !state.founded && ctx.stones >= FOUND_COST_STONES && ctx.realmRank >= FOUND_MIN_REALM_RANK;
      const foundReason = state.founded ? '' : ctx.stones < FOUND_COST_STONES ? `还差 ${FOUND_COST_STONES - ctx.stones} 灵石` : '';
      return {
        founded: state.founded,
        canFound,
        foundCostStones: FOUND_COST_STONES,
        foundMinRealmRank: FOUND_MIN_REALM_RANK,
        foundReason,
        name: state.name,
        motto: state.motto,
        doctrineId: doctrine.id,
        doctrineName: doctrine.name,
        doctrineSummary: doctrine.summary,
        bannerColor: banner.hex,
        prestige: state.prestige,
        pendingStones: pending.stones,
        pendingMerit: pending.merit,
        pendingMaterials: pending.materials,
        buildings: buildingMeta.map((meta) => {
          const level = state.buildings[meta.id] ?? 1;
          const maxed = level >= meta.maxLevel;
          const cost = maxed ? 0 : meta.costs[level];
          return {
            id: meta.id,
            name: meta.name,
            level,
            maxLevel: meta.maxLevel,
            summary: meta.summary(level),
            upgradeCostLabel: maxed ? '已满级' : `${cost} 灵石升级`,
            canUpgrade: state.founded && !maxed && ctx.stones >= cost,
          };
        }),
        disciples: state.disciples.map((d) => {
          const mission = d.missionId ? ownSectMissions.find((m) => m.id === d.missionId) : null;
          const remainingMs = mission ? Math.max(0, d.finishAt - atMs) : 0;
          return {
            id: d.id,
            name: d.name,
            role: d.role,
            trait: d.trait,
            missionId: d.missionId,
            missionName: mission?.name ?? null,
            remainingMs,
            ready: Boolean(mission && remainingMs === 0),
          };
        }),
        maxDisciples: state.buildings.hall * 2,
        recruitCost: recruitCost(),
        missions: ownSectMissions.map((m) => ({
          id: m.id,
          name: m.name,
          minutes: m.minutes,
          costStones: m.costStones,
          rewardSummary: m.rewardSummary,
        })),
        doctrines: ownSectDoctrines.map((d) => ({ id: d.id, name: d.name, summary: d.summary })),
        banners: ownSectBanners.map((b) => ({ id: b.id, name: b.name, hex: b.hex })),
      };
    },
  };
}
