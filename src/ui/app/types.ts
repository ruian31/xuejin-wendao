import type { CultivationView } from '../../systems/cultivation-v2.ts';
import type { GearBonuses, GearItem } from '../../systems/equipment.ts';
import type { AlchemyRecipe, DaoEncounter, FortuneDef, MarketQuote, TraderOffer } from '../../systems/life-skills.ts';

export type SectPathKind = 'sect' | 'rogue' | 'custom';
export type LifeSkillSubTab = 'fortune' | 'alchemy' | 'fishing' | 'market';

export interface LifeSkillsPanelView {
  fortune: FortuneDef | null;
  fortuneDrawnToday: boolean;
  daoClarity: number;
  daoResolve: number;
  daoTitle: string;
  encounterReady: boolean;
  encounterCooldownSec: number;
  encounter: DaoEncounter;
  alchemyLevel: number;
  alchemyCount: number;
  recipes: readonly AlchemyRecipe[];
  fishingCount: number;
  anglerTitle: string;
  marketQuotes: MarketQuote[];
  traderOffers: TraderOffer[];
}

export interface GearBagItemView extends GearItem {
  rarityName: string;
  rarityColor: string;
  isEquipped: boolean;
  enhanceCost: number;
}

export interface EquipmentPanelView {
  equipped: {
    weapon: GearItem | null;
    armor: GearItem | null;
    accessory: GearItem | null;
  };
  bag: GearBagItemView[];
  bonuses: GearBonuses;
}

export interface SectOrderAction {
  type: string;
  payload?: string | Record<string, unknown>;
}

export interface SectOverlayProps {
  open: boolean;
  tab: 'cultivation' | 'identity' | 'treasures' | 'own-sect' | 'life';
  lifeSubTab: LifeSkillSubTab;
  notice: string;
  realmName: string;
  realmRank: number;
  stones: number;
  contribution: number;
  factionId: string;
  factionName: string;
  factionStyle: string;
  factionSummary: string;
  rankName: string;
  items: Record<string, number>;
  cultivationView: CultivationView | null;
  inVeinZone: boolean;
  equipmentView: EquipmentPanelView | null;
  treasuresView: TreasuresPanelView | null;
  ownSectView: OwnSectPanelView | null;
  lifeSkillsView: LifeSkillsPanelView | null;
  onAction: (action: string) => void;
  onClose: () => void;
}

export interface TreasureItemView {
  id: string;
  name: string;
  source: string;
  activeLabel: string;
  passiveLabel: string;
  owned: boolean;
  equipped: boolean;
  canUnlock: boolean;
  unlockCostLabel: string;
  lockedReason: string;
}

export interface ElixirItemView {
  id: string;
  name: string;
  category: string;
  summary: string;
  count: number;
  price: number;
  canBuy: boolean;
  canUse: boolean;
  buyLabel: string;
  useLabel: string;
}

export interface TreasuresPanelView {
  equippedId: string;
  treasures: TreasureItemView[];
  elixirs: ElixirItemView[];
  activeBuffs: string[];
}

export interface OwnSectBuildingView {
  id: string;
  name: string;
  level: number;
  maxLevel: number;
  summary: string;
  upgradeCostLabel: string;
  canUpgrade: boolean;
}

export interface OwnSectDiscipleView {
  id: string;
  name: string;
  role: string;
  trait: string;
  missionId: string | null;
  missionName: string | null;
  remainingMs: number;
  ready: boolean;
}

export interface OwnSectMissionView {
  id: string;
  name: string;
  minutes: number;
  costStones: number;
  rewardSummary: string;
}

export interface OwnSectPanelView {
  founded: boolean;
  canFound: boolean;
  foundCostStones: number;
  foundMinRealmRank: number;
  foundReason: string;
  name: string;
  motto: string;
  doctrineId: string;
  doctrineName: string;
  doctrineSummary: string;
  bannerColor: string;
  prestige: number;
  pendingStones: number;
  pendingMerit: number;
  pendingMaterials: Record<string, number>;
  buildings: OwnSectBuildingView[];
  disciples: OwnSectDiscipleView[];
  maxDisciples: number;
  recruitCost: number;
  missions: OwnSectMissionView[];
  doctrines: Array<{ id: string; name: string; summary: string }>;
  banners: Array<{ id: string; name: string; hex: string }>;
}
