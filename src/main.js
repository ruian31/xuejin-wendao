import * as THREE from 'three';
import { createWorld } from './world/world.js';
import { createExpeditionWorld, expeditionOriginZ } from './world/expedition-world.js';
import { createStoneDrops } from './world/stone-drops.js';
import { createWildEncounterVisuals } from './world/wild-encounter-visuals.js';
import { createHero, createMonster, createRelayKeeper, createTideKeeper } from './combat/actors.js';
import { createEffects } from './combat/effects.js';
import { bellTiming, combatRules, isPerfectEvade, isPreciseBell, isTraining } from './combat/combat-rules.js';
import { createElementTechniques } from './combat/element-techniques.js';
import { createRealmVisuals } from './combat/realm-visuals.js';
import { createFlightVisual } from './combat/flight-visuals.js';
import { createAudio } from './audio/sound.js';
import { createMusic } from './audio/music.js';
import { createHud } from './ui/hud.js';
import { captureSectMap } from './ui/sect-map.js';
import { createCampaign } from './story/campaign.js';
import { constrainTideChannel, createTideStory, secondEndingLine, thirdEndingLine, tideChannelFar, tideChannelNear, tideGustAt, tideLandmarks, zoneAtCoast } from './story/tide-story.js';
import { station, trailNote, northArena, echoSites, finalLamps, clues, northernObjective } from './story/story.js';
import { constrainMistSeaGap, createMistSeaState, isOverMistSeaGap } from './story/mist-sea-story.js';
import { encodeJadeSlip, importJadeSlip } from './story/jade-slip.js';
import { computeReportRank, formatShareText, renderReportCard } from './story/report-card.js';
import { createCultivation, createExpedition, expeditions, mirrorCache } from './systems/expeditions.js';
import { createSnowTower } from './systems/snow-tower.js';
import { createHeavenlyTrial, createRealmJourney } from './systems/realms.js';
import { createDailyLedger, dailyDateKey, dailySeedForDate, isChallengeMode } from './systems/daily-tower.js';
import { createSectEconomy, itemCatalog } from './systems/inventory.js';
import { createAuction } from './systems/auction.js';
import { companionSpecies, createCompanionVisual } from './systems/companions.js';
import { createCaveJourney } from './systems/cave.js';
import { createWildEncounter, wildEncounterSeed } from './systems/wild-encounters.js';
import { worldSky } from './systems/world-clock.js';
import { createQuestBoard } from './systems/sect-quests.js';
import { createTreasureVault } from './systems/treasures.ts';
import { createOwnSect } from './systems/own-sect.ts';
import { createCultivationV2 } from './systems/cultivation-v2.ts';
import { createEquipmentVault } from './systems/equipment.ts';
import { createLifeSkills } from './systems/life-skills.ts';
import { mountSectApp } from './ui/app/mount.tsx';
import { SectOverlayApp } from './ui/app/SectOverlayApp.tsx';
import { activeWorldAnomaly, getRegion, isRegionUnlocked, worldRegions } from './regions/registry.js';
import { createRegionLoader } from './regions/loader.js';
import { nearestSectInteraction, sectLandmarkLanding } from './regions/sect-navigation.js';

const game = document.querySelector('#game');
const elementData = {
  frost: { name: '霜', skill: '寒魄新星', weak: 'ember', color: 0x83d9ff },
  fire: { name: '火', skill: '离火龙卷', weak: 'frost', color: 0xffa267 },
  thunder: { name: '雷', skill: '惊雷剑气', weak: 'boss', color: 0xcbb2ff },
};

const shrine = new THREE.Vector3(0, 0, -3);
const lantern = new THREE.Vector3(6, 0, -10);
const circle = new THREE.Vector3(0, 0, -16.5);
const gate = new THREE.Vector3(0, 0, -24);
const sectGuideSpeaker = '接引弟子';
const sectGuideGoals = {
  arrival: ['向接引弟子打听师父', '往广场中央走，靠近接引弟子后交谈。', 'sect-guide'],
  outbound: ['去寒灯山查探祭坛', '踏上南侧传送阵，再沿山道的灯火找到祭坛。', 'sect-portal'],
  report: ['把裴照的线索交给接引弟子', '回到广场中央，告诉接引弟子你在寒灯山听到了什么。', 'sect-guide'],
  north: ['前往雪驿找阿芒', '从南侧传送阵到山门外，往东北循着窗灯找阿芒。', 'sect-portal'],
};
const cameraOffset = new THREE.Vector3(8, 17, 21);
const right = new THREE.Vector3(cameraOffset.z, 0, -cameraOffset.x).normalize();
const back = new THREE.Vector3(cameraOffset.x, 0, cameraOffset.z).normalize();
const forward = back.clone().negate();
const north = new THREE.Vector3(0, 0, -1);
const work = new THREE.Vector3();
const aim = new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;
const tau = Math.PI * 2;
const castContact = 0.21;
const castDuration = 0.57;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  const message = document.createElement('p');
  message.textContent = '无法绘制寒灯山，请在支持 WebGL 2 的浏览器中打开。';
  message.style.cssText = 'padding:3rem;color:#e4dfce;font:18px system-ui';
  game.append(message);
  throw error;
}
renderer.domElement.setAttribute('aria-label', '寒灯山实时画面');
game.append(renderer.domElement);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.20;
const gl = renderer.getContext();
const graphicsInfo = gl.getExtension('WEBGL_debug_renderer_info');
const graphicsName = graphicsInfo ? gl.getParameter(graphicsInfo.UNMASKED_RENDERER_WEBGL) : '';
const softwareGraphics = /swiftshader|llvmpipe|software rasterizer/i.test(graphicsName);
renderer.shadowMap.enabled = !softwareGraphics;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x15253b);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x182b46);
const southFog = new THREE.Color(0x1d2f48);
const northFog = new THREE.Color(0x24324b);
const tideFog = new THREE.Color(0x173943);
const moonlight = new THREE.Color(0xc3defe);
const secondForms = {
  warden: { fog: new THREE.Color(0x713a39), light: new THREE.Color(0xffa16f), call: '裴照 · 赤灯离焰', color: 'steam' },
  tideboss: { fog: new THREE.Color(0x624059), light: new THREE.Color(0xfa8da2), call: '听潮使 · 血月回潮', color: 'judgment' },
};
const expeditionFog = {
  trial: new THREE.Color(0x352b39), mirror: new THREE.Color(0x233951), star: new THREE.Color(0x25273e),
  tower: new THREE.Color(0x222333), breakthrough: new THREE.Color(0x292940),
};
scene.fog = new THREE.FogExp2(southFog, 0.017);
const hemiLight = new THREE.HemisphereLight(0xb9d5f6, 0x41435c, 1.85);
scene.add(hemiLight);
const moon = new THREE.DirectionalLight(0xc3defe, 2.55);
const skyTintColor = new THREE.Color();
const bloodMoonColor = new THREE.Color(0xf78c9c);
let skyState = worldSky();
let lastBloodMoonWindow = skyState.marketNight ? skyState.window : -1;
moon.position.set(-10, 19, 9);
moon.target.position.set(0, 0, -7);
moon.castShadow = true;
moon.shadow.camera.left = -24;
moon.shadow.camera.right = 24;
moon.shadow.camera.top = 24;
moon.shadow.camera.bottom = -24;
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 78;
moon.shadow.mapSize.set(1536, 1536);
moon.shadow.normalBias = 0.035;
moon.shadow.bias = -0.00013;
scene.add(moon, moon.target);
const rim = new THREE.DirectionalLight(0x6f95e9, 0.62);
rim.position.set(3, 4, -10);
scene.add(rim);

const camera = new THREE.OrthographicCamera(-16, 16, 9, -9, 0.1, 170);
const focus = new THREE.Vector3(0, 0.15, 1);
const cameraTarget = new THREE.Vector3();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let baseHeight = 18.7;
let zoom = 0;
const world = createWorld(scene);
const expeditionWorld = createExpeditionWorld(scene);
let customRegion = null;
const regionLoader = createRegionLoader(scene, { resolveRegion: getRegion });
const groundHeight = (x, z) => customRegion ? customRegion.groundHeight(x, z) : z > 60 ? 0 : world.groundHeight(x, z);
const companionVisual = createCompanionVisual(scene, groundHeight);
const flightVisual = createFlightVisual(scene);
const wildVisual = createWildEncounterVisuals(scene, groundHeight);
const fx = createEffects(scene, camera, game, { groundHeight });
const sound = createAudio();
const music = createMusic();
music.setMuted(sound.muted);
const hero = createHero();
const realmVisuals = createRealmVisuals(hero.object, { rig: hero.visualRig, reducedMotion });
const heroShadow = fx.contactShadow(0.66);
scene.add(hero.object);
const player = hero.object.position;
const relayKeeper = createRelayKeeper();
relayKeeper.object.position.set(6.35, world.groundHeight(6.35, -31.0), -31.0);
relayKeeper.object.rotation.y = -0.65;
relayKeeper.object.visible = false;
scene.add(relayKeeper.object);
world.obstacles.push({ x: relayKeeper.object.position.x, z: relayKeeper.object.position.z, r: .31 });
let tideKeeper;
const heading = north.clone();
const velocity = new THREE.Vector3();
const enemies = [];
const keys = new Set();
const touch = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.04);
const pointer = new THREE.Vector2();
const state = {};
let campaign = createCampaign();
let cultivation = createCultivation();
let realms = createRealmJourney();
let dailyLedger = createDailyLedger();
let economy = createSectEconomy();
let questBoard = createQuestBoard();
let treasures = createTreasureVault();
let ownSect = createOwnSect();
let cultV2 = createCultivationV2();
let equipment = createEquipmentVault();
let lifeSkills = createLifeSkills();
let sectOrderOpen = false;
let sectOrderTab = 'cultivation';
let lifeSubTab = 'fortune';
let sectOrderNotice = '';
let furyUntil = 0;
let fortuneUntil = 0;
let clock = 0;
let soulBannerStacks = 0;
let realm = realms.view();
let cultivationStats = characterStats();
let selectedMapRegion = 'sect';
let pavilionTab = 'shop';
let pavilionInMarket = false;
let panelNotice = '';
let worldPanelReturn = 'play';
let sectMapReturn = 'play';
let pillShieldUntil = 0;
let pillShieldRatio = 1;
let storyRegionReturn = null;
let sectEntranceReturn = null;
let customDuelActive = false;
let towerMode = 'standard';
let towerDailyDate = null;
let towerDamageTaken = 0;
let storyStartAt = 0;
let storyDamageTaken = 0;
let activeReport = null;
let reportReturnScreen = 'play';
let expedition;
let expeditionBookReturn = 'play';
let expeditionReturn;
let fallingStar;
let nextStarAt = 0;
const heavenlyMarks = new Map();
const expeditionTarget = new THREE.Vector3();
const lobbyCuePoint = new THREE.Vector3();
const lobbyGuideVec = new THREE.Vector3();
let lobbyWalkTarget = null;
let lobbyWalkInteractId = null;
let closureData = null;

// Glowing ground spirit-step guidance trail in the peaceful Sect Hub
const lobbyGuideTrail = new THREE.Group();
lobbyGuideTrail.visible = false;
const guideBeads = [];
const guideBeadGeo = new THREE.OctahedronGeometry(0.14, 0);
const guideBeadMat = new THREE.MeshBasicMaterial({ color: 0x9ef7dc, transparent: true, opacity: 0.78, toneMapped: false });
for (let i = 0; i < 8; i++) {
  const bead = new THREE.Mesh(guideBeadGeo, guideBeadMat);
  lobbyGuideTrail.add(bead);
  guideBeads.push(bead);
}
scene.add(lobbyGuideTrail);
let hitstop = 0;
let trauma = 0;
let queuedAttack = false;
let relicPulse = 0;
let relicEffect = false;
let bellPressedAt = -Infinity;
let impactBeat;
let preciseBells = 0;
let executions = 0;
let freezeForCapture = false;
let lastHint = -100;
let noticeExpiry = 0;
let dialogueExpiry = 0;
let dialogueQueue = [];
let attack = null;
let skill = null;
let spell = null;
let dash = 0;
let dashAge = Infinity;
const dashOrigin = new THREE.Vector3();
let perfectSpent = true;
let queuedCounter = false;
let invulnerable = 0;
let flash = 0;
let combo = 0;
let comboTimer = 0;
let lastHudAt = -1;
let boss;
let currentPrompt;
let worldPhase;
let windQuietUntil = 0;
let windHitCooldown = 0;
let bossMood = 0;
const tide = createTideStory(state, {
  speak, converse, remember, signal: signalTide, spawn: addEnemy,
  startBoss: startTideBoss, finish: finishTide, restore: restorePlayer,
  quenchWind: () => { windQuietUntil = clock + 14; state.tideGust = 0; },
});
const hud = createHud(document.querySelector('#hud'), handleAction);
const sectUi = mountSectApp(document.querySelector('#sect-app-root'), SectOverlayApp);
const techniques = createElementTechniques({
  enemies, player, level: towerPerk,
  hit(enemy, amount, color) { damageEnemy(enemy, amount, color, false, 0, '', 1); },
  push: pushEnemyAway,
  fracture: hitPoise,
  cue(text, point, primary = true) {
    fx.label(point.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, primary ? 2.5 : 2.0), text, 0xffdda5, primary);
    if (primary) notify(text, 1.75);
  },
  effects(kind, point, radius) {
    fx.reaction?.(point, kind, radius);
    sound.play(`reaction-${kind}`);
  },
});

function characterStats() {
  const stats = cultivation.stats();
  const cv = cultV2 ? cultV2.view() : null;
  const eqBonus = equipment ? equipment.bonuses() : null;
  const econBonuses = economy?.bonuses();
  const swordBonus = econBonuses?.damageBonus ?? 0;
  const treasureBonus = treasures ? treasures.bonuses(ownSect?.totalLevel() ?? 0, soulBannerStacks) : null;
  const ownActive = economy?.view().faction.id === 'custom' && ownSect?.isFounded();
  const doc = ownActive ? ownSect.doctrineBonuses() : null;
  const furyScale = clock < furyUntil ? 1.3 : 1;
  const baseHp = cv ? cv.stats.maxHealth + Math.max(0, stats.maxHealth - 100) : stats.maxHealth + realm.rank * 7;
  const baseSp = cv ? cv.stats.maxSpirit + Math.max(0, stats.maxSpirit - 100) : stats.maxSpirit + realm.rank * 6;
  const realmScale = cv ? cv.stats.damageScale : (1 + realm.rank * .045);
  return {
    maxHealth: baseHp + (econBonuses?.temperHpBonus ?? 0) + (treasureBonus?.maxHealthBonus ?? 0) + (doc?.maxHpBonus ?? 0) + (eqBonus?.hpBonus ?? 0),
    maxSpirit: baseSp + (econBonuses?.temperSpiritBonus ?? 0) + (eqBonus?.spiritBonus ?? 0),
    damageScale: stats.damageScale * realmScale * (1 + swordBonus + (eqBonus?.attackPct ?? 0)) * (treasureBonus?.allDamageScale ?? 1) * (doc?.swordScale ?? 1) * furyScale,
  };
}

function applyCharacterStats() {
  const next = characterStats();
  for (const target of [state, expeditionReturn?.state].filter(Boolean)) {
    if (target.health > 0) target.health += next.maxHealth - target.maxHealth;
    target.spirit += next.maxSpirit - target.maxSpirit;
    target.maxHealth = next.maxHealth;
    target.maxSpirit = next.maxSpirit;
  }
  cultivationStats = next;
}

let musicMode = 'explore';
function unlockAudio() {
  sound.unlock();
  music.unlock();
}

function syncMusicMode() {
  const mode = expedition?.run.id === 'breakthrough' || (boss && boss.hp > 0 && boss.phase >= 2) ? 'ascendant'
    : (boss && boss.hp > 0) ? 'boss'
      : enemiesAlive() > 0 ? 'combat' : 'explore';
  if (mode === musicMode) return;
  musicMode = mode;
  music.setMode(mode);
}

function grantMerit(amount, uniqueKey, announce = true) {
  const wasReady = realm.available;
  const granted = realms.merit(amount, uniqueKey);
  cultV2.gainQi(amount, uniqueKey);
  realm = realms.view();
  if (announce && granted > 0 && !wasReady && realm.available) {
    notify(`道行齐备 · 可在山行录渡劫至${realm.nextName}境`, 3.8);
  }
  return granted;
}

function awardStoryMerit(checkpoint, announce = false) {
  if (!checkpoint || checkpoint === 'sect-outbound') return;
  grantMerit(20, 'story:gate', announce);
  if (['epilogue', 'tide', 'court', 'complete'].includes(checkpoint)) grantMerit(24, 'story:epilogue', announce);
  if (checkpoint === 'complete') grantMerit(36, 'story:complete', announce);
}

function towerPerk(id) {
  return expedition?.run.build?.[id] ?? 0;
}

function towerBoon(id) {
  return expedition?.run.boon === id;
}

function clearCombat(resetTechniques = true) {
  for (const enemy of enemies) {
    scene.remove(enemy.actor.object);
    enemy.actor.dispose();
    enemy.shadow.removeFromParent();
  }
  enemies.length = 0;
  boss = undefined;
  fx.clear();
  stoneDrops.clear();
  wildVisit?.cancel();
  wildVisual.clear();
  companionVisual.hide();
  flightVisual.clear();
  flightLift = 0;
  flightActive = flightFatigue = flightTouch = false;
  sound.stopTransient();
  fallingStar = null;
  heavenlyMarks.clear();
  attack = skill = spell = null;
  flash = dash = invulnerable = combo = comboTimer = trauma = hitstop = 0;
  relicPulse = 0;
  bellPressedAt = -Infinity;
  impactBeat = undefined;
  delete game.dataset.impact;
  techniques.clear(resetTechniques);
  if (resetTechniques) preciseBells = executions = 0;
  dashAge = Infinity;
  perfectSpent = true;
  relicEffect = queuedAttack = queuedCounter = false;
}

function positionHero(x, z) {
  player.set(x, groundHeight(x, z), z);
  flightSafe.copy(player);
  heroShadow.position.copy(player).addScaledVector(THREE.Object3D.DEFAULT_UP, 0.05);
  const shadowScale = 0.66 * (1 - Math.min(.24, realm.rank * .055));
  heroShadow.scale.set(shadowScale, 1, shadowScale * 0.73);
  hero.object.rotation.set(0, Math.PI, 0);
  heading.copy(north);
  hero.update(0, clock, { moving: 0, attack: 0, skill: 0, dash: 0, hit: 0, dead: false, element: state.element, combo: 0 });
  realmVisuals.update(realm.rank, clock, 0, false);
  velocity.set(0, 0, 0);
  focus.copy(player).addScaledVector(forward, 3.4);
  focus.y = 0.4;
  keys.clear();
  touch.set(0, 0);
}

function buildStoryReport(chapter, ending, route, summary) {
  const endingText = ending === 'rest' ? '留灯 · 送亡者归家' : ending === 'carry' ? '携灯 · 续未竟之路' : '';
  const routeText = route === 'west' ? '西线引潮水道' : route === 'east' ? '东线风铃栈道' : '';
  return {
    kind: 'story',
    headline: chapter >= 3 ? '第三章 · 潮生观 · 潮退见山' : '第二章 · 雪线以北 · 雪尽见归途',
    realmName: realm.name,
    chapter,
    elapsed: Math.max(1, clock - storyStartAt),
    noHit: storyDamageTaken === 0,
    preciseBells,
    executions,
    endingText,
    routeText,
    summary,
    url: location.href,
    recordedAt: new Date().toLocaleString('zh-CN'),
  };
}

function reloadProgressStores() {
  campaign = createCampaign();
  cultivation = createCultivation();
  realms = createRealmJourney();
  dailyLedger = createDailyLedger();
  economy = createSectEconomy();
  cave = createCaveJourney();
  mistSea = createMistSeaState();
  auction = null;
  syncCompanion();
  questBoard = createQuestBoard();
  treasures = createTreasureVault();
  ownSect = createOwnSect();
  cultV2 = createCultivationV2();
  equipment = createEquipmentVault();
  lifeSkills = createLifeSkills();
  realm = realms.view();
  cultivationStats = characterStats();
}

let auction = null;
let cave = createCaveJourney();
let mistSea = createMistSeaState();
let caveSelection = 'vein';
let nextCaveUpdate = 0;
let wildVisit = null;
let auctionWindow = -1;
let auctionHudAt = 0;
let companionCastAt = 0;
let lastCompanionHint = '';
let companionCasts = 0;
let companionFinds = 0;
const companionTarget = new THREE.Vector3();
let flightTouch = false;
let flightActive = false;
let flightFatigue = false;
let flightLift = 0;
const flightSafe = new THREE.Vector3();

const stoneDrops = createStoneDrops(scene, groundHeight, ({ point, value }, byCompanion) => {
  economy.addStones(value);
  if (byCompanion) companionFinds++;
  fx.label(point.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, .6), `${byCompanion ? '灵宠拾取 ' : '+'}${value} 灵石`, 0xffdf9b, byCompanion);
  sound.play('interact');
});

function syncCompanion() {
  companionVisual.equip(economy.activeCompanion()?.id ?? null);
  companionCastAt = clock + 1.8;
  lastCompanionHint = '';
}

function nextStoryLabel() {
  const maxCh = maxUnlockedStoryChapter();
  if (state.phase !== 'complete') {
    if (maxCh <= 1) return '第一章 · 寒灯山';
    if (maxCh === 2) return '第二章 · 雪线以北';
    return '第三章 · 潮生观';
  }
  if (!mistSea.view().cleared) return '第四章 · 沉舟雾海';
  return '';
}

function computeSectLobbyGoal() {
  if (sectGuideGoals[state.sectGuide]) return sectGuideGoals[state.sectGuide];
  const cv = cultV2 ? cultV2.view(0.75) : null;
  if (cv && cv.rank === 0 && economy.stones >= cv.stoneCost) {
    return ['凡人引气入体 · 踏入炼气境', `去广场中央「问心修炼坛」耗 ${cv.stoneCost} 灵石引气破境。`, 'sect-cultivate'];
  }
  if (cv?.canBreakthroughMajor && cv.nextMajorName) {
    return [`十层圆满 · 渡劫晋升【${cv.nextMajorName}境】`, `去广场中央「问心修炼坛」完成大境破境，解锁新神通！`, 'sect-cultivate'];
  }
  if (lifeSkills && !lifeSkills.activeFortune()) {
    return ['每日免费求签 · 领 25 灵石与吉运', '去广场西中侧「宗门灵签筒」摇签问卜，顺手触发道心机缘。', 'sect-fortune'];
  }
  if (questBoard.view().some((q) => q.status === 'ready')) {
    return ['宗门悬赏已达成 · 领灵石与贡献', '前往西侧「任务殿」交付悬赏领取灵石赏格。', 'sect-quests'];
  }
  if (cave.view().plots.some((p) => p.ready)) {
    return ['青崖洞府灵草已成熟', '步入东北「青崖洞府阵」，收割灵草炼丹并收取聚灵道行。', 'sect-cave'];
  }
  if (cv && economy.stones >= cv.stoneCost) {
    return [`灵石充足 · 问心坛破层（${cv.fullLabel}）`, `前往中央「问心修炼坛」消耗 ${cv.stoneCost} 灵石引灵升级。`, 'sect-cultivate'];
  }
  if (skyState.marketNight) {
    return ['子夜血月 · 赴云津坊市夜拍', '前往南侧「山门传送阵」出宗赴云津坊市竞拍珍宝，或往野外赚双倍灵石。', 'sect-portal'];
  }
  const econ = economy.view();
  const nextSword = econ.nextSword;
  if (nextSword && econ.stones >= nextSword.stones && (econ.items.cold_iron ?? 0) >= nextSword.iron) {
    return ['灵材齐备 · 可升炼飞剑', `前往东侧「藏宝阁」铸造「${nextSword.name}」，大幅提升战力。`, 'sect-pavilion'];
  }
  const nextStory = nextStoryLabel();
  if (nextStory) {
    return [`出宗历练 · ${nextStory}（刷灵石与装备）`, `前往南侧「山门传送阵」出宗前往${nextStory}，或去坊市/野外历练。`, 'sect-portal'];
  }
  return ['出宗历练 · 挑战青冥问道塔', '前往南侧「山门传送阵」传送至青冥问道塔进行肉鸽爬塔。', 'sect-portal'];
}

function walkToLobbyLandmark(id) {
  if (!state.lobby || !customRegion) return;
  const target = customInteractions().find((item) => item.id === id);
  if (!target) {
    if (id === 'sect-cultivate') openSectOrder('cultivation');
    else if (id === 'sect-forge') openSectOrder('treasures');
    else if (id === 'sect-portal') {
      selectedMapRegion = currentWorldRegionId();
      worldPanelReturn = 'play';
      setScreen('world-map');
    }
    return;
  }
  const dist = Math.hypot(target.x - player.x, target.z - player.z);
  const arriveDist = Math.min(2.0, (target.radius ?? 2.4) * 0.75);
  if (dist <= arriveDist) {
    lobbyWalkTarget = null;
    lobbyWalkInteractId = null;
    interactOnLobbyArrival(target);
    return;
  }
  lobbyWalkTarget = new THREE.Vector3(target.x, 0, target.z);
  lobbyWalkInteractId = target.id;
  fx.charge(lobbyWalkTarget, 0x9ef7dc);
  sound.play('interact');
  const destination = customRegion.mapLandmarks?.find((entry) => entry.id === id)?.name ?? target.label.split('（')[0];
  notify(`自动寻路前往：${destination}（按 WASD 可随时取消）`, 2.2);
}

function interactOnLobbyArrival(target) {
  if (target && !target.linkRegion && target.id !== 'sect-portal') interactCustomRegion(target);
}

function openSectMap() {
  const points = new Map(customInteractions().map((point) => [point.id, point]));
  const landings = customRegion.mapLandmarks
    .filter(({ id }) => points.has(id))
    .map((landmark) => {
      const { x, z } = points.get(landmark.id);
      return { ...landmark, x, z };
    });
  state.sectMap = { landings, position: { x: player.x, z: player.z }, backdrop: state.sectMapBackdrop };
  sectMapReturn = state.screen === 'pause' ? 'pause' : 'play';
  setScreen('sect-map');
}

function travelToSectLandmark(id) {
  if (state.screen !== 'sect-map' || !state.lobby || customRegion?.id !== 'sect' || enemiesAlive() > 0) return;
  const landmark = customRegion.mapLandmarks.find((entry) => entry.id === id);
  if (!landmark) return;
  const points = customInteractions();
  const target = points.find((entry) => entry.id === id);
  const landing = target && sectLandmarkLanding(target, points, customRegion);
  if (!landing) {
    notify('此处暂时无法落脚。');
    setScreen('play');
    return;
  }
  lobbyWalkTarget = null;
  lobbyWalkInteractId = null;
  state.dialogue = null;
  dialogueQueue = [];
  dash = 0;
  positionHero(landing.x, landing.z);
  updateCamera(0);
  fx.charge(player, 0x9ef7dc);
  sound.play('dash');
  notify(`已抵达 · ${landmark.name}`);
  setScreen('play');
  if (currentPrompt?.id === target.id) positionLobbyCue(currentPrompt);
}

function customInteractions() {
  const points = customRegion?.getInteractables(enemiesAlive(), {
    foxOwned: economy.hasCompanion('fox'),
    factionId: economy.view().faction.id,
    storyGuide: state.sectGuide,
    marketNight: skyState.marketNight,
    nextStoryLabel: nextStoryLabel(),
  }) ?? [];
  return [...points, ...(wildVisit?.nodes() ?? [])];
}

function enterOutdoorVisit(regionId) {
  wildVisit = null;
  wildVisual.clear();
  if (regionId !== 'mist-reef' && regionId !== 'cold-mountain') return;
  const seed = wildEncounterSeed(regionId);
  const progress = economy.wildernessView();
  wildVisit = createWildEncounter({
    regionId, seed, alreadyHelped: progress.helped, mapPending: progress.mapPending, claimed: progress.claimed,
    hooks: {
      claim: (id, reward) => economy.claimWildernessReward(id, reward),
      help: () => economy.helpWildernessTraveler(),
      claimCache: (reward) => economy.claimWildernessCache(reward),
    },
  });
  const map = wildVisit.view().mapHint;
  if (map) speak('散修手绘藏宝图', map, 6.5);
}

function updateWildEncounters(dt) {
  if (!wildVisit) return;
  const event = wildVisit.tick(dt, enemies.reduce((count, enemy) => count + Number(enemy.encounter && enemy.hp > 0), 0));
  if (!event) return;
  if (event.code === 'expired') {
    for (const enemy of enemies) {
      if (!enemy.encounter || enemy.hp <= 0) continue;
      enemy.hp = 0;
      enemy.stage = 'dead';
      enemy.actor.object.visible = enemy.shadow.visible = enemy.lifeBar.visible = false;
      enemy.deadFor = 5;
      hideMarks(enemy);
    }
  }
  notify(event.message, 3.6);
  updateGoal();
}

function playWildEncounter(id) {
  if (!wildVisit) return;
  const event = wildVisit.interact(id, { alive: enemies.reduce((count, enemy) => count + Number(enemy.encounter && enemy.hp > 0), 0) });
  if (event.code === 'fight') {
    for (const foe of event.spawns) addEnemy(foe.kind, foe.x, foe.z, foe.delay, { encounter: true });
    const point = wildVisit.view().contest;
    fx.reaction?.(new THREE.Vector3(point.x, groundHeight(point.x, point.z), point.z), point.kind === 'metal' ? 'judgment' : 'shatter', 4.6);
    sound.play('warning');
  }
  if (event.reward?.insight) grantMerit(event.reward.insight);
  if (event.code === 'remains') economy.addItem('frost_seed');
  if (event.code === 'reward') economy.addItem(wildVisit.view().contest.kind === 'metal' ? 'thunder_seed' : 'ember_seed');
  if (event.title) speak(event.title, event.message, 7.2);
  else notify(event.message, 2.7);
  updateGoal();
  refreshHud();
}

function enterCavePanel(selection) {
  caveSelection = selection;
  panelNotice = '';
  nextCaveUpdate = 0;
  setScreen('cave-panel');
}

function handleCaveAction(action) {
  if (['close', 'pause'].includes(action)) { setScreen('play'); return; }
  const [verb, plot, crop] = action.split(':');
  let result;
  let done;
  if (verb === 'cave-plant') {
    result = cave.plant(plot, crop, (seed, receipt) => economy.caveTransfer({ seed }, receipt));
    done = result.ok ? `种下${result.plot.crop.name}，成熟后回来采收。` : '';
  } else if (verb === 'cave-harvest') {
    result = cave.harvest(plot, (items, receipt) => economy.caveTransfer({ items }, receipt));
    done = result.ok ? `收获${result.crop.name} ×${result.items[0].count}。` : '';
  } else if (verb === 'cave-upgrade') {
    result = cave.upgrade((cost, receipt) => economy.caveTransfer({ cost }, receipt));
    done = result.ok ? `灵脉已疏通 · ${result.rank.name}。` : '';
  } else if (verb === 'cave-meditate') {
    result = cave.meditate(({ items, insight }, receipt) => {
      if (!economy.caveTransfer({ items }, receipt)) return false;
      grantMerit(insight, receipt);
      return true;
    });
    done = result.ok ? `吐纳圆满 · 道行 +${result.insight}${result.items.length ? '，灵草已入储物袋' : ''}。` : '';
  } else if (verb === 'cave-stipend') {
    result = economy.claimCaveRewards();
    if (result.ok) {
      grantMerit(result.insight);
      restorePlayer();
    }
    done = result.ok ? `领取${result.rankName}俸禄 ${result.stones} 灵石，恢复气血和灵力。` : '';
  }
  if (!result) return;
  panelNotice = result.ok ? done : result.error;
  if (result.ok) sound.play('pass');
  refreshHud();
}

function inVeinZone() {
  return Boolean(customRegion?.room || customRegion && ['sect', 'cave', 'own-sect', 'alchemy-sect', 'thunder-sect'].includes(customRegion.id));
}

function flightAllowed() {
  if (!cultV2.capabilities().canFlight && customRegion?.id !== 'mist-sea') return false;
  return !expedition && (!customRegion || customRegion.id === 'mist-reef' || customRegion.id === 'mist-sea');
}

function aboveFlightGap(point) {
  if (expedition) return false;
  if (customRegion?.id === 'mist-sea') return isOverMistSeaGap(point, mistSea.view());
  if (customRegion) return false;
  if (state.chapter === 2) return point.z < -38.95 && point.z > -43.05 && Math.abs(point.x) > 2.34;
  return state.chapter === 3 && !state.tideLow && point.z < tideChannelNear && point.z > tideChannelFar && Math.abs(point.x + 7) <= 2.12;
}

function flightLandingBlocked() {
  const obstacles = customRegion?.obstacles ?? world.obstacles;
  return aboveFlightGap(player) || obstacles.some((item) => item.flyover && (item.x - player.x) ** 2 + (item.z - player.z) ** 2 < (item.r + .38) ** 2);
}

function updateFlight(dt, moving) {
  const held = flightTouch || keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (!held) flightFatigue = false;
  const started = flightActive;
  flightActive = flightAllowed() && held && !flightFatigue && moving > .08 && dash <= 0 && !skill && !attack && relicPulse <= 0
    && state.spirit >= (started ? dt * 19 : 8);
  if (flightActive) state.spirit = Math.max(0, state.spirit - dt * 19);
  if (held && (started || state.spirit < 8) && !flightActive && state.spirit < 8) flightFatigue = true;
  if (started && !flightActive && flightLandingBlocked()) {
    player.copy(flightSafe);
    velocity.set(0, 0, 0);
    notify('脚下无处落脚 · 已落回近岸', 1.6);
  }
  flightLift = THREE.MathUtils.lerp(flightLift, flightActive ? 1 : 0, 1 - Math.exp(-dt * 13));
  if (flightLift < .015) flightLift = 0;
}

function openAuction() {
  skyState = worldSky();
  const window = Math.floor(Date.now() / (20 * 60 * 1000));
  const nightKey = `${window}:${skyState.marketNight ? 'blood' : 'normal'}`;
  if (!auction || (auctionWindow !== nightKey && auction.view().phase !== 'bidding')) {
    auctionWindow = nightKey;
    auction = createAuction({
      seed: `yun-jin:${nightKey}`,
      listLots: economy.auctionAvailable(window),
      marketNight: skyState.marketNight,
      balance: () => economy.stones,
      settle({ id, price, ambush }) {
        const won = economy.buyAuctionLot(id, price, ambush, window);
        if (won) sound.play('pass');
        return won;
      },
    });
  }
  panelNotice = '';
  auctionHudAt = 0;
  setScreen('auction');
}

function spawnRoadAmbush() {
  const active = economy.roadAmbush() === 'marked';
  customRegion.setAmbushStage(active ? 'fight' : 'loot');
  if (!active) return;
  boss = addEnemy('warden', 0, -4, .8, { name: '黑袍魔修·墨无归', hp: 164, damage: 16, range: 4.6, roadAmbusher: true });
  addEnemy('sentinel', 4, -4, 1.15, { name: '血符纸傀', hp: 55, damage: 12, roadAmbusher: true });
  speak('墨无归', '仙楼里人多，不能动手。道友把刚拍下的重宝留下，我让你走完这条路。', 7);
  sound.play('warden-warning');
}

function updateCompanion(dt, moving) {
  const companion = towerDailyDate && expedition?.run.id === 'tower' ? null : economy.activeCompanion();
  if (!companion) {
    stoneDrops.update(clock, player, null, 0);
    return;
  }
  const animal = companionSpecies[companion.id];
  let hint = null;
  if (customRegion?.id === 'mist-reef' && !expedition) {
    const nodes = customInteractions().filter((item) => /wilds-(herb|iron|companion)/.test(item.id) || item.kind === 'stash');
    const nearby = 5.2 + companion.rank * .55;
    hint = nodes.filter((item) => (item.x - player.x) ** 2 + (item.z - player.z) ** 2 <= nearby ** 2)
      .sort((a, b) => (a.x - player.x) ** 2 + (a.z - player.z) ** 2 - (b.x - player.x) ** 2 - (b.z - player.z) ** 2)[0];
  }
  if (hint && hint.id !== lastCompanionHint) {
    if (enemiesAlive() === 0) notify(`${animal.name}发现附近藏有灵物`, 1.7);
    sound.play('interact');
  }
  lastCompanionHint = hint?.id ?? '';
  companionVisual.update(dt, clock, player, heading, hint ? companionTarget.set(hint.x, groundHeight(hint.x, hint.z), hint.z) : null, moving);
  stoneDrops.update(clock, player, companionVisual.position, 3.4 + companion.rank * .65);
  if (clock < companionCastAt || state.screen !== 'play') return;
  let target;
  let best = -Infinity;
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.delay > 0) continue;
    const d2 = enemy.actor.object.position.distanceToSquared(player);
    if (d2 > 7.4 ** 2) continue;
    const complementary = enemy.mark?.until > clock && enemy.mark.element !== animal.element;
    const score = (complementary ? 56 : 0) - d2;
    if (score > best) { best = score; target = enemy; }
  }
  if (!target) return;
  companionCastAt = clock + 4.5 - companion.rank * .53;
  companionCasts++;
  companionVisual.strike(target.actor.object.position, clock);
  techniques.contact(target, { element: animal.element }, clock, () => damageEnemy(target, 4 + companion.rank * 3, animal.color, false, 0, '', 1));
}

function currentWorldRegionId() {
  if (expedition?.run.id === 'tower') return 'tower-peak';
  if (customRegion) return customRegion.id;
  if (state.chapter === 3) return 'tide-temple';
  if (state.chapter === 2) return 'north-snow';
  return 'cold-mountain';
}

function maxUnlockedStoryChapter() {
  const saved = campaign.read();
  return Math.max(state.chapter || 1, saved?.chapter || 1);
}

function spawnWildsPatrol() {
  if (customRegion?.id !== 'mist-reef') return;
  const sky = worldSky();
  const prefix = sky.marketNight ? '血月·' : '';
  const scale = (kind, baseName) => ({
    name: `${prefix}${baseName}`,
    hp: Math.round(enemyStats[kind].hp * sky.patrolHealthScale),
    damage: Math.round(enemyStats[kind].damage * sky.patrolDamageScale),
    wildsDrop: true,
  });
  addEnemy('frost', -6.8, -1.2, 0.25, scale('frost', '寒林霜魈'));
  addEnemy('ember', 6.4, -2.5, 0.45, scale('ember', '林间烬魈'));
  addEnemy('sentinel', -1.8, -8.5, 0.65, scale('sentinel', '灵脉戍卫'));
}

function startSectDuel([x, z] = [0, -14.2]) {
  if (!['sect', 'sect-room-duel'].includes(customRegion?.id) || enemiesAlive() > 0) return;
  customDuelActive = true;
  const info = economy.view();
  const names = ['内门师兄·陆沉', '真传师姐·苏岚', '剑阁长老·谢凛', '护法剑尊·白川'];
  const name = names[Math.min(names.length - 1, info.sectRank)];
  const hp = 210 + info.sectRank * 55;
  const dmg = 18 + info.sectRank * 4;
  state.relicUnlocked = true;
  restorePlayer();
  boss = addEnemy('warden', x, z, 0.7, { name, hp, damage: dmg, sectDuel: true });
  speak(name, '请赐教。接下我三招不退，方算青冥剑宗栋梁！', 6);
  fx.relic(boss.actor.object.position, 0x99dfff);
  sound.play('pass');
  syncMusicMode();
  updateGoal();
}

async function teleportToRegion(regionId, { quiet = false, viaSectEntrance } = {}) {
  if (state.teleporting) return;
  if (regionId === 'cold-mountain' && state.sectGuide === 'arrival') {
    notify('先到青冥剑宗的青云广场，向接引弟子打听寒灯山。', 3.4);
    refreshHud();
    return;
  }
  if (regionId === 'own-sect' && !ownSect.isFounded()) {
    sectOrderTab = 'own-sect';
    sectOrderNotice = '尚未开宗立派！筹足 360 灵石即可在此自定宗名与旗色、开辟专属 2.5D 山门。';
    openSectOrder('own-sect');
    return;
  }
  const intercept = regionId === 'mist-reef' && customRegion?.id !== 'black-road' && economy.roadAmbush();
  const region = getRegion(intercept ? 'black-road' : regionId);
  if (!region || !isRegionUnlocked(region, { maxChapter: maxUnlockedStoryChapter() })) return;
  if (expedition) return;
  if (enemiesAlive() > 0) {
    notify('平息当前战斗后方可御剑传送。', 2.2);
    return;
  }
  if (region.kind === 'trial' && region.expeditionId) {
    expeditionBookReturn = 'play';
    beginExpedition(region.expeditionId, region.expeditionId === 'tower' ? { mode: towerMode } : undefined);
    return;
  }

  const entrance = customRegion?.id === 'sect' && viaSectEntrance ? { id: viaSectEntrance, destination: region.id } : null;
  const returning = region.id === 'sect' && sectEntranceReturn?.destination === customRegion?.id ? sectEntranceReturn : null;
  state.teleporting = region.name;
  refreshHud();
  sound.play('dash');
  clearCombat();
  customDuelActive = false;

  if (region.lazy) {
    if (!customRegion) {
      storyRegionReturn = { x: player.x, z: player.z, chapter: state.chapter, relicUnlocked: state.relicUnlocked };
    }
    let loaded;
    try { loaded = await regionLoader.enter(region.id, { room: region.room }); }
    catch {
      state.teleporting = '';
      panelNotice = '遁光未能落地，请重试。';
      notify(panelNotice, 3.4);
      refreshHud();
      return;
    }
    if (!loaded) {
      state.teleporting = '';
      refreshHud();
      return;
    }
    customRegion = loaded.instance;
    world.root.visible = false;
    state.customRegion = { id: customRegion.id, name: customRegion.name };
    if (!state.sectGuide || state.chapter >= 2) state.relicUnlocked = true;
    scene.background.setHex(customRegion.fogColor);
    sound.setCoast(false);
    if (!entrance && !returning) restorePlayer();
    let landing = customRegion.spawn;
    if (returning) {
      const points = customInteractions();
      const entry = points.find(({ id }) => id === returning.id);
      if (entry) landing = sectLandmarkLanding(entry, points, customRegion) || landing;
    }
    if (entrance || returning) {
      state.dialogue = null;
      dialogueQueue = [];
    }
    lobbyWalkTarget = null;
    lobbyWalkInteractId = null;
    positionHero(landing.x, landing.z);
    if (customRegion.id === 'sect') {
      state.sectMapBackdrop ||= captureSectMap(renderer, scene, camera, customRegion.root);
    }
    enterOutdoorVisit(customRegion.id);
    if (customRegion.id === 'own-sect') {
      customRegion.syncOwnSect(ownSect.view({ stones: economy.stones, realmRank: realm.rank }));
    }
    if (customRegion.id === 'mist-reef') spawnWildsPatrol();
    if (customRegion.id === 'mist-sea') {
      mistSea.resetVisit();
      customRegion.syncMistState(mistSea.view());
      addEnemy('sentinel', -5.2, -13.5, 0.4, { name: '雾海沉尸卫' });
      addEnemy('frost', 5.4, -14.2, 0.65, { name: '雾礁霜魈' });
    }
    if (customRegion.id === 'black-road') spawnRoadAmbush();
    const anomaly = activeWorldAnomaly(Date.now(), { maxChapter: maxUnlockedStoryChapter() });
    if (customRegion.id === 'black-road') {
      notify(economy.roadAmbush() === 'marked' ? '遁光被斩断 · 雪道有人截杀！' : '回到截杀处 · 储物袋还在雪道上', 4.2);
    } else if (customRegion.id === 'cave' && economy.caveWelcomeKit()) {
      notify('进洞府 · 领取三种灵草种子各一枚', 3.8);
    } else if (returning) {
      notify('已回到宗门大厅', 2.1);
    } else if (entrance) {
      notify(`已进入 · ${customRegion.name}`, 2.1);
    } else if (!quiet) {
      if (anomaly.regionId === customRegion.id) notify(`已御剑抵达${customRegion.name} · ${anomaly.title}`, 3.8);
      else notify(`已御剑抵达 · ${customRegion.name}`, 2.6);
    }
  } else {
    regionLoader.unload();
    customRegion = null;
    state.customRegion = null;
    world.root.visible = true;
    scene.background.setHex(0x182b46);
    const chapterSpawns = {
      'cold-mountain': { x: 0, z: 7.5, chapter: 1 },
      'north-snow': { x: 0, z: -27, chapter: 2 },
      'tide-temple': { x: 0, z: -65, chapter: 3 },
    };
    const dest = chapterSpawns[region.id];
    const northDeparture = region.id === 'north-snow' && state.sectGuide === 'north';
    if (northDeparture) {
      state.sectGuide = null;
      positionHero(dest.x, dest.z);
      saveCheckpoint('gate');
      notify('第二章 · 雪线以北', 4.3);
    } else if (storyRegionReturn && dest && storyRegionReturn.chapter === dest.chapter) {
      state.relicUnlocked = storyRegionReturn.relicUnlocked;
      positionHero(storyRegionReturn.x, storyRegionReturn.z);
    } else if (dest) {
      if (state.chapter < dest.chapter) state.chapter = dest.chapter;
      positionHero(dest.x, dest.z);
    }
    storyRegionReturn = null;
    enterOutdoorVisit(currentWorldRegionId());
    sound.setCoast(state.chapter === 3);
    if (!northDeparture) notify(`已御剑抵达 · ${region.name}`, 2.5);
  }

  sectEntranceReturn = entrance;
  state.teleporting = '';
  updateGoal();
  syncMusicMode();
  setScreen('play');
  sound.play('pass');
}

function useConsumable(id) {
  const item = itemCatalog[id];
  if (!item || (item.category !== '符箓' && item.category !== '丹药')) return;
  if (id === 'revive_pill') {
    notify('九转还魂丹存于储物袋中，濒死时会自动护主复生，无需手动服用。', 2.8);
    return;
  }
  if (id === 'temper_pill') {
    const res = economy.useTemperPill(realm.rank);
    if (!res.ok) {
      notify(res.error, 2.6);
      sectOrderNotice = res.error;
      refreshHud();
      return;
    }
    applyCharacterStats();
    fx.relic(player, 0x9ef5d0);
    sound.play('breakthrough');
    const msg = `服下凝元培基丹（${res.used}/${res.limit}）· 气血上限 +15、灵力上限 +10！`;
    notify(msg, 3.0);
    sectOrderNotice = msg;
    refreshHud();
    return;
  }
  if (!economy.consumeItem(id)) {
    notify(`${item.name}已用尽，可去藏宝阁或宗门黑市购入、炼丹。`, 2.0);
    return;
  }
  if (id === 'merit_pill') {
    grantMerit(25);
    fx.relic(player, 0xd8b8ff);
    sound.play('breakthrough');
    const msg = '服下紫霄洗髓丹 · 道行修为精进 +25！';
    notify(msg, 2.8);
    sectOrderNotice = msg;
  } else if (id === 'fury_pill') {
    furyUntil = clock + 30;
    applyCharacterStats();
    fx.relic(player, 0xff8c66);
    sound.play('fire');
    const msg = '服下赤焰狂灵丹 · 30 秒内全伤害 +30%（所受伤害 +15%）！';
    notify(msg, 2.8);
    sectOrderNotice = msg;
  } else if (id === 'fortune_pill') {
    fortuneUntil = clock + 300;
    fx.relic(player, 0xffe494);
    sound.play('pass');
    const msg = '服下聚财招灵丹 · 5 分钟内猎妖灵石掉落 +50%！';
    notify(msg, 3.0);
    sectOrderNotice = msg;
  } else if (id === 'heal_pill') {
    state.health = Math.min(state.maxHealth, state.health + 48);
    fx.burst(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 1), 0x8ef2c8, 22, 2.2);
    fx.label(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 1.8), '+48 气血', 0x9ef5d0, true);
    sound.play('interact');
    notify('服下回春丹 · 气血回涌', 1.8);
  } else if (id === 'spirit_pill') {
    state.spirit = Math.min(state.maxSpirit, state.spirit + 65);
    state.skillCooldown = 0;
    fx.charge(player, 0x93dfff);
    fx.label(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 1.8), '+65 灵力', 0x9fe4ff, true);
    sound.play('pass');
    notify('服下聚灵丹 · 灵力充盈', 1.8);
  } else if (id === 'thunder_talisman') {
    const bonuses = economy.bonuses();
    const bolts = 3 + bonuses.talismanExtraBolts;
    const boltDamage = Math.round(62 * bonuses.talismanDamageScale);
    const targets = enemies.filter((e) => e.hp > 0 && e.delay <= 0)
      .sort((a, b) => a.actor.object.position.distanceToSquared(player) - b.actor.object.position.distanceToSquared(player));
    for (let i = 0; i < bolts; i++) {
      const foe = targets[i % Math.max(1, targets.length)];
      const strikePos = foe ? foe.actor.object.position.clone() : player.clone().addScaledVector(heading, 3.2 + i * 1.4);
      fx.reaction?.(strikePos, 'judgment', 2.9);
      if (foe) {
        damageEnemy(foe, boltDamage, 0xd8c2ff, true, 0.25, '引雷符', 1);
        hitPoise(foe, 24);
      }
    }
    sound.play('heavenly-strike');
    notify(bolts > 3 ? '九霄雷音符诀 · 四道天雷齐落！' : '祭出九霄引雷符 · 天雷轰顶！', 2.1);
  } else if (['ward_talisman', 'foundation_pill', 'perfect_foundation_pill'].includes(id)) {
    const perfect = id === 'perfect_foundation_pill';
    const isFoundation = id !== 'ward_talisman';
    const duration = perfect ? 42 : isFoundation ? 30 : 15;
    pillShieldUntil = clock + duration;
    pillShieldRatio = perfect ? .4 : isFoundation ? .55 : .6;
    fx.relic(player, isFoundation ? 0xffe49e : 0xa5e8ff);
    sound.play('relic');
    notify(`${item.name} · ${duration} 秒护体`, 2.8);
  }
  refreshHud();
}

function openClosure(title, gains = []) {
  if (customRegion?.id === 'sect' || customRegion?.room || expedition) return;
  const [nextTitle] = computeSectLobbyGoal();
  const realmReady = Boolean(realm.available && realm.nextName);
  const realmLine = !realm.nextName
    ? '已臻化神至境，剑意圆满。'
    : realmReady
      ? `修为已满 · 可引动「${realm.nextName}」天劫！`
      : `距「${realm.nextName}」还差 ${Math.max(0, realm.requirement - realm.insight)} 点道行（${realm.insight}/${realm.requirement}）`;
  closureData = {
    title,
    gains,
    realmReady,
    realmLine,
    nextLine: `回青冥主峰建议：${nextTitle}`,
  };
  lastHudAt = -1;
}

function notifyQuestUpdates(updates) {
  for (const item of updates) {
    if (item.ready) {
      notify(`悬赏达成 · 「${item.title}」可回任务殿领灵石！`, 3.4);
      openClosure(`悬赏达成 · ${item.title}`, ['可回西侧任务殿领灵石与贡献']);
    }
  }
}

function grantKillLoot(enemy) {
  const isBoss = Boolean(enemy.large);
  economy.companionBond(isBoss ? 6 : 2);
  if (enemy.roadAmbusher) return;
  const anomaly = activeWorldAnomaly(Date.now(), { maxChapter: maxUnlockedStoryChapter() });
  const inAnomaly = anomaly.regionId === currentWorldRegionId();
  const outdoorBloodMoon = !expedition && customRegion?.id !== 'cave' && skyState.marketNight;
  let stones = isBoss ? 52 : 14;
  if (inAnomaly) stones += Math.round(anomaly.bonusStones * (isBoss ? 1 : 0.3));
  if (outdoorBloodMoon) stones = Math.round(stones * skyState.lootScale);
  const eqStoneScale = 1 + (equipment?.bonuses().stonePct ?? 0);
  const fortuneStoneScale = lifeSkills ? lifeSkills.bonuses().stoneScale : 1;
  const stoneBoost = (economy.bonuses().lootStoneScale ?? 1) * eqStoneScale * fortuneStoneScale * (clock < fortuneUntil ? 1.5 : 1);
  stones = Math.max(1, Math.round(stones * stoneBoost));
  if (treasures.equipped().id === 'soul_banner' && soulBannerStacks < 5) {
    soulBannerStacks += 1;
    applyCharacterStats();
  }
  const scattered = customRegion?.id === 'mist-reef' && !expedition && !isBoss;
  if (scattered) stoneDrops.put(enemy.actor.object.position, stones);
  else economy.addStones(stones);
  economy.addItem('monster_core', isBoss ? 2 : 1);
  if (isBoss) economy.addItem('cold_iron', inAnomaly ? 2 : 1);
  else if (inAnomaly && anomaly.bonusMaterial) economy.addItem(anomaly.bonusMaterial, 1);

  let droppedGear = null;
  if (isBoss || Math.random() < 0.28) {
    droppedGear = equipment.rollLoot(cultV2.view().rank, { boss: isBoss });
    applyCharacterStats();
    const dropPos = enemy.actor.object.position.clone().add(new THREE.Vector3(0, isBoss ? 3.9 : 2.4, 0));
    fx.label(dropPos, `掉落装备 · ${droppedGear.name}`, 0x8ef5d4, isBoss);
    notify(`获得装备「${droppedGear.name}」（按 O 装备/淬炼）`, 3.4);
  }

  const labelPos = enemy.actor.object.position.clone().add(new THREE.Vector3(0, isBoss ? 3.1 : 1.7, 0));
  fx.label(labelPos, scattered ? `散落 ${stones} 灵石` : `+${stones} 灵石`, 0xffe19c, isBoss);

  if (enemy.sectDuel) {
    customDuelActive = false;
    economy.addContribution(35);
    grantMerit(14);
    notifyQuestUpdates(questBoard.record('sect_duel', 1));
    notify(`宗门大比获胜！获 ${stones} 灵石、35 宗门贡献与 14 道行`, 4.0);
    if (customRegion?.id !== 'sect') openClosure('宗门切磋获胜', [`+${stones} 灵石`, '+35 宗门贡献', '+14 道行', ...(droppedGear ? [`装备：${droppedGear.name}`] : [])]);
    sound.play('victory');
    return;
  }
  notifyQuestUpdates(questBoard.record(isBoss ? 'kill_boss' : 'kill_any', 1));
  if (isBoss) notifyQuestUpdates(questBoard.record('gather_iron', inAnomaly ? 2 : 1));
  if (customRegion?.id === 'mist-sea' && enemy.mistBoss) {
    mistSea.markBossDefeated();
    customRegion.syncMistState(mistSea.view());
    speak('沉舟渡人·沧溟', '……我听见名字了。原来岸边的灯，真的亮到了雾海里。去舵台启封许先生留给你的名册吧。', 9);
    notify('沉舟渡人归寂 · 去舵台启封沉舟名册', 4.0);
    openClosure('沉舟渡人归寂', [`+${stones} 灵石`, ...(droppedGear ? [`装备：${droppedGear.name}`] : []), '启封舵台沉舟名册后可归宗']);
    sound.play('victory');
    return;
  }
  if (customRegion?.id === 'mist-reef' && isBoss) {
    grantMerit(16);
    notify(`斩落寒林妖王！获 ${stones} 灵石与寒铁精髓`, 3.6);
    openClosure('斩落寒林妖王', [`+${stones} 灵石`, '+16 道行', '寒铁精髓', ...(droppedGear ? [`装备：${droppedGear.name}`] : [])]);
    sound.play('victory');
  }
}

function reset(saved = null) {
  const fromCheckpoint = Boolean(saved);
  const startsInSect = !saved || saved.region === 'sect';
  const hasRelic = fromCheckpoint && saved.id !== 'sect-outbound';
  awardStoryMerit(saved?.id);
  clearCombat();
  if (customRegion) {
    regionLoader.unload();
    customRegion = null;
    storyRegionReturn = null;
    world.root.visible = true;
    scene.background.setHex(0x182b46);
  }
  storyStartAt = clock;
  storyDamageTaken = 0;
  dialogueQueue = [];
  storyRegionReturn = null;
  sectEntranceReturn = null;
  Object.assign(state, {
    maxHealth: cultivationStats.maxHealth, maxSpirit: cultivationStats.maxSpirit,
    health: cultivationStats.maxHealth, spirit: cultivationStats.maxSpirit,
    element: 'frost', relicUnlocked: hasRelic, relicReady: hasRelic, skillCooldown: 0, dashCooldown: 0,
    relicCooldown: 0, phase: saved?.phase ?? 'approach', screen: saved?.screen ?? 'play', dialogue: null, notice: '', boss: null,
    muted: sound.muted, lanternUsed: saved?.journal.includes(clues.lantern) ?? false,
    objective: '', objectiveDetail: '', zone: '寒灯山道', chapter: saved?.chapter ?? 1,
    checkpoint: fromCheckpoint, checkpointName: saved?.name ?? '', saveStatus: campaign.status, journal: saved?.journal ?? [], echoes: [false, false],
    ending: saved?.ending ?? null, warning: '', riftActive: false, counterReady: 0, guardReady: 0,
    route: saved?.route ?? null, tideLow: saved?.tideLow ?? false, tideLetter: saved?.tideLetter ?? false,
    tideReward: saved?.tideReward ?? false, tideWard: saved?.tideWard ?? false, tideGust: 0,
    training: saved?.training ?? null, trainingAvailable: hasRelic, sectGuide: saved ? saved.guide ?? null : 'arrival',
  });
  positionHero(saved?.x ?? -0.6, saved?.z ?? 8.2);
  enterOutdoorVisit(startsInSect ? 'sect' : currentWorldRegionId());
  lastHint = -100;
  windQuietUntil = clock + 1;
  windHitCooldown = 0;
  if (state.phase === 'complete') {
    const text = thirdEndingLine(state.ending);
    speak('曲终', text, 13);
    activeReport = buildStoryReport(3, state.ending, state.route, text);
  } else if (state.screen === 'chapter-end') {
    const text = secondEndingLine(state.ending);
    speak('尾声', text, 12);
    activeReport = buildStoryReport(2, state.ending, state.route, text);
  } else if (state.chapter === 3) {
    const line = saved.id === 'court' ? '潮声还在前方。再进潮生庭，这次我会听清两道落点。'
      : state.ending === 'rest' ? '旧灯留在山里，我仍看得见北路。海声里混着师父的剑鸣。'
      : '把阿芒给我的旧灯抬高些。海对岸有座观，灯火指着那里。';
    speak('无名剑修', line, 8);
  }
  else if (!startsInSect) speak('无名剑修', '风雪还困不住我。上次看见的那盏灯，在东北。', 7);
  updateGoal();
  worldPhase = state.phase;
  world.update(0, clock, worldPhase, state);
  if (state.chapter === 3) prepareTideKeeper();
  sound.setCoast(state.chapter === 3);
  sound.setPaused(state.screen !== 'play');
  music.setPaused(state.screen !== 'play');
  syncMusicMode();
  refreshHud();
  if (startsInSect) teleportToRegion('sect', { quiet: true });
}

function showDialogue(speaker, text, duration = 7) {
  state.dialogue = { speaker, text };
  dialogueExpiry = clock + duration;
  lastHudAt = -1;
}

function speak(speaker, text, duration) {
  dialogueQueue = [];
  showDialogue(speaker, text, duration);
}

function converse(first, ...others) {
  dialogueQueue = others;
  showDialogue(...first);
}

function advanceDialogue() {
  const line = dialogueQueue.shift();
  if (line) showDialogue(...line);
  else state.dialogue = null;
}

function remember(id) {
  const clue = clues[id];
  if (!state.journal.includes(clue)) state.journal.push(clue);
}

function notify(text, duration = 2.5) {
  state.notice = text;
  noticeExpiry = clock + duration;
  lastHudAt = -1;
}

function enemiesAlive() {
  return enemies.reduce((count, enemy) => count + Number(enemy.hp > 0), 0);
}

function beginExpedition(id, options = {}) {
  if (!expedition) {
    expeditionReturn = {
      state: { ...state, screen: expeditionBookReturn }, x: player.x, z: player.z,
      dialogueQueue: [...dialogueQueue], dialogueTime: dialogueExpiry - clock, noticeTime: noticeExpiry - clock,
    };
  }
  clearCombat();
  const mode = id === 'tower' && isChallengeMode(options.mode) ? options.mode : 'standard';
  towerDailyDate = id === 'tower' && options.dailyDate ? dailyDateKey(options.dailyDate) : null;
  towerDamageTaken = 0;
  Object.assign(state, {
    expeditionActive: true, expeditionResult: null, phase: 'expedition', counterReady: 0, guardReady: 0,
    skillCooldown: 0, dashCooldown: 0, relicCooldown: 0, dialogue: null, notice: '', tideWard: false, tideGust: 0,
  });
  if (id === 'tower') state.relicUnlocked = true;
  dialogueQueue = [];
  restorePlayer();
  if (id === 'tower' && mode === 'mortal') {
    state.maxHealth = 1;
    state.health = 1;
  }
  positionHero(0, expeditionOriginZ + 7);
  world.root.visible = false;
  if (customRegion) customRegion.root.visible = false;
  expeditionWorld.open(id);
  scene.background.copy(expeditionFog[id]);
  sound.setCoast(false);
  nextStarAt = clock + 3.5;
  const hooks = {
    spawn(kind, x, z, delay, enemyOptions) {
      const enemy = addEnemy(kind, x, expeditionOriginZ + z, delay, enemyOptions);
      if (enemy.large) boss = enemy;
    },
    recover() {
      if (mode !== 'mortal') state.health = Math.min(state.maxHealth, state.health + 26);
      state.spirit = state.maxSpirit;
      state.skillCooldown = 0;
    },
    signal(text) {
      notify(text, 3.6);
      sound.play('pass');
    },
    finish: finishExpedition,
    offer() {
      techniques.clear();
      setScreen('tower-draft');
      sound.play('pass');
    },
  };
  const seed = towerDailyDate ? dailySeedForDate(towerDailyDate) : crypto.getRandomValues(new Uint32Array(1))[0];
  expedition = id === 'tower' ? createSnowTower(seed, hooks) : createExpedition(id, hooks);
  if (id === 'tower') {
    expedition.run.mode = mode;
    expedition.run.dailyDate = towerDailyDate;
  }
  expedition.begin();
  syncMusicMode();
  setScreen('play');
  document.activeElement?.blur();
}

function finishExpedition(success, reason) {
  const { entry, run } = expedition;
  let detail = reason;
  let canReport = false;
  if (run.id === 'tower') {
    canReport = true;
    const noHit = towerDamageTaken === 0 && run.cleared > 0;
    const mode = run.mode || 'standard';
    const earned = cultivation.towerReward(run.cleared, run.elapsed, success);
    const insight = run.cleared > 0 ? grantMerit(run.cleared * (success ? 5 : 3), undefined, false) : 0;
    let dailySummary = '';
    if (run.dailyDate) {
      const dailyResult = dailyLedger.recordRun(run.dailyDate, { cleared: run.cleared, elapsed: run.elapsed, noHit, mode });
      dailySummary = dailyResult.recordSet ? ` 已刷新今日同种纪录（${run.dailyDate}）。` : ` 今日同种种子：${run.dailyDate}。`;
    }
    const modeNote = mode === 'mortal' ? ' 化凡一命' : '';
    const hitNote = noHit ? ' · 无伤' : '';
    if (earned.earned) detail += ` 获得 ${earned.earned} 灵砂${insight ? `、${insight} 道行` : ''} · 用时 ${earned.seconds} 秒${modeNote}${hitNote}${earned.recordSet ? ' · 新纪录' : ''}。`;
    else if (modeNote || hitNote) detail += `${modeNote}${hitNote}。`;
    detail += dailySummary;
    if (!earned.saved) detail += ' 当前浏览器只保留本次会话的奖励。';
    const build = expedition.draft().build;
    activeReport = {
      kind: run.dailyDate ? 'daily' : 'tower',
      headline: run.dailyDate ? `每日同种问道塔 · 清至 ${run.cleared} 层` : `青冥问道塔 · 清至 ${run.cleared} 层`,
      realmName: realm.name,
      cleared: run.cleared,
      elapsed: run.elapsed,
      noHit,
      mode,
      dailyDate: run.dailyDate,
      preciseBells,
      executions,
      build,
      summary: detail,
      url: location.href,
      recordedAt: new Date().toLocaleString('zh-CN'),
    };
  } else if (success) {
    const earned = cultivation.reward(run.id, run.elapsed, run.cache ? mirrorCache.bonus : 0);
    const meritTable = { trial: [16, 6], mirror: [22, 8], star: [28, 10] };
    const [firstMerit, repeatMerit] = meritTable[run.id] ?? [10, 4];
    const insight = grantMerit(earned.first ? firstMerit : repeatMerit, undefined, false);
    detail = `${earned.first ? '首通' : '重游'}获得 ${earned.earned} 灵砂${insight ? `、${insight} 道行` : ''} · 本次用时 ${earned.seconds} 秒${earned.recordSet ? ' · 最佳纪录' : ''}。`
      + (run.cache ? ` 已含行者遗匣的 ${mirrorCache.bonus} 灵砂。` : '')
      + (earned.saved ? '' : ' 当前浏览器只保留本次会话的奖励。');
  }
  const result = run.id === 'tower' ? `${success ? '收剑' : '止步'} · 清至 ${run.cleared} 层` : success ? '通关' : '试炼中断';
  const titlePrefix = run.dailyDate ? `每日雪塔（${run.dailyDate}）` : entry.name;
  state.expeditionResult = { title: `${titlePrefix} · ${result}`, detail, success, canReport };
  setScreen('expedition-end');
  sound.play(success ? 'victory' : 'defeat');
}

function beginBreakthrough() {
  const rank = realms.begin();
  if (!rank) return;
  if (!expedition) {
    expeditionReturn = {
      state: { ...state, screen: expeditionBookReturn }, x: player.x, z: player.z,
      dialogueQueue: [...dialogueQueue], dialogueTime: dialogueExpiry - clock, noticeTime: noticeExpiry - clock,
    };
  }
  clearCombat();
  realm = realms.view();
  Object.assign(state, {
    expeditionActive: true, expeditionResult: null, phase: 'breakthrough', counterReady: 0, guardReady: 0,
    skillCooldown: 0, dashCooldown: 0, relicCooldown: 0, dialogue: null, notice: '', tideWard: false, tideGust: 0,
  });
  dialogueQueue = [];
  restorePlayer();
  positionHero(0, expeditionOriginZ + 4);
  world.root.visible = false;
  if (customRegion) customRegion.root.visible = false;
  expeditionWorld.open('breakthrough');
  scene.background.copy(expeditionFog.breakthrough);
  sound.setCoast(false);
  expedition = createHeavenlyTrial(rank, {
    position: () => ({ x: player.x, z: player.z - expeditionOriginZ }),
    warn(impact) {
      const marker = fx.telegraph(0xb290ff);
      const worldPos = new THREE.Vector3(impact.x, 0, expeditionOriginZ + impact.z);
      marker.show(worldPos, impact.radius, 0);
      heavenlyMarks.set(impact.id, { marker, impact, started: expedition.run.elapsed, worldPos });
      sound.play('heavenly-warn');
    },
    strike(impact) {
      const record = heavenlyMarks.get(impact.id);
      const worldPos = record?.worldPos ?? new THREE.Vector3(impact.x, 0, expeditionOriginZ + impact.z);
      if (record) {
        record.marker.hide();
        heavenlyMarks.delete(impact.id);
      }
      fx.reaction?.(worldPos, 'judgment', impact.radius * 1.15);
      fx.enemyStrike(worldPos, impact.radius, 0xb290ff, true);
      sound.play('heavenly-strike');
      trauma = Math.min(.84, trauma + .32);
      const touches = player.distanceTo(worldPos) < impact.radius + 0.21;
      if (!perfectSpent && isPerfectEvade(dashAge, dashOrigin, worldPos, impact.radius, touches)) {
        perfectSpent = true;
        state.spirit = Math.min(state.maxSpirit, state.spirit + 15);
        fx.charge(player, 0xffe3a4);
        sound.play('perfect');
        notify('身法避劫 · 气机流转', 1.45);
      } else if (touches) {
        damageHero(impact.damage, worldPos);
      }
    },
    signal(text) {
      notify(text, 3.6);
      sound.play('pass');
    },
    finish: finishBreakthrough,
  });
  expedition.begin();
  syncMusicMode();
  setScreen('play');
  document.activeElement?.blur();
}

function finishBreakthrough(success, reason) {
  const { entry } = expedition;
  for (const { marker } of heavenlyMarks.values()) marker.hide();
  heavenlyMarks.clear();
  const promoted = realms.finish(success);
  realm = realms.view();
  if (promoted) {
    applyCharacterStats();
    restorePlayer();
    fx.relic(player, 0xffe4a8);
    fx.reaction?.(player, 'swords', 4.2);
    impactBeat = { kind: 'breakthrough', point: player.clone(), remaining: .64 };
    game.dataset.impact = 'breakthrough';
    sound.play('breakthrough');
  } else {
    sound.play('defeat');
  }
  const detail = promoted
    ? `${reason} 气血上限 ${cultivationStats.maxHealth}，灵力上限 ${cultivationStats.maxSpirit}，飞剑与剑光已进阶。`
    : reason;
  state.expeditionResult = {
    title: promoted ? `破境成功 · ${realm.name}境` : `${entry.name} · 渡劫未成`,
    detail,
    success: promoted,
    noRetry: promoted,
  };
  setScreen('expedition-end');
}

function updateHeavenlyMarks() {
  if (expedition?.run.id !== 'breakthrough') return;
  for (const { marker, impact, started, worldPos } of heavenlyMarks.values()) {
    const progress = clamp((expedition.run.elapsed - started) / impact.lead, 0, 1);
    marker.show(worldPos, impact.radius, progress);
  }
}

function returnFromExpedition() {
  if (expedition?.run.id === 'breakthrough' && expedition.run.stage === 'thunder') {
    realms.finish(false);
    realm = realms.view();
  }
  const previous = expeditionReturn;
  clearCombat();
  expeditionWorld.close();
  if (customRegion) {
    customRegion.root.visible = true;
    scene.background.setHex(customRegion.fogColor);
  } else {
    world.root.visible = true;
    scene.background.setHex(0x182b46);
  }
  expedition = expeditionReturn = null;
  Object.assign(state, previous.state, { expeditionActive: false, expeditionResult: null, muted: sound.muted });
  dialogueQueue = previous.dialogueQueue;
  dialogueExpiry = clock + previous.dialogueTime;
  noticeExpiry = clock + previous.noticeTime;
  positionHero(previous.x, previous.z);
  enterOutdoorVisit(currentWorldRegionId());
  sound.setCoast(state.chapter === 3);
  updateGoal();
  syncMusicMode();
  setScreen(previous.state.screen);
}

function updateFallingStar() {
  if (expedition.run.id !== 'star') return;
  if (!fallingStar && clock >= nextStarAt) {
    fallingStar = { marker: fx.telegraph(0xffbd73), point: new THREE.Vector3(), impact: clock };
  }
  if (!fallingStar) return;
  const { marker, point } = fallingStar;
  if (clock >= nextStarAt) {
    point.copy(player);
    fallingStar.impact = clock + 1.05;
    fallingStar.active = true;
    nextStarAt = clock + (expedition.run.engaged ? 5.8 : 3.6);
    sound.play('warning');
  }
  const remaining = fallingStar.impact - clock;
  if (remaining > 0) marker.show(point, 1.85, 1 - remaining / 1.05);
  else if (fallingStar.active) {
    fallingStar.active = false;
    marker.hide();
    fx.enemyStrike(point, 1.85, 0xe3a3ff, true);
    fx.burst(point, 0xffca91, 31, 3.8);
    sound.play('slam');
    if (player.distanceToSquared(point) < 2.06 ** 2) damageHero(14, point);
  }
}

function updateGoal() {
  const remaining = enemiesAlive();
  if (expedition) {
    [state.objective, state.objectiveDetail] = expedition.objective(remaining);
    state.enemiesLeft = remaining;
    return;
  }
  const contest = wildVisit?.view().contest;
  if (contest && ['fight', 'cache'].includes(contest.stage)) {
    state.objective = `${contest.name} · 余 ${Math.ceil(contest.remaining)} 秒`;
    state.objectiveDetail = contest.stage === 'fight' ? '赶走正在争抢珍材的妖物。' : '清场之后尽快靠近珍材收取。';
    state.enemiesLeft = remaining;
    return;
  }
  if (customRegion) {
    if (customRegion.id === 'sect') {
      [state.objective, state.objectiveDetail] = remaining > 0
        ? ['宗门演武大比', '击败演武台上的同门剑修，赢取灵石与宗门贡献。']
        : computeSectLobbyGoal();
    } else if (customRegion.room) {
      [state.objective, state.objectiveDetail] = customRegion.id === 'sect-room-duel' && remaining > 0 && !enemies.some((enemy) => enemy.dummy && enemy.hp > 0)
        ? ['宗门演武大比', '在演武场击败同门剑修，赢取灵石与宗门贡献。']
        : [customRegion.name, customRegion.room.guide];
    } else if (customRegion.id === 'own-sect') {
      [state.objective, state.objectiveDetail] = [
        `${ownSect.name()} · 自建山门`,
        '中央聚灵主脉可收灵石与矿草，北殿建设四殿与委派弟子，东阁切换本命法宝与灵丹。',
      ];
    } else if (customRegion.id === 'market') {
      [state.objective, state.objectiveDetail] = ['云津坊市 · 仙家集市', '北端云津仙楼可开拍；西街售材，东街炼丹铸剑。'];
    } else if (customRegion.id === 'cave') {
      [state.objective, state.objectiveDetail] = ['九曲洞府', '西侧灵田种药，东侧真火炉炼丹。向北可打坐、疏通灵脉并查看随身法宝。'];
    } else if (customRegion.id === 'alchemy-sect') {
      [state.objective, state.objectiveDetail] = remaining > 0
        ? ['丹火台切磋', '击败丹霞护法炎璃，赢取灵石与宗门贡献。']
        : ['丹霞赤焰谷 · 丹火宗门', '西拜赤阳长老可改投丹火流（炼丹多成1枚、玄火+18%），东借真火炼丹，北登丹火台切磋。'];
    } else if (customRegion.id === 'thunder-sect') {
      [state.objective, state.objectiveDetail] = remaining > 0
        ? ['九霄雷台切磋', '击败九霄雷使青霄，赢取灵石与宗门贡献。']
        : ['九霄雷音阁 · 雷符宗门', '西拜玄霆阁主可改投雷符流（引雷符+1雷+25%伤、惊雷+18%），东进天符秘库，北登雷台切磋。'];
    } else if (customRegion.id === 'black-road') {
      [state.objective, state.objectiveDetail] = remaining > 0 ? ['断雪古道 · 半路截杀', '对付墨无归和他的血符纸傀，留意两道落印。']
        : economy.roadAmbush() === 'loot' ? ['拾取墨无归的储物袋', '搜取北边雪道上的灵石和丹符，再前往寒霜妖林。']
          : ['穿过断雪古道', '前往北端崖门，继续向寒霜妖林进发。'];
    } else if (customRegion.id === 'mist-sea') {
      const mView = mistSea.view();
      [state.objective, state.objectiveDetail] = remaining > 0 && boss?.mistBoss
        ? ['照见沉舟渡人 · 沧溟', '听清两道潮落，以镇魂铃破势并斩断迷雾执念。']
        : !mView.iceBridge
          ? ['第四章 · 沉舟雾海', '以寒霜术法（E）冻浪造冰桥，或按住 Shift 踏剑飞渡海沟，点亮三座古礁残灯。']
          : !mView.allLit
            ? [`点亮雾海礁灯 (${mView.litCount}/${mView.totalBeacons})`, '逐一点亮西礁、东礁与沉舟桅灯，驱散迷雾唤出渡人。']
            : !mView.bossDefeated
              ? ['登上沉舟舵台', '三灯齐明，前往北端残船摇铃唤出沉舟渡人沧溟。']
              : ['启封沉舟名册', '在沉舟舵台阅读许青砚留下的海上残信。'];
    } else if (customRegion.id === 'mist-reef') {
      [state.objective, state.objectiveDetail] = remaining > 0
        ? ['寒霜妖林 · 猎妖采药', `林中尚有 ${remaining} 只妖物。击杀掉灵石与内丹，两侧可采寒霜灵草与寒铁矿脉。`]
        : ['寒霜妖林 · 妖王古坛', '林间巡逻妖物已清，可前往北端妖王古坛挑战妖王，或继续采集灵材。'];
    }
    state.enemiesLeft = remaining;
    lastHudAt = -1;
    return;
  }
  const objectives = {
    approach: ['调查镇妖祭坛', '沿灯火走到祭坛前，调查师父留下的线索。'],
    trial: ['清剿破封妖物', `尚有 ${remaining} 只妖物 · 霜魈畏火，烬魈畏霜。`],
    aftermath: state.relicUnlocked
      ? ['深入北面的镇妖阵', '可先到东侧听雪灯恢复体力，镇魂铃能打断蓄势。']
      : ['拾取镇魂铃', '回到祭坛中心拾取镇魂铃，之后可用它打断石傀的蓄势。'],
    boss: ['击败守印石傀', '留意地面预警，以雷克石，摇铃可断其蓄势。'],
    return: state.sectGuide ? ['开启山门，带回裴照的线索', '向北走到山门，开门后回青冥剑宗复命。']
      : ['开启山门', '向北经过石傀倒下的位置，调查山门。'],
    'sect-report': ['返回青冥剑宗交线索', '从山门返回宗门，把石傀提到的裴照和雪驿告诉接引弟子。'],
  };
  [state.objective, state.objectiveDetail] = state.chapter === 3
    ? tide.objective(remaining)
    : objectives[state.phase] ?? northernObjective(state.phase, state.echoes, remaining);
  state.enemiesLeft = remaining;
  lastHudAt = -1;
}

function activeLandmark() {
  if (expedition) {
    const point = expedition.landmark();
    return point ? expeditionTarget.set(point.x, 0, expeditionOriginZ + point.z) : null;
  }
  if (customRegion) {
    const list = customInteractions();
    if (customRegion.room) return null;
    if (customRegion.id === 'sect' && !enemiesAlive()) {
      const targetId = computeSectLobbyGoal()[2];
      const objective = list.find((item) => item.id === targetId);
      if (objective) return expeditionTarget.set(objective.x, 0, objective.z);
    }
    const nearest = list
      .map((item) => ({ item, d2: (item.x - player.x) ** 2 + (item.z - player.z) ** 2 }))
      .sort((a, b) => a.d2 - b.d2)[0]?.item;
    return nearest ? expeditionTarget.set(nearest.x, 0, nearest.z) : null;
  }
  const encounter = wildVisit?.nodes().find((item) => Math.hypot(item.x - player.x, item.z - player.z) < 4.1);
  if (encounter) return expeditionTarget.set(encounter.x, groundHeight(encounter.x, encounter.z), encounter.z);
  if (state.chapter === 3) return tide.landmark(player);
  if (state.phase === 'approach' || (state.phase === 'aftermath' && !state.relicUnlocked)) return shrine;
  if (state.phase === 'aftermath') return circle;
  if (['return', 'sect-report'].includes(state.phase)) return gate;
  if (state.phase === 'crossing') return station;
  if (state.phase === 'echoes') return echoSites
    .filter((site, index) => !state.echoes[index])
    .sort((a, b) => player.distanceToSquared(a.point) - player.distanceToSquared(b.point))[0]?.point ?? null;
  if (state.phase === 'rift' && state.enemiesLeft === 0) return northArena;
  if (state.phase === 'resolve') return finalLamps.find((lamp) => lamp.point.x * player.x >= 0)?.point ?? finalLamps[0].point;
  return null;
}

function promptAtPlayer() {
  if (state.screen !== 'play') return null;
  if (expedition) {
    if (expedition.run.id === 'mirror' && !expedition.run.cache
        && Math.hypot(player.x - mirrorCache.x, player.z - expeditionOriginZ - mirrorCache.z) < 1.85) {
      return { id: 'expedition-cache', text: `拾取${mirrorCache.name}` };
    }
    const point = activeLandmark();
    const text = point && player.distanceToSquared(point) < 2.6 ** 2 && expedition.prompt(enemiesAlive());
    return text ? { id: `expedition-${expedition.run.stage}-${text}`, text } : null;
  }
  if (customRegion) {
    const list = customInteractions();
    const found = (state.lobby && customRegion.id === 'sect') || customRegion.room
      ? nearestSectInteraction(list, player.x, player.z)
      : list.find((item) => Math.hypot(player.x - item.x, player.z - item.z) < item.radius);
    return found ? { ...found, text: customRegion.room ? sectRoomPrompt(found) : found.label } : null;
  }
  const encounter = wildVisit?.nodes().find((item) => Math.hypot(item.x - player.x, item.z - player.z) < item.radius);
  if (encounter) return { id: encounter.id, text: encounter.label };
  if (state.chapter === 3) return tide.prompt(player);
  if (state.phase === 'approach' && player.distanceTo(shrine) < 4.25) return { id: 'shrine', text: '调查镇妖祭坛' };
  if (state.phase === 'aftermath' && !state.relicUnlocked && player.distanceTo(shrine) < 4.25) return { id: 'relic', text: '拾取镇魂铃' };
  if (!state.lanternUsed && ['aftermath', 'return'].includes(state.phase) && player.distanceTo(lantern) < 2.55) return { id: 'lantern', text: '点亮听雪灯' };
  if (state.phase === 'aftermath' && state.relicUnlocked && player.distanceTo(circle) < 3.6) return { id: 'circle', text: '进入镇妖阵' };
  if (state.phase === 'return' && player.distanceTo(gate) < 3.4) return { id: 'gate', text: state.sectGuide ? '开启山门并回宗门' : '开启山门' };
  if (state.phase === 'sect-report' && player.distanceTo(gate) < 3.4) return { id: 'sect-return', text: '回青冥剑宗交线索' };
  if (state.phase === 'crossing' && player.distanceTo(station) < 2.7) return { id: 'station', text: '和雪驿的阿芒交谈' };
  if (state.chapter === 2 && !state.journal.includes(clues.note) && player.distanceTo(trailNote) < 2.5) return { id: 'note', text: '查看雪地里的旧行记' };
  if (state.phase === 'echoes' && state.journal.includes(clues.note) && !state.journal.includes(clues.promise)
      && player.distanceTo(station) < 2.7) return { id: 'promise', text: '把旧行记带给阿芒' };
  if (state.phase === 'echoes') {
    const ready = echoSites.find((site, index) => !state.echoes[index] && player.distanceTo(site.point) < 2.7);
    if (ready) return { id: ready.id, text: `调查${ready.name}` };
  }
  if (state.phase === 'rift' && state.enemiesLeft === 0 && player.distanceTo(northArena) < 3.6) return { id: 'north-arena', text: '摇铃唤回执灯人' };
  if (state.phase === 'resolve') {
    const nearby = finalLamps.find((lamp) => player.distanceTo(lamp.point) < 2.9);
    if (nearby) return nearby;
  }
  return null;
}

function claimSectQuest(id) {
  const res = questBoard.claim(id);
  if (!res.ok) return { ok: false, message: res.error };
  const { stones = 0, contribution = 0, insight = 0, item } = res.reward;
  if (stones) economy.addStones(stones);
  if (contribution) economy.addContribution(contribution);
  if (insight) grantMerit(insight);
  if (item) economy.addItem(item.id, item.count);
  sound.play('victory');
  return { ok: true, message: `悬赏结案！获得 ${stones} 灵石、${contribution} 贡献${insight ? `、${insight} 道行` : ''}。` };
}

function sectRoomPrompt(station) {
  if (station.questId) {
    const quest = questBoard.view().find(({ id }) => id === station.questId);
    const verb = { available: '接取', active: '查看', ready: '交付', done: '查看' }[quest?.status] ?? '查看';
    return `${verb} · ${station.name}`;
  }
  if (station.action === 'cultivate-stone') return `吐纳 · ${cultV2.view(.75).stoneCost} 灵石`;
  return station.label;
}

function interactSectRoom(station) {
  if (station.id === 'sect-room-exit') {
    teleportToRegion('sect');
    return true;
  }
  if (station.questId) {
    const quest = questBoard.view().find(({ id }) => id === station.questId);
    if (!quest) return true;
    if (quest.status === 'available') {
      const res = questBoard.accept(quest.id);
      if (res.ok) speak(station.name, `已接取悬赏。${quest.summary}`, 6);
      else notify(res.error, 2.8);
    } else if (quest.status === 'ready') {
      notify(claimSectQuest(quest.id).message, 3.7);
    } else {
      speak(station.name, quest.status === 'done' ? '这份委托已经结案。' : `${quest.summary} 当前进度 ${quest.progress}/${quest.target}。`, 6);
    }
    return true;
  }
  if (station.action) {
    sectOrderNotice = '';
    handleSectOverlayAction(station.action);
    if (sectOrderNotice) notify(sectOrderNotice, 3.2);
    return true;
  }
  if (station.description) {
    const point = new THREE.Vector3(station.x, groundHeight(station.x, station.z), station.z);
    switch (station.effect) {
      case 'chime':
        sound.play('tide-bell');
        fx.relic(point, 0xffd58a);
        break;
      case 'water':
        fx.charge(point, 0x95edf3);
        break;
      case 'stars':
        fx.relic(point, 0xc6e7ff);
        break;
      case 'animal':
        fx.burst(point.setY(.5), 0xffe3a0, 10, 1.1);
        break;
    }
    speak(station.name, station.description, 5.4);
    return true;
  }
  return false;
}

function interactCustomRegion(nearby) {
  const id = nearby.use ?? nearby.id;
  if (nearby.linkRegion) {
    teleportToRegion(nearby.linkRegion, { viaSectEntrance: nearby.id });
    return;
  }
  if (customRegion.room && interactSectRoom(nearby)) return;
  if (id === 'sect-guide') {
    if (state.sectGuide === 'arrival') {
      state.sectGuide = 'outbound';
      saveCheckpoint('sect-outbound');
      speak(sectGuideSpeaker, '许师叔的传音在寒灯山断了，只剩一句「先念他们的名字」。从南边的传送阵过去，循灯火查查镇妖祭坛。', 12);
    } else if (state.sectGuide === 'report') {
      state.sectGuide = 'north';
      state.phase = 'crossing';
      state.chapter = 2;
      saveCheckpoint('sect-north');
      speak(sectGuideSpeaker, '裴照是守雪驿的人，阿芒还在等他。传送阵能送你到山门外，往东北找有窗灯的雪驿，把镇魂铃给她看看。', 12);
      notify('线索已交 · 雪驿可以前往', 3.8);
      sound.play('pass');
    } else {
      const [goalTitle, goalDesc] = computeSectLobbyGoal();
      const econ = economy.view();
      const progressNote = mistSea.view().cleared
        ? '沉舟雾海的残信已启封，师兄姐们都在传你的名号。'
        : state.phase === 'complete'
          ? '潮生观一行风波已定，听说东北沉舟雾海近来异动频生。'
          : `你如今已是${realm.name}境的${econ.faction.name}${econ.rank.name}。`;
      speak(sectGuideSpeaker, `${progressNote}眼下最要紧的是「${goalTitle}」——${goalDesc}`, 9.5);
    }
    updateGoal();
    return;
  }
  if (id === 'sect-notice') {
    const anomaly = activeWorldAnomaly(Date.now(), { maxChapter: maxUnlockedStoryChapter() });
    const mins = Math.floor(skyState.remainingMs / 60000);
    const secs = String(Math.floor((skyState.remainingMs % 60000) / 1000)).padStart(2, '0');
    const readyQuests = questBoard.view().filter((q) => q.status === 'ready').length;
    const todayRec = dailyLedger.today().record;
    const towerLine = todayRec.bestFloor > 0 ? `今日雪塔最高 ${todayRec.bestFloor} 层` : '今日雪塔尚未登榜';
    speak('青冥宗门告示', `【天象】${skyState.label}（余 ${mins}:${secs}）${skyState.marketNight ? ' · 血月夜拍正开！' : ''}。【山海异象】${anomaly.title}。【战绩】${towerLine}${readyQuests ? ` · 任务殿有 ${readyQuests} 单悬赏待领赏` : ''}。`, 10);
    return;
  }
  if (id === 'sect-tower') {
    expeditionBookReturn = 'play';
    beginExpedition('tower', { mode: towerMode });
    return;
  }
  if (id === 'sect-market') {
    teleportToRegion('market');
    return;
  }
  if (id === 'sect-portal' && ['outbound', 'north'].includes(state.sectGuide)) {
    const region = state.sectGuide === 'north' ? 'north-snow' : 'cold-mountain';
    state.dialogue = null;
    dialogueQueue = [];
    teleportToRegion(region);
    return;
  }
  if (id === 'own-sect-hall' || id === 'own-sect-garden') {
    openSectOrder('own-sect');
    return;
  }
  if (id === 'own-sect-treasury') {
    openSectOrder('treasures');
    return;
  }
  if (id === 'own-sect-vein') {
    collectOwnSectProduction();
    return;
  }
  if (id.startsWith('cave-plot:')) { enterCavePanel(id.split(':')[1]); return; }
  if (id === 'cave-meditate') { enterCavePanel('vein'); return; }
  if (id === 'cave-inspect') {
    speak('法宝陈列', `剑架安放着${economy.view().sword.name}，主线所获的镇魂铃、故灯与澄潮镜会陆续归位。`, 7);
    return;
  }
  if (id === 'market-auction') { openAuction(); return; }
  if (id === 'ambush-loot') {
    if (economy.claimAmbushBag()) {
      customRegion.setAmbushStage('cleared');
      fx.relic(player, 0xffb974);
      sound.play('victory');
      notify('取得墨无归储物袋 · 176 灵石、回春丹 ×2、聚灵丹、引雷符', 4.7);
      openClosure('缴获截道储物袋', ['+176 灵石', '回春丹 ×2', '聚灵丹 & 引雷符']);
      updateGoal();
    }
    return;
  }
  if (id === 'ambush-continue') { teleportToRegion('mist-reef'); return; }
  if (id === 'wilds-companion') {
    if (economy.rescueFox()) {
      syncCompanion();
      speak('踏雪灵狐', '小狐狸吞下回春丹，把素白的尾尖递到你掌心。它循着剑上的霜息跟了上来。', 6);
      fx.relic(player, 0x98efff);
      sound.play('pass');
      notify('结契 · 踏雪灵狐。按 P 或点伴灵谱可查看。', 3.6);
    } else notify('幼狐伤得不轻。给它一颗回春丹，便可结契同行。', 2.8);
    refreshHud();
    return;
  }
  if (id.endsWith('-portal')) {
    selectedMapRegion = currentWorldRegionId();
    worldPanelReturn = 'play';
    setScreen('world-map');
    return;
  }
  if (id === 'sect-quests') {
    panelNotice = '';
    worldPanelReturn = 'play';
    setScreen('quests');
    return;
  }
  if (id === 'mist-pier-hint') {
    speak('寒浪海沟', '海浪刺骨。切换「寒霜」朝海沟施放灵诀（E）即可冻浪成桥，也可按住 Shift 踏剑直接飞渡！', 7);
    return;
  }
  if (id.startsWith('mist-beacon:')) {
    const res = mistSea.lightBeacon(id.slice('mist-beacon:'.length));
    if (!res) return;
    customRegion.syncMistState(mistSea.view());
    fx.relic(new THREE.Vector3(res.beacon.x, 0.2, res.beacon.z), 0xffd796);
    sound.play('tide-bell');
    speak(res.beacon.name, res.beacon.line, 7.5);
    notify(res.allLit ? '三座雾海礁灯齐明 · 迷雾散尽！' : `已点亮${res.beacon.name}（${res.litCount}/3）`, 3.4);
    updateGoal();
    return;
  }
  if (id === 'mist-boss') {
    if (enemiesAlive() > 0) return;
    restorePlayer();
    boss = addEnemy('tideboss', 0, -19.2, 0.9, { name: '沉舟渡人·沧溟', hp: 335, damage: 24, mistBoss: true });
    speak('沉舟渡人·沧溟', '这片雾海留了三艘没有靠岸的船。你若能接住我的潮声，我就把许青砚留下的名册还你。', 8);
    fx.relic(boss.actor.object.position, 0x8de8df);
    sound.play('tide-foe');
    syncMusicMode();
    updateGoal();
    return;
  }
  if (id === 'mist-ledger') {
    const claimed = mistSea.claimLedger();
    if (!claimed.ok) {
      notify(claimed.error, 2.4);
      return;
    }
    economy.addStones(claimed.reward.stones);
    economy.addItem('cold_iron', claimed.reward.iron);
    grantMerit(claimed.reward.insight);
    fx.relic(player, 0xffe4a8);
    sound.play('breakthrough');
    speak('许青砚 · 海上残信', claimed.epilogue, 11);
    notify(`沉舟雾海圆满！获 ${claimed.reward.stones} 灵石、${claimed.reward.insight} 道行、寒铁精髓 ×${claimed.reward.iron}`, 4.5);
    refreshHud();
    return;
  }
  if (['sect-rejoin', 'alchemy-join', 'thunder-join'].includes(id)) {
    const targetFaction = id === 'alchemy-join' ? 'crimson_alchemy' : id === 'thunder-join' ? 'nine_thunder' : 'snow_sword';
    const joined = economy.joinFaction(targetFaction);
    if (!joined.ok) {
      speak(economy.view().faction.name, joined.error, 5.5);
      return;
    }
    applyCharacterStats();
    fx.relic(player, targetFaction === 'crimson_alchemy' ? 0xffa66b : targetFaction === 'nine_thunder' ? 0xcfb8ff : 0x9de6ff);
    sound.play('breakthrough');
    speak(joined.faction.name, `已收下拜师贴（${joined.cost} 灵石）。即日起你为「${joined.faction.name}」门人：${joined.faction.summary}`, 8);
    notify(`拜入${joined.faction.name} · ${joined.faction.style}`, 3.8);
    refreshHud();
    return;
  }
  if (id === 'alchemy-duel' || id === 'thunder-duel') {
    if (enemiesAlive() > 0) return;
    customDuelActive = true;
    const isAlchemy = id === 'alchemy-duel';
    const name = isAlchemy ? '丹霞护法·炎璃' : '九霄雷使·青霄';
    state.relicUnlocked = true;
    restorePlayer();
    boss = addEnemy('warden', 0, -2.6, 0.7, { name, hp: 235, damage: 20, sectDuel: true });
    speak(name, isAlchemy ? '试试我丹霞谷的赤焰真火！' : '接得住九霄惊雷，便算过关！', 6);
    fx.relic(boss.actor.object.position, isAlchemy ? 0xff9b66 : 0xcfb8ff);
    sound.play('pass');
    syncMusicMode();
    updateGoal();
    return;
  }
  if (['sect-pavilion', 'market-merchant', 'market-alchemy', 'cave-forge', 'alchemy-furnace', 'thunder-pavilion'].includes(id)) {
    panelNotice = '';
    pavilionInMarket = id.startsWith('market-');
    pavilionTab = nearby.tab ?? (['market-alchemy', 'cave-forge', 'alchemy-furnace'].includes(id) ? 'forge' : 'shop');
    worldPanelReturn = 'play';
    setScreen('pavilion');
    return;
  }
  if (id === 'sect-duel') {
    startSectDuel(nearby.foeSpawn);
    return;
  }
  if (id === 'sect-dummy') {
    const existing = enemies.find((e) => e.dummy && e.hp > 0);
    if (existing) {
      clearCombat(false);
      notify('已收起演武台试招木桩，广场重归宁静。', 2.4);
      refreshHud();
      return;
    }
    if (enemiesAlive() > 0) return;
    restorePlayer();
    const [x, z] = nearby.foeSpawn ?? [1.9, -12.6];
    const dummy = addEnemy('sentinel', x, z, 0, {
      name: '机关试招木桩',
      hp: 999,
      damage: 0,
      dummy: true,
      dummyHits: 0,
      dummyTotal: 0,
      dummyStartAt: 0,
      dummyLastHitAt: 0,
    });
    dummy.poise = 100;
    dummy.maxPoise = 100;
    fx.relic(dummy.actor.object.position, 0xffdf9a);
    sound.play('interact');
    notify('机关试招木桩已立起！可自由测试剑招、五行反应与本命法宝（走下演武台或再按 F 收起）。', 4.0);
    refreshHud();
    return;
  }
  if (id === 'sect-cultivate') {
    fx.charge(player, 0x9ef5dc);
    sound.play('interact');
    openSectOrder('cultivation');
    return;
  }
  if (id === 'sect-forge') {
    sound.play('interact');
    openSectOrder('treasures');
    return;
  }
  if (id === 'sect-order-pillar') {
    sound.play('interact');
    openSectOrder(nearby.orderTab ?? (ownSect.isFounded() ? 'own-sect' : 'identity'));
    return;
  }
  if (id === 'sect-fortune' || id === 'sect-alchemy-mini' || id === 'sect-fishing' || id === 'sect-trader' || id === 'market-trader') {
    sound.play('interact');
    lifeSubTab = id === 'sect-fortune' ? 'fortune'
      : id === 'sect-alchemy-mini' ? 'alchemy'
        : id === 'sect-fishing' ? 'fishing' : 'market';
    openSectOrder('life');
    return;
  }
  if (id === 'market-rumor') {
    const anomaly = activeWorldAnomaly(Date.now(), { maxChapter: maxUnlockedStoryChapter() });
    const targetName = getRegion(anomaly.regionId)?.name || '寒霜妖林';
    speak('黑市奇人', `方才有人传音，${targetName}正逢「${anomaly.title}」——${anomaly.detail} 至于许青砚长老的踪迹，听闻北边海口还有旧镜未熄。`, 9);
    return;
  }
  if (id.startsWith('wilds-herb-') || id.startsWith('wilds-iron-')) {
    const node = customRegion.harvest?.(id);
    if (!node) return;
    if (node.kind === 'herb') {
      economy.addItem('frost_herb', 1);
      const seed = id.endsWith('-2') || id.endsWith('-4') ? 'ember_seed' : 'frost_seed';
      economy.addItem(seed);
      economy.addStones(8);
      fx.burst(new THREE.Vector3(node.x, 0.7, node.z), 0x8ef5d8, 18, 2.2);
      notify(`采得寒霜灵草、${itemCatalog[seed].name}、灵石 +8`, 2.0);
      notifyQuestUpdates(questBoard.record('gather_herb', 1));
    } else {
      economy.addItem('cold_iron', 1);
      economy.addItem('thunder_seed');
      economy.addStones(16);
      fx.burst(new THREE.Vector3(node.x, 0.7, node.z), 0x9ecbff, 22, 2.6);
      sound.play('break');
      notify('采得寒铁精髓、紫雷藤种、灵石 +16', 2.2);
      notifyQuestUpdates(questBoard.record('gather_iron', 1));
    }
    refreshHud();
    return;
  }
  if (id === 'wilds-boss') {
    const anomaly = activeWorldAnomaly(Date.now(), { maxChapter: maxUnlockedStoryChapter() });
    const boosted = anomaly.regionId === 'mist-reef';
    boss = addEnemy('boss', 0, -17.5, 0.8, {
      name: boosted ? '异象妖王·玄冰石魔' : '寒林石妖王',
      hp: boosted ? 290 : 230,
      damage: boosted ? 24 : 20,
    });
    speak(boss.actor.object.name, '擅闯古林灵脉者，留下灵石与性命！', 6);
    fx.relic(boss.actor.object.position, 0xffa685);
    sound.play('warning');
    syncMusicMode();
    updateGoal();
  }
}

function interact() {
  if (state.dialogue?.speaker === sectGuideSpeaker) {
    advanceDialogue();
    refreshHud();
    return;
  }
  const nearby = promptAtPlayer();
  if (!nearby) {
    if (state.dialogue) {
      advanceDialogue();
      return;
    }
    if (clock - lastHint > 2) {
      notify(customRegion?.id === 'sect' ? '靠近人物或传送阵后，按 F 交互。' : '靠近发光的遗迹再调查。', 1.55);
      lastHint = clock;
    }
    return;
  }

  sound.play('interact');
  if (nearby.id.startsWith('encounter:')) { playWildEncounter(nearby.id); return; }
  if (expedition) {
    if (nearby.id === 'expedition-cache') expedition.openCache();
    else expedition.interact(state.element, enemiesAlive());
    refreshHud();
    return;
  }
  if (customRegion) {
    interactCustomRegion(nearby);
    refreshHud();
    return;
  }
  if (state.chapter === 3) {
    tide.interact(nearby.id);
    updateGoal();
    return;
  }
  switch (nearby.id) {
    case 'shrine':
      state.phase = 'trial';
      addEnemy('frost', -4.5, -2.1, 0);
      addEnemy('ember', 4.1, -1.2, 0.2);
      addEnemy('frost', -2.7, -7.5, 0.48);
      remember('altar');
      speak('祭坛残响', '三十七人过山门，我只点了三十六盏。许青砚，你把最后一盏藏在哪儿？', 7);
      fx.burst(shrine, elementData.frost.color, 35, 4.4);
      trauma = 0.52;
      break;
    case 'relic':
      state.relicUnlocked = true;
      state.trainingAvailable = true;
      state.health = Math.min(state.maxHealth, state.health + 36);
      state.spirit = state.maxSpirit;
      remember('bell');
      converse(
        ['师父的残音', '那石傀记得关门，忘了是替谁关门。等它要挥拳时，摇响这枚铃。'],
        ['无名剑修', '铃舌上刻着「先听其名，再引其归」。师父一直在给这些人找路。'],
      );
      notify('获得镇魂铃 · 已解锁修行印', 4.5);
      fx.relic(player, 0xf8d9a0);
      sound.play('relic');
      break;
    case 'lantern':
      state.lanternUsed = true;
      state.health = state.maxHealth;
      state.spirit = state.maxSpirit;
      remember('lantern');
      speak('灯下的信 · 许青砚', '我把旧灯留在驿窗，回来前，由你替我写完名册。', 7);
      notify('气血与灵力已恢复');
      fx.burst(lantern, 0xf8d9a0, 30, 3.2);
      break;
    case 'circle':
      state.phase = 'boss';
      boss = addEnemy('boss', 0, -20, 1.1);
      speak('守印石傀', '山中有人未归。擅开山门者，留在这里。', 6);
      fx.relic(boss.actor.object.position, 0x91caff);
      trauma = 0.6;
      break;
    case 'gate':
      if (state.sectGuide) {
        state.sectGuide = 'report';
        state.phase = 'sect-report';
        saveCheckpoint('sect-report');
        state.dialogue = null;
        dialogueQueue = [];
        teleportToRegion('sect');
        break;
      }
      state.phase = 'crossing';
      state.chapter = 2;
      saveCheckpoint('gate');
      state.health = state.maxHealth;
      state.spirit = state.maxSpirit;
      state.relicCooldown = 0;
      speak('无名剑修', '山门开了。雪线外真有炊烟……裴照等着回家的那个人，也许还在那里。');
      notify('第二章 · 雪线以北', 4.3);
      fx.relic(gate, 0xaadffa);
      sound.play('pass');
      break;
    case 'sect-return':
      teleportToRegion('sect');
      break;
    case 'station':
      state.phase = 'echoes';
      state.health = state.maxHealth;
      state.spirit = state.maxSpirit;
      remember('station');
      converse(
        ['阿芒', '你带着许先生的铃。前夜他把旧灯交给我，答应下山时带我爹一起回来。'],
        ['阿芒', '过断霜桥。西碑用火融冰，东盘用雷接路。等爹能听见名字，你替我问一句，粥还要不要热。', 10],
      );
      break;
    case 'note':
      remember('note');
      speak('旧行记', '三十七人分食一袋谷子。最后折回风雪的是裴照，他说家里还热着粥。', 9);
      fx.burst(trailNote, 0xf6c98c, 23, 1.3);
      break;
    case 'promise':
      remember('promise');
      speak('阿芒', '那碗粥一直留着。你见到他，就说这次换我走到桥上接他。', 9);
      fx.burst(station, 0xf6c98c, 20, 1.3);
      break;
    case 'frost-echo':
    case 'thunder-echo':
      activateEcho(nearby.id);
      break;
    case 'north-arena':
      state.phase = 'warden';
      state.health = Math.max(75, state.health);
      state.spirit = state.maxSpirit;
      state.relicCooldown = 0;
      boss = addEnemy('warden', 0, -57, 0.9);
      speak('执灯人·裴照', '我没有丢下他们。我只是忘了路。你拿的是谁的铃？', 7);
      fx.relic(boss.actor.object.position, 0xc8a9ff);
      sound.play('pass');
      trauma = 0.6;
      break;
    case 'rest':
    case 'carry':
      resolveEnding(nearby.id);
      break;
  }
  updateGoal();
}

function activateEcho(id) {
  const index = echoSites.findIndex((site) => site.id === id);
  const site = echoSites[index];
  if (state.element !== site.element) {
    speak(site.name, site.hint, 7);
    notify(index === 0 ? '切换玄火后调查' : '切换惊雷后调查', 2.5);
    return;
  }
  state.echoes[index] = true;
  remember(index === 0 ? 'names' : 'route');
  speak(site.name, index === 0
    ? '……第三十七，裴照。阿芒，粥不用等我了。'
    : '盘中亮起旧驿道，一条向南渡口，一条向雪线更北。', 8);
  notify(`${site.name}已唤醒`, 3);
  fx.relic(site.point, site.color);
  sound.play('pass');
  if (!state.echoes.every(Boolean)) return;

  state.phase = 'rift';
  state.riftActive = true;
  addEnemy('frost', -2.8, -51.5, 0.25);
  addEnemy('ember', 3.8, -51.8, 0.62);
  notify('两份回声齐备 · 有妖物循声而来', 3.5);
}

function saveCheckpoint(id) {
  const { ending, route, tideLow, tideLetter, tideReward, tideWard } = state;
  const saved = campaign.reach(id, state.journal, state.training, { ending, route, tideLow, tideLetter, tideReward, tideWard });
  state.checkpoint = true;
  state.checkpointName = saved.name;
  state.saveStatus = campaign.status;
  awardStoryMerit(id, true);
  return saved;
}

function resolveEnding(choice) {
  state.ending = choice;
  state.phase = 'win';
  const lamp = finalLamps.find((item) => item.id === choice);
  fx.relic(lamp.point, choice === 'rest' ? 0xf8d9a0 : 0xadcfff);
  const text = secondEndingLine(choice);
  speak('尾声', text, 12);
  saveCheckpoint('epilogue');
  activeReport = buildStoryReport(2, choice, null, text);
  setScreen('chapter-end');
  sound.play('victory');
}

function prepareTideKeeper() {
  if (tideKeeper) return;
  tideKeeper = createTideKeeper();
  const { x, z } = tideLandmarks.keeper;
  tideKeeper.object.position.set(x, world.groundHeight(x, z), z);
  tideKeeper.object.rotation.y = .46;
  scene.add(tideKeeper.object);
  world.obstacles.push({ x, z, r: .32 });
}

function restorePlayer() {
  state.health = state.maxHealth;
  state.spirit = state.maxSpirit;
}

function signalTide(point, text, color, kind) {
  const at = point.clone();
  at.y = world.groundHeight(at.x, at.z);
  if (kind === 'tide-discover') fx.burst(at.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, .7), color, 22, 2.2);
  else fx.relic(at, color);
  notify(text, 3.4);
  sound.play(kind === 'tide-discover' ? 'pass' : kind);
}

function startTideBoss() {
  boss = addEnemy('tideboss', 0, -99.4, 1.05);
  state.relicCooldown = 0;
  speak('听潮使·无晦', '两个人在雪里点过灯。一位替过路人，另一位等你来。先听我的两道潮声。', 9);
  signalTide(tideLandmarks.court, '听潮使现身', 0x96e6d8, 'tide-foe');
  trauma = .56;
}

function finishTide() {
  state.phase = 'complete';
  const text = thirdEndingLine(state.ending);
  speak('曲终', text, 13);
  saveCheckpoint('complete');
  activeReport = buildStoryReport(3, state.ending, state.route, text);
  signalTide(tideLandmarks.mirror, '澄潮镜复明', 0xade8d8, 'tide-mirror');
  setScreen('win');
  sound.play('victory');
}

function traverseCoast(fromZ) {
  if (state.chapter !== 3) return;
  state.tideGust = tideGustAt(clock, windQuietUntil);
  if (state.phase === 'tide-routes' && !state.route && fromZ >= tideChannelFar && player.z < tideChannelFar) {
    state.route = player.x < 0 ? 'west' : 'east';
    notify(flightActive ? '御剑跃过潮口 · 已在北岸落踏' : state.route === 'west' ? '已走过西线引潮水道' : '已走过东线风铃栈道', 2.6);
    updateGoal();
  }
  if (player.x < 4.5 || player.z >= tideChannelNear || player.z <= tideChannelFar || windHitCooldown > clock) return;
  if (state.tideGust < .76 || dash > 0) return;
  windHitCooldown = clock + 1.6;
  fx.burst(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, .67), 0xbce3db, 19, 2.8, back);
  sound.play('tide-gust');
  moveActor(player, .32, .82, .38);
  damageHero(8);
  notify('阵风将你推回 · 等风落或回去敲铃', 2.2);
}

const enemyStats = {
  frost: { hp: 50, speed: 3.15, radius: 0.55, range: 2.10, windup: 0.62, recover: 0.86, damage: 12, color: 0x79d3ff },
  ember: { hp: 54, speed: 3.45, radius: 0.59, range: 2.13, windup: 0.54, recover: 0.82, damage: 13, color: 0xff9467 },
  boss: { hp: 238, speed: 2.40, radius: 1.04, range: 3.50, windup: 0.98, recover: 1.08, damage: 23, color: 0xb290ff, large: true },
  warden: { hp: 294, speed: 3.05, radius: 0.92, range: 4.60, windup: 1.03, recover: 0.98, damage: 25, color: 0xc2a2ff, large: true },
  sentinel: { hp: 68, speed: 3.25, radius: .72, range: 2.72, windup: .81, recover: .85, damage: 16, color: 0x7cd6cd },
  tideboss: { hp: 310, speed: 2.76, radius: .94, range: 4.95, windup: 1.17, recover: 1.16, damage: 23, color: 0x97e5db, large: true },
};

function addEnemy(kind, x, z, delay, options) {
  const stats = { ...enemyStats[kind], ...options };
  const large = Boolean(stats.large);
  const actor = createMonster(kind);
  if (options?.name) actor.object.name = options.name;
  const shadow = fx.contactShadow(stats.radius * 1.45);
  actor.object.position.set(x, groundHeight(x, z), z);
  shadow.position.copy(actor.object.position).addScaledVector(THREE.Object3D.DEFAULT_UP, 0.05);
  shadow.visible = delay === 0;
  actor.object.rotation.y = Math.atan2(player.x - x, player.z - z);
  scene.add(actor.object);
  const enemy = {
    actor, kind, shadow, large, ...stats, maxHealth: stats.hp, cooldown: 0.6, hit: 0, delay,
    stage: 'idle', t: 0, stun: 0, deadFor: 0, chain: 0, chilled: 0,
    poise: large ? 100 : 0, maxPoise: large ? 100 : 0, poiseAt: 0, brokenUntil: 0, phase: 1, launched: 0, mark: null,
    destination: new THREE.Vector3(), direction: new THREE.Vector3(), pattern: 'mark',
    marker: fx.telegraph(stats.color), lifeBar: fx.healthBar(large),
    secondary: kind === 'warden' || kind === 'tideboss'
      ? { destination: new THREE.Vector3(), marker: fx.telegraph(0xe88e8c), radius: kind === 'tideboss' ? 2.05 : 1.65 }
      : null,
  };
  actor.object.visible = delay === 0;
  enemies.push(enemy);
  return enemy;
}

function rotateActor(object, direction, factor) {
  const target = Math.atan2(direction.x, direction.z);
  const delta = THREE.MathUtils.euclideanModulo(target - object.rotation.y + Math.PI, tau) - Math.PI;
  object.rotation.y += delta * factor;
}

function moveActor(position, x, z, radius) {
  const fromZ = position.z;
  const flying = position === player && flightActive;
  position.x += x;
  position.z += z;
  if (expedition) {
    position.x = clamp(position.x, -9.7 + radius, 9.7 - radius);
    position.z = clamp(position.z, expeditionOriginZ - 16.7 + radius, expeditionOriginZ + 9.6 - radius);
    position.y = 0;
    return;
  }
  if (customRegion) {
    for (const obstacle of customRegion.obstacles) {
      if (flying && obstacle.flyover) continue;
      const dx = position.x - obstacle.x;
      const dz = position.z - obstacle.z;
      const min = radius + obstacle.r;
      if (dx * dx + dz * dz < min * min) {
        const dist = Math.max(0.001, Math.hypot(dx, dz));
        position.x = obstacle.x + (dist > 0.001 ? dx / dist : 1) * min;
        position.z = obstacle.z + (dist > 0.001 ? dz / dist : 0) * min;
      }
    }
    position.x = clamp(position.x, customRegion.bounds.minX + radius, customRegion.bounds.maxX - radius);
    position.z = clamp(position.z, customRegion.bounds.minZ + radius, customRegion.bounds.maxZ - radius);
    customRegion.constrainPoint?.(position, radius);
    if (customRegion.id === 'mist-sea') {
      constrainMistSeaGap(position, fromZ, radius, { iceBridge: mistSea.view().iceBridge, flying });
    }
    position.y = customRegion.groundHeight(position.x, position.z);
    return;
  }
  for (const obstacle of world.obstacles) {
    if (flying && obstacle.flyover) continue;
    const dx = position.x - obstacle.x;
    const dz = position.z - obstacle.z;
    const min = radius + obstacle.r;
    if (dx * dx + dz * dz < min * min) {
      const dist = Math.max(0.001, Math.hypot(dx, dz));
      position.x = obstacle.x + (dist > 0.001 ? dx / dist : 1) * min;
      position.z = obstacle.z + (dist > 0.001 ? dz / dist : 0) * min;
    }
  }
  position.x = clamp(position.x, -13.5, 13.5);
  let northLimit = -25.1;
  if (state.chapter === 3) northLimit = -108;
  else if (state.chapter === 2) northLimit = -62;
  else if (state.phase === 'approach' || state.phase === 'trial') northLimit = -11.2;
  else if (state.phase === 'aftermath') northLimit = -21;
  position.z = clamp(position.z, northLimit, 13);
  if (!flying && position.z < -38.95 && position.z > -43.05) {
    const lane = Math.max(1.1, 2.72 - radius);
    if (Math.abs(position.x) > lane) {
      if (fromZ >= -38.95) position.z = -38.95;
      else if (fromZ <= -43.05) position.z = -43.05;
      else position.x = clamp(position.x, -lane, lane);
    }
  }
  if (state.chapter === 3 && position.z < -71) {
    position.x = clamp(position.x, -11.2, 11.2);
    const clearingWest = flying && Math.abs(position.x + 7) <= 2.12;
    if (!clearingWest) constrainTideChannel(position, fromZ, radius, state.tideLow);
    if (position === player && state.phase === 'tide-arrival') position.z = Math.max(position.z, -76);
    if (position === player && state.phase === 'tide-routes') position.z = Math.max(position.z, -91.0);
  }
  position.y = world.groundHeight(position.x, position.z);
}

function inputDirection() {
  const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + touch.x;
  const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + touch.y;
  if (x !== 0 || z !== 0) {
    lobbyWalkTarget = null;
    lobbyWalkInteractId = null;
    return work.copy(right).multiplyScalar(x).addScaledVector(back, z).clampLength(0, 1);
  }
  if ((state.lobby || state.peacefulSectRoom) && lobbyWalkTarget) {
    work.set(lobbyWalkTarget.x - player.x, 0, lobbyWalkTarget.z - player.z);
    const station = state.peacefulSectRoom && lobbyWalkInteractId
      ? customRegion?.getInteractables().find(({ id }) => id === lobbyWalkInteractId)
      : null;
    const stopDistSq = station ? (station.radius - .12) ** 2 : lobbyWalkInteractId ? 2.6 : 0.16;
    if (work.lengthSq() < stopDistSq) {
      const pendingId = lobbyWalkInteractId;
      lobbyWalkTarget = null;
      lobbyWalkInteractId = null;
      if (pendingId && state.lobby) interactOnLobbyArrival(customInteractions().find((point) => point.id === pendingId));
      return work.set(0, 0, 0);
    }
    return work.normalize();
  }
  return work.set(0, 0, 0);
}

function faceTarget(range, preferred) {
  let best;
  let bestScore = -Infinity;
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.delay > 0) continue;
    const offset = aim.copy(enemy.actor.object.position).sub(player).setY(0);
    const distance = offset.length();
    if (distance > range || distance < 0.001) continue;
    const alignment = offset.divideScalar(distance).dot(preferred || heading);
    if (preferred && alignment < 0.65) continue;
    const score = alignment * 1.9 - distance * 0.44;
    if (score > bestScore) {
      bestScore = score;
      best = enemy;
    }
  }
  if (preferred) heading.copy(preferred);
  if (best) heading.subVectors(best.actor.object.position, player).setY(0).normalize();
  if (heading.lengthSq() < 0.01) heading.copy(north);
  rotateActor(hero.object, heading, 0.88);
}

function startAttack(preferred) {
  if (state.lobby) return;
  if (dash > 0) {
    if (state.counterReady > 0) queuedCounter = true;
    return;
  }
  if (skill || relicPulse > 0) return;
  if (attack) {
    if (attack.t > 0.11) queuedAttack = true;
    return;
  }

  const counter = state.counterReady > 0;
  if (counter) {
    state.counterReady = 0;
    combo = 3;
  } else {
    combo = comboTimer > 0 ? (combo % 3) + 1 : 1;
  }
  comboTimer = 0.86;
  faceTarget(counter ? 4.60 : 3.55, preferred);
  attack = { t: 0, duration: counter ? .39 : combo === 3 ? 0.46 : 0.33,
    contact: counter ? .11 : combo === 3 ? 0.17 : 0.105, applied: false, counter, direction: heading.clone() };
  sound.play(counter ? 'counter' : 'swing', combo);
}

function startSkill() {
  if (state.lobby) return;
  const puzzlePass = customRegion?.id === 'mist-sea' || expedition?.run.id === 'mirror';
  if (!cultV2.capabilities().canSpells && !puzzlePass) {
    notify(`金丹境方可催动三系元素灵诀（当前：${cultV2.view().fullLabel} · 请以剑击与闪避破敌）`, 2.4);
    return;
  }
  if (state.skillCooldown > 0 || dash > 0 || skill || (relicPulse > 0 && !relicEffect)) return;
  if (state.spirit < 23) {
    notify('灵力不足', 1.35);
    return;
  }
  attack = null;
  queuedAttack = false;
  relicPulse = 0;
  state.spirit -= 23;
  state.skillCooldown = 2.25 * (1 - towerPerk('focus') * .08) * (towerBoon('breath') ? .75 : 1) * economy.bonuses().skillCooldownScale;
  faceTarget(7.3);
  skill = { t: 0, released: false, element: state.element, direction: heading.clone() };
  fx.charge(player, elementData[state.element].color);
  sound.play(state.element);
}

function startDash() {
  if (state.dashCooldown > 0 || dash > 0) return;
  const movement = inputDirection();
  if (movement.lengthSq() > 0.05) heading.copy(movement).normalize();
  attack = skill = null;
  queuedAttack = false;
  dash = 0.25;
  dashAge = 0;
  perfectSpent = false;
  queuedCounter = false;
  dashOrigin.copy(player);
  invulnerable = 0.34;
  state.dashCooldown = 0.85 * cultV2.view().stats.dashCooldownScale * treasures.bonuses(ownSect.totalLevel(), soulBannerStacks).dashCooldownScale;
  rotateActor(hero.object, heading, 1);
  fx.dash(player, heading, realmVisuals.tint(elementData[state.element].color, realm.rank));
  sound.play('dash');
}

function ringRelic() {
  if (state.lobby) return;
  const activeTreasure = treasures.equipped();
  if (!state.relicUnlocked && activeTreasure.id === 'bell') {
    notify('镇魂铃仍封在阵中。', 1.6);
    return;
  }
  if (dash > 0) return;
  if (canExecute(boss)) {
    executeBoss(boss);
    return;
  }
  if (state.relicCooldown > 0) return;
  attack = skill = null;
  queuedAttack = false;
  const rules = combatRules(state.training);
  state.relicCooldown = rules.bellCooldown;
  state.guardReady = rules.bellGuard;

  if (activeTreasure.id !== 'bell') {
    const nearby = enemies.filter((e) => e.hp > 0 && e.delay <= 0 && e.actor.object.position.distanceTo(player) <= 7.8);
    if (activeTreasure.id === 'frost_mirror') {
      fx.relic(player, 0x8be8ff);
      sound.play('frost');
      state.dashCooldown = Math.max(0, state.dashCooldown - 0.4);
      for (const foe of nearby) {
        foe.stun = Math.max(foe.stun, foe.large ? 0.7 : 1.5);
        damageEnemy(foe, 34, 0x99e8ff, true, 0.3, '冰魄镜');
        hitPoise(foe, 14);
      }
      notify('祭出青冥照影镜 · 碧光凝霜！', 1.8);
      return;
    }
    if (activeTreasure.id === 'crimson_furnace') {
      fx.relic(player, 0xff9b66);
      sound.play('fire');
      const heal = Math.round(state.maxHealth * 0.2);
      state.health = Math.min(state.maxHealth, state.health + heal);
      fx.label(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 1.8), `+${heal} 气血`, 0x9ef5d0, true);
      for (const foe of nearby) {
        damageEnemy(foe, 38, 0xffa26b, true, 0.2, '九龙离火');
        hitPoise(foe, 12);
      }
      notify('祭出丹霞九龙炉 · 离火灼敌回春！', 1.9);
      return;
    }
    if (activeTreasure.id === 'thunder_seal') {
      fx.relic(player, 0xd4b8ff);
      sound.play('heavenly-strike');
      for (let i = 0; i < 5; i++) {
        const foe = nearby[i % Math.max(1, nearby.length)];
        const pos = foe ? foe.actor.object.position.clone() : player.clone().addScaledVector(heading, 2.5 + i * 1.1);
        fx.reaction?.(pos, 'judgment', 2.4);
        if (foe) {
          damageEnemy(foe, 30, 0xd8c2ff, true, 0.15, '引雷印');
          hitPoise(foe, 10);
        }
      }
      notify('祭出九霄引雷印 · 五雷连降！', 1.9);
      return;
    }
    if (activeTreasure.id === 'soul_banner') {
      fx.relic(player, 0x9b86ff);
      sound.play('relic');
      pillShieldUntil = Math.max(pillShieldUntil, clock + 6);
      pillShieldRatio = Math.min(pillShieldRatio, 0.65);
      for (const foe of nearby) {
        damageEnemy(foe, 36 + soulBannerStacks * 5, 0xb8a3ff, true, 0.35, '摄魂幡');
        hitPoise(foe, 16);
      }
      notify('震荡玄冥摄魂幡 · 冥气护体！', 1.9);
      return;
    }
    if (activeTreasure.id === 'sect_seal') {
      const dmg = 34 + ownSect.totalLevel() * 6;
      fx.relic(player, ownSect.bannerTint());
      sound.play('victory');
      for (const foe of nearby) {
        damageEnemy(foe, dmg, 0xffe49e, true, 0.4, '镇宗剑阵');
        hitPoise(foe, 20);
      }
      notify(`祭出护山镇宗印 · ${ownSect.name()}剑阵齐鸣！`, 2.0);
      return;
    }
  }

  bellPressedAt = clock;
  relicPulse = 0.57;
  relicEffect = false;
  sound.play('relic');
  fx.charge(player, 0xffd994);
}

function pushEnemyAway(enemy, source, amount) {
  const position = enemy.actor.object.position;
  aim.subVectors(position, source).setY(0).normalize();
  moveActor(position, aim.x * amount, aim.z * amount, enemy.radius);
  if (!enemy.large && amount >= 1) {
    enemy.launched = .37;
    enemy.stun = Math.max(enemy.stun, .35);
  }
}

function hitPoise(enemy, amount) {
  if (!enemy.maxPoise || enemy.hp <= 0 || enemy.poise <= 0) return;
  enemy.poise = Math.max(0, enemy.poise - amount);
  enemy.poiseAt = clock + 6;
  if (enemy.poise > 0) return;
  enemy.brokenUntil = clock + bellTiming.executionWindow;
  enemy.stun = Math.max(enemy.stun, bellTiming.executionWindow);
  enemy.stage = 'recover';
  enemy.t = .58;
  hideMarks(enemy);
  notify(state.relicUnlocked ? '破势 · 近身再摇镇魂铃可处决' : '破势 · 趁敌失衡进攻', 2.65);
}

function canExecute(enemy) {
  return enemy && enemy.hp > 0 && enemy.brokenUntil > clock
    && player.distanceToSquared(enemy.actor.object.position) <= bellTiming.executionRange ** 2;
}

function presentImpact(kind, position, radius) {
  fx.reaction?.(position, kind, radius);
  sound.play(`reaction-${kind}`);
  impactBeat = { kind, point: position.clone(), remaining: kind === 'execution' ? .50 : .24 };
  game.dataset.impact = kind;
}

function executeBoss(enemy) {
  attack = skill = spell = null;
  relicPulse = 0;
  bellPressedAt = -Infinity;
  queuedAttack = false;
  rotateActor(hero.object, heading.subVectors(enemy.actor.object.position, player).setY(0).normalize(), .94);
  const point = enemy.actor.object.position;
  enemy.brokenUntil = 0;
  enemy.poise = enemy.maxPoise;
  enemy.stun = .85;
  state.relicCooldown = Math.min(state.relicCooldown, 2.1);
  invulnerable = Math.max(invulnerable, .46);
  executions++;
  presentImpact('execution', point, 4.5);
  damageEnemy(enemy, 74 + Math.round(enemy.maxHealth * .14), 0xffde9e, true, 0, '处决', 1);
  hitstop = Math.max(hitstop, .15);
}

function tryPreciseBell(enemy, touches) {
  if (!isPreciseBell(clock - bellPressedAt, touches)) return false;
  bellPressedAt = -Infinity;
  relicPulse = 0;
  relicEffect = true;
  state.relicCooldown = bellTiming.rearm;
  state.guardReady = Math.max(state.guardReady, .62);
  const bonuses = economy.bonuses();
  state.spirit = Math.min(state.maxSpirit, state.spirit + 16 + bonuses.parrySpiritBonus);
  invulnerable = Math.max(invulnerable, .31);
  enemy.stage = 'recover';
  enemy.t = enemy.recover;
  enemy.stun = enemy.large ? .74 : 1.12;
  hideMarks(enemy);
  preciseBells++;
  presentImpact('parry', player, 4.2);
  damageEnemy(enemy, enemy.large ? 29 : 38, 0xffe8a3, true, .12, '精准弹反', 1);
  hitPoise(enemy, (enemy.hp <= enemy.maxHealth * .38 ? 100 : 62) + bonuses.parryPoiseBonus);
  if (enemy.poise > 0 || !enemy.large) notify('精准弹反 · 余音扫开敌势', 1.7);
  hitstop = Math.max(hitstop, .105);
  return true;
}

function crossBossThreshold(enemy) {
  const form = secondForms[enemy.kind];
  if (!form || enemy.phase !== 1 || enemy.hp <= 0 || enemy.hp > enemy.maxHealth / 2) return;
  enemy.phase = 2;
  enemy.stage = 'recover';
  enemy.t = .62;
  enemy.stun = Math.max(enemy.stun, .70);
  enemy.cooldown = Math.max(enemy.cooldown, 1.0);
  hideMarks(enemy);
  fx.reaction?.(enemy.actor.object.position, form.color, 6.1);
  sound.play('reaction-execution');
  notify(expedition || customRegion ? `${enemy.actor.object.name} · 二阶段` : form.call, 3.3);
  syncMusicMode();
}

function damageEnemy(enemy, amount, color, weakness, push = 0, reaction = '克制', scale = cultivationStats.damageScale) {
  if (enemy.hp <= 0) return;
  const building = scale !== 1 || reaction === '反击' || reaction === '克制';
  amount = Math.round(amount * scale * (building ? (1 + .07 * towerPerk('temper')) * (towerBoon('edge') ? 1.18 : 1) : 1));
  const position = enemy.actor.object.position;
  if (enemy.kind === 'sentinel' && ['idle', 'walk'].includes(enemy.stage) && reaction && reaction !== '反击') {
    amount = Math.ceil(amount * .64);
  }
  enemy.hp = Math.max(0, enemy.hp - amount);
  enemy.hit = 0.27;
  if (enemy.dummy) {
    if (!enemy.dummyStartAt || clock - enemy.dummyLastHitAt > 4.5) {
      enemy.dummyStartAt = clock;
      enemy.dummyTotal = 0;
      enemy.dummyHits = 0;
    }
    enemy.dummyHits += 1;
    enemy.dummyTotal += amount;
    enemy.dummyLastHitAt = clock;
    const elapsed = Math.max(0.4, clock - enemy.dummyStartAt);
    const dps = Math.round(enemy.dummyTotal / elapsed);
    const point = position.clone().add(new THREE.Vector3(0, 1.35, 0));
    if (fx.impact) fx.impact(point, color, weakness, heading);
    else fx.burst(point, color, weakness ? 16 : 8, 1.8);
    fx.label(point, `${amount}${weakness ? ` ${reaction}` : ''} · DPS ${dps}`, color, weakness);
    sound.play(weakness ? 'break' : 'hit', amount);
    if (enemy.hp <= 15) {
      enemy.hp = enemy.maxHealth;
      fx.label(point.clone().add(new THREE.Vector3(0, 0.7, 0)), `木桩回灵 · 本轮总伤 ${enemy.dummyTotal}`, 0x9ef5dc, true);
    }
    return;
  }
  if (!enemy.large) {
    enemy.stun = Math.max(enemy.stun, 0.16);
    if (enemy.stage === 'windup' && enemy.t > 0.2) {
      enemy.stage = 'recover';
      enemy.t = 0.27;
      enemy.marker.hide();
    }
  }
  if (push) pushEnemyAway(enemy, player, push);
  const point = position.clone().add(new THREE.Vector3(0, enemy.large ? 2.45 : 1, 0));
  if (fx.impact) fx.impact(point, color, weakness, heading);
  else fx.burst(point, color, weakness ? 17 : 8, weakness ? 2.3 : 1.55);
  fx.label(point, weakness ? `${amount} ${reaction}` : `${amount}`, color, weakness);
  sound.play(weakness ? 'break' : 'hit', amount);
  trauma = Math.min(0.8, trauma + (weakness ? 0.28 : 0.17));
  hitstop = Math.max(hitstop, weakness ? 0.064 : 0.035);
  crossBossThreshold(enemy);
  if (enemy.hp > 0) return;

  enemy.stage = 'dead';
  hideMarks(enemy);
  enemy.lifeBar.visible = false;
  fx.burst(position.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 0.8), enemy.color, enemy.large ? 75 : 26, enemy.large ? 5 : 2.9);
  grantKillLoot(enemy);
  if (enemy.encounter) return;
  if (expedition) return;
  if (customRegion) {
    if (customRegion.id === 'black-road' && enemiesAlive() === 0 && economy.defeatAmbusher()) {
      customRegion.setAmbushStage('loot');
      notify('截杀已平息 · 可拾取墨无归的储物袋', 3.8);
      sound.play('victory');
    }
    updateGoal();
    return;
  }
  if (enemy.kind === 'tideboss') {
    state.phase = 'tide-ending';
    restorePlayer();
    remember('tideGuardian');
    speak('听潮使·无晦', '许先生让我把这句话留到潮退。镜子等一个能走出风雪、也听得见别人名字的人。', 10);
    signalTide(tideLandmarks.court, '潮声平息 · 去照见澄潮镜', 0xb1e2dc, 'tide-foe');
    trauma = .64;
  } else if (enemy.kind === 'warden') {
    state.phase = 'resolve';
    state.health = state.maxHealth;
    remember('warden');
    speak('执灯人·裴照', '阿芒还记得把粥热着啊。把灯留给乡亲，或带它去找许先生。如今两条路我都认得。', 10);
    notify('裴照记起了归途', 3.8);
    sound.play('pass');
    trauma = 0.85;
  } else if (enemy.kind === 'boss') {
    state.phase = 'return';
    state.health = Math.min(state.maxHealth, state.health + 24);
    remember('gate');
    speak('守印石傀', '……裴照。我叫裴照。你师父替我留了一盏灯在雪驿，说阿芒还等着我回去。', 9);
    notify('石傀已败 · 前往北面的山门', 4);
    sound.play('break', 45);
    trauma = 0.85;
  } else if (state.phase === 'trial' && enemies.every((item) => item.hp <= 0)) {
    state.phase = 'aftermath';
    speak('祭坛残响', '有铃自雪下响起。那是你师父留下的镇魂铃。', 6);
    notify('祭坛已净化 · 回阵心拾取镇魂铃', 3.6);
  } else if (state.phase === 'tide-trial' && enemies.every((item) => item.hp <= 0)) {
    saveCheckpoint('court');
    notify('潮卫已退 · 已保存至听潮洞门', 3.5);
  } else if (state.phase === 'rift' && enemies.every((item) => item.hp <= 0)) {
    state.riftActive = false;
    notify('回声稳住了 · 登上封雪台', 3.5);
  }
  updateGoal();
}

function damageHero(amount, source) {
  if (invulnerable > 0 || state.screen !== 'play') return;
  if (state.tideWard && amount >= 12) {
    state.tideWard = false;
    amount = Math.max(0, amount - 16);
    fx.charge(player, 0xe9e1b2);
    notify('盐纹符抵去伤害', 2.0);
    if (!amount) return;
  }
  if (state.guardReady > 0) {
    amount = Math.ceil(amount * .6);
    fx.charge(player, 0xd8bb7f);
  }
  if (clock < pillShieldUntil) {
    amount = Math.ceil(amount * pillShieldRatio);
    fx.charge(player, 0xffe49e);
  }
  const ownTakenScale = economy.view().faction.id === 'custom' && ownSect.isFounded() ? ownSect.doctrineBonuses().damageTakenScale : 1;
  const furyTakenScale = clock < furyUntil ? 1.15 : 1;
  const realmTakenScale = cultV2.view().stats.damageTakenScale;
  const eqDefScale = 1 - (equipment?.bonuses().defensePct ?? 0);
  amount = Math.ceil(amount * (1 - towerPerk('iron') * .08) * (towerBoon('ward') ? .8 : 1) * ownTakenScale * furyTakenScale * realmTakenScale * eqDefScale);
  if (expedition?.run.id === 'tower') towerDamageTaken += amount;
  else if (!expedition) storyDamageTaken += amount;
  state.health = Math.max(0, state.health - amount);
  if (state.health <= 0 && economy.count('revive_pill') > 0 && economy.consumeItem('revive_pill')) {
    state.health = Math.max(1, Math.round(state.maxHealth * 0.6));
    invulnerable = 2.2;
    fx.relic(player, 0xffe69c);
    fx.label(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 1.9), '九转还魂！', 0xffe89e, true);
    sound.play('breakthrough');
    notify('九转还魂丹自动护主 · 绝处逢生！', 3.4);
    refreshHud();
    return;
  }
  if (state.health <= 0 && !expedition) {
    const fatal = cultV2.handleFatalBlow();
    if (fatal.outcome === 'nascent-escape') {
      state.health = Math.max(1, Math.round(state.maxHealth * 0.45));
      invulnerable = 2.6;
      fx.relic(player, 0x8ef5ff);
      fx.label(player.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, 2.0), '元婴出窍！', 0x99f2ff, true);
      sound.play('breakthrough');
      notify('✦ 元婴出窍（第二条命）！元婴护主脱险，战后请回宗重塑肉身！', 4.4);
      refreshHud();
      return;
    }
    if (fatal.outcome === 'realm-drop') {
      applyCharacterStats();
      notify(`⚡ 兵解重修 · 境界自${fatal.droppedFrom}跌落至「${fatal.newLabel}」（装备、法宝与已学神通均已保留）`, 5.0);
    }
  }
  invulnerable = 0.51;
  flash = 0.37;
  trauma = 0.55;
  hitstop = 0.058;
  const position = player.clone().add(new THREE.Vector3(0, 1.3, 0));
  fx.burst(position, 0xff987f, 12, 1.8);
  fx.label(position, `−${amount}`, 0xffa398, false);
  sound.play('hurt');
  if (impactBeat?.kind !== 'execution') {
    impactBeat = { kind: 'hurt', point: player.clone(), remaining: .24 };
    game.dataset.impact = 'hurt';
  }
  if (source) {
    aim.subVectors(player, source).setY(0).normalize();
    moveActor(player, aim.x * 0.4, aim.z * 0.4, 0.38);
  }
  if (state.health > 0) return;
  if (expedition) {
    expedition.fail();
    return;
  }
  if (customRegion) {
    clearCombat();
    customDuelActive = false;
    restorePlayer();
    positionHero(customRegion.spawn.x, customRegion.spawn.z);
    enterOutdoorVisit(customRegion.id);
    if (customRegion.id === 'own-sect') {
      customRegion.syncOwnSect(ownSect.view({ stones: economy.stones, realmRank: realm.rank }));
    }
    if (customRegion.id === 'mist-reef') spawnWildsPatrol();
    if (customRegion.id === 'mist-sea') {
      mistSea.resetVisit();
      customRegion.syncMistState(mistSea.view());
      addEnemy('sentinel', -5.2, -13.5, 0.4, { name: '雾海沉尸卫' });
      addEnemy('frost', 5.4, -14.2, 0.65, { name: '雾礁霜魈' });
    }
    if (customRegion.id === 'black-road') spawnRoadAmbush();
    notify(customRegion.id === 'sect' ? '演武切磋落败 · 休整后可再登演武台' : '道身受创 · 已遁回传送阵旁调息', 3.2);
    sound.play('defeat');
    updateGoal();
    refreshHud();
    return;
  }
  state.screen = 'death';
  sound.setPaused(true);
  music.setPaused(true);
  sound.play('defeat');
  keys.clear();
  touch.set(0, 0);
  hero.update(0.016, clock, { moving: 0, attack: 0, skill: 0, dash: 0, hit: 1, dead: true, element: state.element, combo });
  realmVisuals.update(realm.rank, clock, 0, true);
  refreshHud();
}

function updateSkill(dt) {
  if (skill) {
    skill.t += dt;
    if (skill.t >= castContact && !skill.released) {
      skill.released = true;
      spell = { age: 0, origin: player.clone(), element: skill.element, direction: skill.direction, hits: new Set() };
      fx.elementAttack(spell.origin, spell.direction, spell.element, elementData[spell.element].color);
      sound.play('wave', spell.element);
      if (customRegion?.id === 'mist-sea' && skill.element === 'frost' && player.z <= 2 && player.z >= -12.5) {
        if (mistSea.freezeBridge()) {
          customRegion.syncMistState(mistSea.view());
          fx.reaction?.(new THREE.Vector3(0, 0.2, -6.2), 'shatter', 4.8);
          sound.play('reaction-shatter');
          notify('寒霜冻浪成桥 · 可踏冰直渡雾海！', 3.4);
          updateGoal();
        }
      }
    }
    if (skill.t >= castDuration) skill = null;
  }
  if (!spell) return;

  spell.age += dt;
  const { element, direction, hits, origin, age } = spell;
  const data = elementData[element];
  const maxReach = 6.6;
  let reach;
  if (element === 'thunder') {
    reach = age < .025 ? 0 : age < .103 ? 2.85 : age < .181 ? 4.5 : maxReach;
  } else {
    const fire = element === 'fire';
    reach = THREE.MathUtils.lerp(fire ? 2.0 : 1.38, maxReach, THREE.MathUtils.smoothstep(age, 0, fire ? .32 : .30));
  }

  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.delay > 0 || hits.has(enemy)) continue;
    const delta = aim.subVectors(enemy.actor.object.position, origin).setY(0);
    const length = delta.length();
    if (reach === 0 || length > reach + enemy.radius || (length > 0.4 && delta.divideScalar(length).dot(direction) < 0.42)) continue;
    hits.add(enemy);
    const exposed = (enemy.kind === 'warden' || enemy.kind === 'tideboss') && element === 'thunder' && enemy.stage === 'recover';
    const weak = data.weak === enemy.kind || exposed;
    if (element === 'frost') enemy.chilled = 2.2;
    if (element === 'thunder') enemy.stun = Math.max(enemy.stun, enemy.large ? 0.2 : 0.6);
    const bonuses = economy.bonuses();
    const elemBoost = element === 'fire' ? 1 + bonuses.fireBonus : element === 'thunder' ? 1 + bonuses.thunderBonus : 1;
    techniques.contact(enemy, spell, clock, () => {
      damageEnemy(enemy, Math.round((exposed ? 65 : weak ? 59 : 34) * elemBoost), data.color, weak, element === 'fire' ? 0.65 : 0.15);
    });
  }
  if (age >= .35) spell = null;
}

function updateActions(dt) {
  if (attack) {
    attack.t += dt;
    if (!attack.applied && attack.t >= attack.contact) {
      attack.applied = true;
      const rules = combatRules(state.training);
      const bonuses = economy.bonuses();
      const damage = (attack.counter ? rules.counterDamage : [0, 17, 21, 32][combo]) * bonuses.swordDamageScale * bonuses.factionSwordScale;
      const distance = (attack.counter ? 3.85 : combo === 3 ? 3.0 : 2.48) * bonuses.rangeScale;
      const color = realmVisuals.tint(attack.counter ? 0xffecad : elementData[state.element].color, realm.rank);
      let contacts = 0;
      fx.slash(player, attack.direction, combo, color, (1 + realm.rank * .045) * bonuses.rangeScale);
      for (const enemy of enemies) {
        if (enemy.hp <= 0 || enemy.delay > 0) continue;
        const delta = aim.subVectors(enemy.actor.object.position, player).setY(0);
        const length = Math.max(0.001, delta.length());
        if (length < distance + enemy.radius && delta.divideScalar(length).dot(attack.direction) > (combo === 3 ? -0.06 : 0.17)) {
          contacts += 1;
          damageEnemy(enemy, damage, color, attack.counter, combo === 3 ? 0.35 : 0.12, '反击');
          if (combo === 3) hitPoise(enemy, attack.counter ? 13 : 6);
        }
      }
      if (contacts && bonuses.myriadSwords && (combo === 3 || attack.counter)) {
        const target = enemies.find((e) => e.hp > 0 && e.delay <= 0);
        if (target) {
          fx.reaction?.(target.actor.object.position, 'swords', 2.8);
          sound.play('reaction-swords');
          damageEnemy(target, 28, 0xbef6ff, true, 0, '万剑', 1);
        }
      }
      if (contacts && attack.counter) state.dashCooldown = Math.max(0, state.dashCooldown - rules.dashRefund);
      techniques.blade(contacts);
    }
    if (attack.t >= attack.duration) {
      attack = null;
      if (queuedAttack) {
        queuedAttack = false;
        startAttack();
      }
    }
  }

  if (skill || spell) updateSkill(dt);

  if (relicPulse > 0) {
    relicPulse = Math.max(0, relicPulse - dt);
    if (!relicEffect && clock - bellPressedAt >= bellTiming.pulseAt) {
      relicEffect = true;
      bellPressedAt = -Infinity;
      fx.relic(player, 0xffd798);
      for (const enemy of enemies) {
        if (enemy.hp <= 0 || enemy.delay > 0 || enemy.actor.object.position.distanceTo(player) > 6.15) continue;
        const interrupted = enemy.stage === 'windup' || enemy.stage === 'strike';
        enemy.stage = 'recover';
        enemy.t = enemy.large ? 0.70 : 0.44;
        enemy.stun = enemy.large ? 0.55 : 1.15;
        hideMarks(enemy);
        damageEnemy(enemy, enemy.large && interrupted ? 44 : 25, 0xfed69a, interrupted, 0.22, '破势', 1);
        if (interrupted) hitPoise(enemy, 10);
        if (interrupted) notify('镇魂铃打断了敌人的蓄势', 2.4);
      }
    }
  }
}

function hideMarks(enemy) {
  enemy.marker.hide();
  enemy.secondary?.marker.hide();
}

function hasReturningStrike(enemy) {
  return enemy.pattern === 'undertow' || enemy.pattern === 'undertow-ring';
}

function markEnemyStrike(enemy, position, delta) {
  enemy.stage = 'windup';
  enemy.chain += 1;
  enemy.direction.copy(delta);
  const tideBoss = enemy.kind === 'tideboss';
  const warden = enemy.kind === 'warden';
  const ring = enemy.large && (warden ? (enemy.phase === 2 ? enemy.chain % 2 === 0 : enemy.chain % 3 === 2) : enemy.chain % 3 === 0);
  const split = warden && !ring;
  enemy.pattern = ring ? (tideBoss && enemy.phase === 2 ? 'undertow-ring' : 'ring') : tideBoss ? 'undertow' : split ? 'split' : 'mark';
  enemy.zoneRadius = ring ? (tideBoss ? 4.48 : enemy.kind === 'warden' ? 4.35 : 3.65)
    : split || tideBoss ? 1.94 : enemy.large || enemy.kind === 'sentinel' ? 2.20 : 1.46;
  enemy.duration = (ring ? 1.27 : enemy.windup) * (enemy.phase === 2 ? .87 : 1);
  enemy.destination.copy(ring ? position : player);
  enemy.t = enemy.duration;
  enemy.cooldown = enemy.large ? (enemy.phase === 2 ? 1.49 : 1.75) : 1.2;
  enemy.marker.show(enemy.destination, enemy.zoneRadius, 0);
  if (split || hasReturningStrike(enemy)) {
    const side = enemy.chain % 2 === 0 ? -1 : 1;
    enemy.secondary.destination.copy(ring ? player : enemy.destination).addScaledVector(right, side * 2.8);
    enemy.secondary.marker.show(enemy.secondary.destination, enemy.secondary.radius, 0);
  }
  if (enemy.large) sound.play(enemy.kind === 'boss' ? 'warning' : 'warden-warning');
}

function strikeMark(enemy, point, radius, heavy) {
  const touches = player.distanceTo(point) < radius + 0.21;
  if (tryPreciseBell(enemy, touches)) return true;
  if (enemy.kind === 'tideboss' || enemy.kind === 'sentinel') {
    const returning = hasReturningStrike(enemy) && point === enemy.secondary.destination;
    fx.tideWave(point, radius, returning);
    sound.play(returning ? 'tide-return' : 'tide-hit');
  } else {
    fx.enemyStrike(point, radius, enemy.color, heavy);
  }
  if (!perfectSpent && isPerfectEvade(dashAge, dashOrigin, point, radius, touches)) {
    perfectSpent = true;
    state.counterReady = combatRules(state.training).counterWindow;
    state.spirit = Math.min(state.maxSpirit, state.spirit + 13);
    fx.charge(player, 0xffe3a4);
    sound.play('perfect');
    notify('完美闪避 · 接剑击可反击', 1.7);
    state.dashCooldown = Math.max(0, state.dashCooldown - techniques.evade(dashOrigin));
  } else if (touches) {
    damageHero(enemy.damage, enemy.actor.object.position);
  }
  return false;
}

function updateEnemy(enemy, dt) {
  const actor = enemy.actor;
  const position = actor.object.position;
  if (enemy.hp <= 0) {
    enemy.deadFor += dt;
    if (enemy.deadFor > (enemy.large ? 3.8 : 1.35)) actor.object.visible = enemy.shadow.visible = false;
    if (actor.object.visible) actor.update(dt, clock, { moving: 0, attack: 0, skill: 0, dash: 0, hit: 0, dead: true, combo: 0, element: state.element });
    return;
  }
  if (enemy.delay > 0) {
    enemy.delay -= dt;
    if (enemy.delay > 0) return;
    actor.object.visible = enemy.shadow.visible = true;
    fx.burst(position, enemy.color, 16, 2.4);
    enemy.marker.hide();
  }
  enemy.hit = Math.max(0, enemy.hit - dt);
  enemy.chilled = Math.max(0, enemy.chilled - dt);
  enemy.cooldown = Math.max(0, enemy.cooldown - dt);
  if (enemy.maxPoise && clock >= enemy.poiseAt && !enemy.brokenUntil) enemy.poise = Math.min(enemy.maxPoise, enemy.poise + 9 * dt);
  if (enemy.brokenUntil && clock >= enemy.brokenUntil) {
    enemy.brokenUntil = 0;
    enemy.poise = enemy.maxPoise;
  }
  const delta = work.subVectors(player, position).setY(0);
  const dist = Math.max(0.0001, delta.length());
  delta.divideScalar(dist);
  if (enemy.dummy) {
    rotateActor(actor.object, delta, 1 - Math.exp(-dt * 8));
    if (enemy.hp < enemy.maxHealth && clock - (enemy.dummyLastHitAt || 0) > 4.2) {
      enemy.hp = enemy.maxHealth;
    }
    actor.update(dt, clock, { moving: 0, attack: 0, skill: 0, dash: 0, hit: enemy.hit / 0.27, dead: false, combo: 0, element: state.element });
    enemy.lifeBar.visible = dist < 7;
    if (enemy.lifeBar.visible) fx.positionHealth(enemy.lifeBar, position, enemy.hp / enemy.maxHealth, 0x8bcee8);
    if (player.z > (customRegion?.id === 'sect-room-duel' ? 6.35 : -6.5)) {
      clearCombat(false);
      notify('已离开演武台，机关木桩自动收起。', 2.2);
      refreshHud();
    }
    return;
  }
  if (enemy.stage === 'idle' || enemy.stage === 'walk') rotateActor(actor.object, delta, 1 - Math.exp(-dt * 13));

  let motion = 0;
  let attackProgress = 0;
  if (enemy.stun > 0) {
    enemy.stun -= dt;
  } else if (enemy.stage === 'windup') {
    enemy.t -= dt;
    attackProgress = 0.45 * (1 - Math.max(0, enemy.t) / enemy.duration);
    const progress = clamp(1 - enemy.t / enemy.duration, 0, 1);
    enemy.marker.show(enemy.destination, enemy.zoneRadius, progress);
    const returning = hasReturningStrike(enemy);
    if (enemy.pattern === 'split' || returning) {
      enemy.secondary.marker.show(enemy.secondary.destination, enemy.secondary.radius, returning ? progress * .66 : progress);
    }
    if (enemy.t <= 0) {
      enemy.stage = 'strike';
      enemy.t = returning ? .57 : enemy.large ? .24 : .18;
      enemy.marker.hide();
      if (!returning) enemy.secondary?.marker.hide();
      const parried = strikeMark(enemy, enemy.destination, enemy.zoneRadius, enemy.large);
      if (!parried && enemy.pattern === 'split') strikeMark(enemy, enemy.secondary.destination, enemy.secondary.radius, false);
      if (!parried && enemy.kind !== 'tideboss' && enemy.kind !== 'sentinel') sound.play(enemy.large ? 'slam' : 'claw');
    }
  } else if (enemy.stage === 'strike') {
    enemy.t -= dt;
    attackProgress = 0.52 + (1 - Math.max(0, enemy.t) / 0.24) * 0.46;
    if (!enemy.large) {
      const lunge = enemy.kind === 'sentinel' ? 6.15 : 4.4;
      moveActor(position, enemy.direction.x * dt * lunge, enemy.direction.z * dt * lunge, enemy.radius);
    }
    if (hasReturningStrike(enemy) && enemy.t > 0) {
      const progress = .66 + (1 - enemy.t / .57) * .34;
      enemy.secondary.marker.show(enemy.secondary.destination, enemy.secondary.radius, progress);
    }
    if (enemy.t <= 0) {
      if (hasReturningStrike(enemy)) {
        enemy.secondary.marker.hide();
        if (strikeMark(enemy, enemy.secondary.destination, enemy.secondary.radius, false)) return;
      }
      enemy.stage = 'recover';
      enemy.t = enemy.recover;
    }
  } else if (enemy.stage === 'recover') {
    enemy.t -= dt;
    if (enemy.t <= 0) enemy.stage = 'idle';
  } else if (dist < enemy.range && enemy.cooldown === 0) {
    markEnemyStrike(enemy, position, delta);
  } else if (dist > enemy.range * 0.73 && dist < 17) {
    const speed = enemy.speed * (enemy.chilled ? 0.58 : 1);
    const tangent = dt * (enemy.kind === 'ember' ? -0.6 : 0.35);
    moveActor(position, delta.x * dt * speed - delta.z * tangent, delta.z * dt * speed + delta.x * tangent, enemy.radius);
    enemy.stage = 'walk';
    motion = speed / enemy.speed;
  }

  for (const other of enemies) {
    if (other === enemy || other.hp <= 0 || other.delay > 0) continue;
    const near = aim.subVectors(position, other.actor.object.position).setY(0);
    const length = near.length();
    const minimum = enemy.radius + other.radius;
    if (length < minimum && length > 0.001) {
      near.multiplyScalar((minimum - length) * Math.min(dt * 4.0, 0.5) / length);
      moveActor(position, near.x, near.z, enemy.radius);
    }
  }
  const floor = groundHeight(position.x, position.z);
  enemy.launched = Math.max(0, enemy.launched - dt);
  position.y = floor + (enemy.launched > 0 ? Math.sin(Math.PI * enemy.launched / .37) * .76 : 0);
  enemy.shadow.position.set(position.x, floor + .05, position.z);
  enemy.lifeBar.visible = !enemy.large && (enemy.hit > 0 || dist < 5.5);
  if (enemy.lifeBar.visible) fx.positionHealth(enemy.lifeBar, position, enemy.hp / enemy.maxHealth, enemy.kind === 'ember' ? 0xdb886e : 0x8bcee8);
  actor.update(dt, clock, {
    moving: motion, attack: attackProgress, skill: enemy.kind === 'tideboss' && enemy.stage === 'windup' ? attackProgress : 0,
    dash: 0, hit: enemy.hit / 0.27, dead: false,
    combo: enemy.chain, element: enemy.kind === 'ember' ? 'fire' : enemy.kind === 'warden' ? 'thunder' : 'frost',
  });
}

const elixirShopOrder = ['revive_pill', 'merit_pill', 'temper_pill', 'fury_pill', 'fortune_pill', 'foundation_pill', 'heal_pill', 'spirit_pill'];

function buildTreasuresPanelView() {
  const econ = economy.view();
  const isRogue = econ.faction.id === 'rogue';
  const activeBuffs = [];
  if (clock < furyUntil) activeBuffs.push(`赤焰狂灵 +30% 伤 (${Math.ceil(furyUntil - clock)}秒)`);
  if (clock < fortuneUntil) activeBuffs.push(`聚财招灵 +50% 灵石 (${Math.ceil((fortuneUntil - clock) / 60)}分)`);
  if (treasures.equipped().id === 'soul_banner' && soulBannerStacks > 0) activeBuffs.push(`摄魂幡 ${soulBannerStacks} 层 (+${soulBannerStacks * 4}% 伤)`);
  if (econ.items.revive_pill > 0) activeBuffs.push(`九转还魂丹护主 ×${econ.items.revive_pill}`);

  return {
    equippedId: treasures.equipped().id,
    activeBuffs,
    treasures: treasures.view({
      stones: econ.stones,
      factionId: econ.faction.id,
      ownSectFounded: ownSect.isFounded(),
    }),
    elixirs: elixirShopOrder.map((id) => {
      const item = itemCatalog[id];
      const count = econ.items[id] ?? 0;
      const price = Math.max(1, Math.round(item.price * (isRogue ? 0.92 : 1.15)));
      return {
        id,
        name: item.name,
        category: item.category,
        summary: item.summary,
        count,
        price,
        canBuy: econ.stones >= price,
        canUse: id !== 'revive_pill',
        buyLabel: `购入 · ${price} 灵石`,
        useLabel: id === 'temper_pill' ? '服丹培基' : id === 'merit_pill' ? '服丹悟道' : '立即服用',
      };
    }),
  };
}

function syncSectOverlay() {
  if (!sectOrderOpen) {
    sectUi.update({
      open: false,
      tab: sectOrderTab,
      lifeSubTab,
      notice: '',
      realmName: realm.name,
      realmRank: realm.rank,
      stones: economy.stones,
      contribution: economy.view().contribution,
      factionId: economy.view().faction.id,
      factionName: '',
      factionStyle: '',
      factionSummary: '',
      rankName: '',
      items: {},
      cultivationView: null,
      inVeinZone: false,
      equipmentView: null,
      treasuresView: null,
      ownSectView: null,
      lifeSkillsView: null,
      onAction: handleSectOverlayAction,
      onClose: closeSectOrder,
    });
    return;
  }
  const econ = economy.view();
  const vein = inVeinZone();
  const cultView = cultV2.view(vein ? 0.75 : 1);
  const ownView = ownSect.view({ stones: econ.stones, realmRank: cultView.rank });
  const isCustom = econ.faction.id === 'custom' && ownView.founded;
  const sellScale = (economy.bonuses().sellPriceScale ?? 1) * (lifeSkills ? lifeSkills.bonuses().stoneScale : 1);
  sectUi.update({
    open: true,
    tab: sectOrderTab,
    lifeSubTab,
    notice: sectOrderNotice,
    realmName: cultView.fullLabel,
    realmRank: cultView.rank,
    stones: econ.stones,
    contribution: econ.contribution,
    factionId: econ.faction.id,
    factionName: isCustom ? ownView.name : econ.faction.name,
    factionStyle: isCustom ? ownView.doctrineName : econ.faction.style,
    factionSummary: isCustom ? `${ownView.doctrineName}：${ownView.doctrineSummary}` : econ.faction.summary,
    rankName: isCustom ? '开山宗主' : econ.faction.id === 'rogue' ? '自在散修' : econ.rank.name,
    items: econ.items,
    cultivationView: cultView,
    inVeinZone: vein,
    equipmentView: equipment.view(),
    treasuresView: buildTreasuresPanelView(),
    ownSectView: ownView,
    lifeSkillsView: lifeSkills.view(Date.now(), sellScale),
    onAction: handleSectOverlayAction,
    onClose: closeSectOrder,
  });
}

function openSectOrder(tab = sectOrderTab) {
  if (expedition) return;
  sectOrderTab = tab;
  sectOrderOpen = true;
  keys.clear();
  touch.set(0, 0);
  syncSectOverlay();
}

function closeSectOrder() {
  if (!sectOrderOpen) return;
  sectOrderOpen = false;
  sectOrderNotice = '';
  syncSectOverlay();
  refreshHud();
}

function collectOwnSectProduction() {
  const res = ownSect.collectProduction();
  if (!res.ok) {
    sectOrderNotice = res.error;
    notify(res.error, 2.4);
    refreshHud();
    return;
  }
  const { stones, merit, materials } = res.accrual;
  if (stones) economy.addStones(stones);
  if (merit) grantMerit(merit, undefined, false);
  for (const [id, qty] of Object.entries(materials)) {
    economy.addItem(id, qty);
  }
  const matCount = Object.values(materials).reduce((a, b) => a + b, 0);
  const msg = `收取灵脉产出：+${stones} 灵石${merit ? `、+${merit} 道行` : ''}${matCount ? `、灵材 ×${matCount}` : ''}！`;
  sectOrderNotice = msg;
  notify(msg, 3.2);
  fx.relic(player, ownSect.bannerTint());
  sound.play('pass');
  refreshHud();
}

function handleSectOverlayAction(action) {
  if (action === 'cultivate-stone' || action.startsWith('cultivate-item:')) {
    const herbId = action.startsWith('cultivate-item:') ? action.slice('cultivate-item:'.length) : undefined;
    const res = cultV2.cultivate({
      stones: economy.stones,
      spendStones: (n) => economy.spendStones(n),
      veinDiscount: inVeinZone() ? 0.75 : 1,
      herbId,
      consumeItem: (id) => economy.consumeItem(id),
    });
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    const fortQiScale = lifeSkills ? lifeSkills.bonuses().qiScale : 1;
    if (fortQiScale > 1 && res.qiGained > 0) {
      const extraQi = Math.max(1, Math.round(res.qiGained * (fortQiScale - 1)));
      cultV2.addBonusQi(extraQi);
    }
    applyCharacterStats();
    if (res.leveledUp) {
      fx.relic(player, 0xffe49e);
      sound.play('breakthrough');
      sectOrderNotice = `经脉贯通！境界晋升至「${res.label}」${res.majorReady ? '（已达十层圆满，可突破下一大境！）' : ''}。`;
    } else {
      fx.charge(player, 0x99e8ff);
      sound.play('pass');
      sectOrderNotice = `吐纳精进 +${res.qiGained} 灵气${res.majorReady ? ' · 灵气已满，可点击破境渡劫！' : ''}。`;
    }
    refreshHud();
    return;
  }
  if (action === 'cultivate-major') {
    const res = cultV2.completeMajorBreakthrough();
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    if (res.newRank >= 2) state.relicUnlocked = true;
    applyCharacterStats();
    restorePlayer();
    fx.relic(player, 0xffe494);
    sound.play('victory');
    sectOrderNotice = `⚡ 大道破境！跃升至「${res.name}一层」——解锁【${res.unlockTitle}】：${res.unlockSummary}`;
    notify(`破境成功 · 跃入${res.name}境（解锁${res.unlockTitle}）！`, 4.5);
    refreshHud();
    return;
  }
  if (action === 'cultivate-repair-body') {
    const res = cultV2.repairNascentBody({ stones: economy.stones, spendStones: (n) => economy.spendStones(n) });
    sectOrderNotice = res.ok ? `消耗 ${res.cost} 灵石重塑道体肉身成功！元婴双命已恢复。` : res.error;
    if (res.ok) {
      restorePlayer();
      fx.relic(player, 0x9ef5d0);
      sound.play('pass');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('sect-tab:')) {
    sectOrderTab = action.slice('sect-tab:'.length);
    sectOrderNotice = '';
    syncSectOverlay();
    return;
  }
  if (action.startsWith('life-subtab:')) {
    lifeSubTab = action.slice('life-subtab:'.length);
    sectOrderNotice = '';
    syncSectOverlay();
    return;
  }
  if (action === 'life-draw-fortune') {
    const res = lifeSkills.drawDailyFortune();
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    if (res.bonusStones) economy.addStones(res.bonusStones);
    sectOrderNotice = `✦ 求得「${res.fortune.tier} · ${res.fortune.title}」！获赠 ${res.bonusStones} 灵石，${res.fortune.effectLabel}。`;
    fx.relic(player, 0xffdf8c);
    sound.play('breakthrough');
    refreshHud();
    return;
  }
  if (action.startsWith('life-encounter:')) {
    const choiceId = action.slice('life-encounter:'.length);
    const res = lifeSkills.resolveEncounter(choiceId);
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    const c = res.choice;
    const rewards = [];
    if (c.stones) {
      economy.addStones(c.stones);
      rewards.push(`+${c.stones} 灵石`);
    }
    if (c.qi) {
      cultV2.addBonusQi(c.qi);
      rewards.push(`+${c.qi} 灵气`);
    }
    if (c.itemId && c.itemQty) {
      economy.addItem(c.itemId, c.itemQty);
      rewards.push(`${itemCatalog[c.itemId]?.name || c.itemId} ×${c.itemQty}`);
    }
    if (c.gearDrop) {
      const g = equipment.rollLoot(cultV2.view().rank, { boss: false });
      applyCharacterStats();
      rewards.push(`装备「${g.name}」`);
    }
    sectOrderNotice = `${c.outcomeText}${rewards.length ? `（获 ${rewards.join('、')}）` : ''}`;
    sound.play('pass');
    refreshHud();
    return;
  }
  if (action.startsWith('life-alchemy-finish:')) {
    const [recipeId, scoreStr] = action.slice('life-alchemy-finish:'.length).split('|');
    const score = Number(scoreStr) || 50;
    const econ = economy.view();
    const factionBonus = econ.faction.id === 'crimson_alchemy' ? 1 : 0;
    const res = lifeSkills.resolveAlchemy(recipeId, score, {
      stones: econ.stones,
      items: econ.items,
      spendStones: (n) => economy.spendStones(n),
      consumeItem: (id, qty = 1) => economy.consumeItem(id, qty),
      factionAlchemyBonus: factionBonus,
    });
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    economy.addItem(res.outputItem, res.yieldCount);
    if (res.bonusStones) economy.addStones(res.bonusStones);
    sectOrderNotice = `🔥 开炉成丹！控火得分 ${score} → 炼出【${res.quality}·${res.recipeName}】×${res.yieldCount}${res.bonusStones ? `，并得赏石 +${res.bonusStones}` : ''}！`;
    fx.relic(player, 0xffaa5c);
    sound.play(res.quality === '极品' || res.quality === '上品' ? 'breakthrough' : 'pass');
    refreshHud();
    return;
  }
  if (action.startsWith('life-fish-catch:')) {
    const quality = action.slice('life-fish-catch:'.length);
    const res = lifeSkills.resolveFishing(quality);
    if (!res.caught) {
      sectOrderNotice = `${res.title}：${res.detail}`;
      sound.play('interact');
      syncSectOverlay();
      return;
    }
    const extras = [];
    if (res.stones) {
      economy.addStones(res.stones);
      extras.push(`+${res.stones} 灵石`);
    }
    if (res.itemId && res.itemQty) {
      economy.addItem(res.itemId, res.itemQty);
      extras.push(`${itemCatalog[res.itemId]?.name || res.itemId} ×${res.itemQty}`);
    }
    if (res.gearDrop) {
      const g = equipment.rollLoot(cultV2.view().rank, { boss: true });
      applyCharacterStats();
      extras.push(`装备「${g.name}」`);
    }
    sectOrderNotice = `${res.title} ${res.detail}（${extras.join(' · ')}）`;
    fx.relic(player, 0x7ef2e2);
    sound.play(res.gearDrop ? 'victory' : 'pass');
    refreshHud();
    return;
  }
  if (action.startsWith('life-market-sell:')) {
    const [itemId, qtyStr] = action.slice('life-market-sell:'.length).split('|');
    const qty = Math.max(1, Number(qtyStr) || 1);
    const sellScale = (economy.bonuses().sellPriceScale ?? 1) * (lifeSkills ? lifeSkills.bonuses().stoneScale : 1);
    const quote = lifeSkills.marketQuotes(Date.now(), sellScale).find((q) => q.itemId === itemId);
    if (!quote || !economy.consumeItem(itemId, qty)) {
      sectOrderNotice = '灵材数量不足，无法售出。';
      syncSectOverlay();
      return;
    }
    const earned = quote.sellPrice * qty;
    economy.addStones(earned);
    sectOrderNotice = `行商成交！以 ${Math.round(quote.multiplier * 100)}% 行情售出「${quote.name} ×${qty}」，净得 ${earned} 灵石！`;
    sound.play('interact');
    refreshHud();
    return;
  }
  if (action.startsWith('life-trader-buy:')) {
    const offerId = action.slice('life-trader-buy:'.length);
    const res = lifeSkills.buyTraderOffer(offerId, {
      stones: economy.stones,
      spendStones: (n) => economy.spendStones(n),
    });
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    const o = res.offer;
    if (o.rewardKind === 'gear') {
      const g = equipment.rollLoot(cultV2.view().rank, { boss: true });
      applyCharacterStats();
      sectOrderNotice = `启封「${o.name}」——竟开出稀有装备「${g.name}」（已入装备栏）！`;
      sound.play('victory');
    } else if (o.itemId && o.qty) {
      economy.addItem(o.itemId, o.qty);
      sectOrderNotice = `购入特惠「${o.name}」（耗 ${o.price} 灵石）。`;
      sound.play('pass');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('sect-join:')) {
    const targetId = action.slice('sect-join:'.length);
    if (targetId === 'custom' && !ownSect.isFounded()) {
      sectOrderTab = 'own-sect';
      sectOrderNotice = '请先开宗立派，建立属于你的山门。';
      syncSectOverlay();
      return;
    }
    const res = economy.joinFaction(targetId, { free: targetId === 'custom' || targetId === 'rogue' });
    sectOrderNotice = res.ok
      ? `已切换仙途为「${targetId === 'custom' ? ownSect.name() : res.faction.name}」！`
      : res.error;
    if (res.ok) {
      applyCharacterStats();
      sound.play('breakthrough');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('equip-wear:')) {
    const uid = action.slice('equip-wear:'.length);
    const res = equipment.equip(uid);
    sectOrderNotice = res.ok ? `已穿戴「${res.item.name}${res.item.enhance > 0 ? ` +${res.item.enhance}` : ''}」。` : res.error;
    if (res.ok) {
      applyCharacterStats();
      sound.play('interact');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('equip-enhance:')) {
    const uid = action.slice('equip-enhance:'.length);
    const res = equipment.enhance(uid, { stones: economy.stones, spendStones: (n) => economy.spendStones(n) });
    sectOrderNotice = res.ok ? `淬炼成功！「${res.item.name}」强化至 +${res.item.enhance}（耗 ${res.cost} 灵石）。` : res.error;
    if (res.ok) {
      applyCharacterStats();
      fx.relic(player, 0xffd98a);
      sound.play('breakthrough');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('equip-sell:')) {
    const uid = action.slice('equip-sell:'.length);
    const sellScale = economy.bonuses().sellPriceScale ?? 1;
    const res = equipment.sell(uid, sellScale);
    if (res.ok) {
      economy.addStones(res.earned);
      sectOrderNotice = `已售出「${res.item.name}」，获 ${res.earned} 灵石。`;
      sound.play('interact');
    } else {
      sectOrderNotice = res.error;
    }
    refreshHud();
    return;
  }
  if (action.startsWith('treasure-unlock:')) {
    const id = action.slice('treasure-unlock:'.length);
    const res = treasures.unlock(id, {
      stones: economy.stones,
      factionId: economy.view().faction.id,
      ownSectFounded: ownSect.isFounded(),
      spendStones: (n) => economy.spendStones(n),
    });
    sectOrderNotice = res.ok ? `凝炼成功！已获得并装备本命法宝「${res.treasure.name}」。` : res.error;
    if (res.ok) {
      state.relicUnlocked = true;
      applyCharacterStats();
      sound.play('breakthrough');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('treasure-equip:')) {
    const id = action.slice('treasure-equip:'.length);
    const res = treasures.equip(id);
    sectOrderNotice = res.ok ? `已切换本命法宝为「${res.treasure.name}」（战斗按 Q 祭出）。` : res.error;
    if (res.ok) {
      applyCharacterStats();
      sound.play('interact');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('elixir-buy:')) {
    const id = action.slice('elixir-buy:'.length);
    const res = economy.buyBlackMarket(id);
    sectOrderNotice = res.ok ? `购入「${res.item.name}」（消耗 ${res.cost} 灵石）。` : res.error;
    if (res.ok) sound.play('interact');
    refreshHud();
    return;
  }
  if (action.startsWith('elixir-use:')) {
    useConsumable(action.slice('elixir-use:'.length));
    syncSectOverlay();
    return;
  }
  if (action.startsWith('own-sect-found:')) {
    const [rawName, doctrineId, bannerId] = action.slice('own-sect-found:'.length).split('|');
    const res = ownSect.found(
      { name: decodeURIComponent(rawName || ''), doctrineId, bannerId },
      { stones: economy.stones, realmRank: realm.rank, spendStones: (n) => economy.spendStones(n) },
    );
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    economy.joinFaction('custom', { free: true });
    treasures.grantFree('sect_seal');
    treasures.equip('sect_seal');
    state.relicUnlocked = true;
    applyCharacterStats();
    sectOrderNotice = `开宗大吉！「${res.name}」正式立山，获赠镇山至宝「护山镇宗印」与首位弟子！`;
    sound.play('victory');
    refreshHud();
    return;
  }
  if (action === 'own-sect-collect') {
    collectOwnSectProduction();
    return;
  }
  if (action.startsWith('own-sect-upgrade:')) {
    const bid = action.slice('own-sect-upgrade:'.length);
    const res = ownSect.upgradeBuilding(bid, { stones: economy.stones, spendStones: (n) => economy.spendStones(n) });
    sectOrderNotice = res.ok ? `「${res.building}」已升至 Lv.${res.level}！` : res.error;
    if (res.ok) {
      applyCharacterStats();
      if (customRegion?.id === 'own-sect') customRegion.syncOwnSect(ownSect.view({ stones: economy.stones, realmRank: realm.rank }));
      sound.play('breakthrough');
    }
    refreshHud();
    return;
  }
  if (action === 'own-sect-recruit') {
    const res = ownSect.recruitDisciple({ stones: economy.stones, spendStones: (n) => economy.spendStones(n) });
    sectOrderNotice = res.ok ? `新弟子「${res.disciple.name}（${res.disciple.role}）」已入山门！` : res.error;
    if (res.ok) {
      if (customRegion?.id === 'own-sect') customRegion.syncOwnSect(ownSect.view({ stones: economy.stones, realmRank: realm.rank }));
      sound.play('pass');
    }
    refreshHud();
    return;
  }
  if (action.startsWith('own-sect-dispatch:')) {
    const [discipleId, missionId] = action.slice('own-sect-dispatch:'.length).split('|');
    const res = ownSect.dispatchMission(discipleId, missionId, { stones: economy.stones, spendStones: (n) => economy.spendStones(n) });
    sectOrderNotice = res.ok ? `已委派「${res.disciple.name}」前往「${res.mission.name}」。` : res.error;
    if (res.ok) sound.play('interact');
    refreshHud();
    return;
  }
  if (action.startsWith('own-sect-mission-collect:')) {
    const discipleId = action.slice('own-sect-mission-collect:'.length);
    const res = ownSect.collectMission(discipleId);
    if (!res.ok) {
      sectOrderNotice = res.error;
      syncSectOverlay();
      return;
    }
    economy.addStones(res.stones);
    for (const [id, qty] of Object.entries(res.materials)) economy.addItem(id, qty);
    sectOrderNotice = `「${res.discipleName}」凯旋！带回 ${res.stones} 灵石与珍稀灵材，宗门威望 +${res.prestige}。`;
    sound.play('victory');
    refreshHud();
    return;
  }
  if (action.startsWith('world-teleport:')) {
    closeSectOrder();
    teleportToRegion(action.slice('world-teleport:'.length));
  }
}

function refreshHud() {
  currentPrompt = promptAtPlayer();
  state.prompt = currentPrompt?.text || '';
  state.position = { x: player.x, z: player.z };
  state.heading = hero.object.rotation.y;
  const objective = activeLandmark();
  state.markers = [
    ...(objective ? [{ x: objective.x, z: objective.z, kind: 'objective' }] : []),
    ...(!expedition && !state.lanternUsed && state.relicUnlocked ? [{ x: lantern.x, z: lantern.z, kind: 'lantern' }] : []),
    ...enemies.filter((enemy) => enemy.hp > 0 && enemy.delay <= 0).map((enemy) => ({ x: enemy.actor.object.position.x, z: enemy.actor.object.position.z, kind: enemy.large ? 'boss' : 'enemy' })),
  ];
  if (!expedition && state.chapter === 2) {
    state.markers.push(
      { x: station.x, z: station.z, kind: state.journal.includes(clues.station) ? 'checked' : 'story' },
      ...echoSites.map((site, index) => ({ x: site.point.x, z: site.point.z, kind: state.echoes[index] ? 'checked' : 'echo' })),
    );
    state.markers.push({ x: trailNote.x, z: trailNote.z, kind: state.journal.includes(clues.note) ? 'checked' : 'story' });
    if (state.phase === 'resolve') state.markers.push(...finalLamps.map((lamp) => ({ x: lamp.point.x, z: lamp.point.z, kind: 'story' })));
  }
  if (!expedition && state.chapter === 3) state.markers.push(...tide.markers());
  if (expedition) {
    state.zone = expedition.entry.name;
    updateGoal();
  } else if (customRegion) {
    state.zone = customRegion.zoneAt(player.x, player.z);
  } else if (state.chapter === 3 && player.z < -62) state.zone = zoneAtCoast(player);
  else if (player.z < -51) state.zone = '雪线 · 封雪台';
  else if (player.z < -43) state.zone = '北岸 · 回声谷';
  else if (player.z < -38.6) state.zone = '北线 · 断霜桥';
  else if (player.z < -28.5) state.zone = player.x > 3 ? '北线 · 雪驿' : '北线 · 旧驿道';
  else if (player.z < -21) state.zone = '界口 · 寒灯山门';
  else state.zone = player.z < -12.5 ? '北麓 · 镇妖阵' : player.x > 4 && player.z < -5 ? '东麓 · 听雪灯' : player.z < 1 ? '山腹 · 镇妖祭坛' : '南麓 · 寒灯山道';
  state.boss = boss && boss.hp > 0 ? {
    name: boss.actor.object.name, health: boss.hp, maxHealth: boss.maxHealth, poise: boss.poise, maxPoise: boss.maxPoise, phase: boss.phase,
  } : null;
  state.warning = '';
  if (state.boss && boss.stage === 'strike' && hasReturningStrike(boss)) state.warning = '回潮将至 · 避开第二个光圈';
  if (state.boss && boss.stage === 'windup') {
    state.warning = boss.pattern === 'split' ? '双重落印 · 离开两个光圈'
      : hasReturningStrike(boss) ? '潮声两落 · 留意第二圈'
        : boss.pattern === 'ring' ? '震地 · 可闪避或在落地前弹反' : '蓄势 · 落招前一瞬摇铃';
  }
  const activeEnemies = enemiesAlive() > 0;
  state.lobby = (customRegion?.id === 'sect' || customRegion?.id === 'own-sect') && !expedition && !activeEnemies;
  state.peacefulSectRoom = Boolean(customRegion?.room && !expedition && !activeEnemies);
  if (!state.lobby && !state.peacefulSectRoom) {
    lobbyWalkTarget = null;
    lobbyWalkInteractId = null;
  }
  if (state.lobby || expedition) closureData = null;
  state.closure = closureData;
  state.lobbyCue = state.lobby && Boolean(state.prompt || computeSectLobbyGoal());
  state.lobbyLink = state.lobby && Boolean(currentPrompt?.linkRegion);
  const inCombat = activeEnemies || Boolean(spell || attack || skill || dash || relicPulse);
  state.trainingAvailable = !expedition && state.relicUnlocked && !activeEnemies;
  state.executionReady = Boolean(state.relicUnlocked && canExecute(boss));
  state.bellWindow = Math.max(0, bellTiming.window - (clock - bellPressedAt));
  state.relicReady = state.relicUnlocked && (state.relicCooldown <= 0 || state.executionReady);
  if (expedition?.run.id === 'tower') {
    const { floor, cleared, seed } = expedition.run;
    const draft = expedition.draft();
    state.tower = { floor, cleared, seed, build: draft.build };
    if (state.screen === 'tower-draft') state.towerDraft = draft;
  } else {
    state.tower = null;
    state.towerDraft = null;
  }
  skyState = worldSky();
  if (skyState.marketNight && lastBloodMoonWindow !== skyState.window) {
    lastBloodMoonWindow = skyState.window;
    if (state.screen === 'play' && !state.lobby) notify('子夜血月升起 · 野外妖物转强、灵石掉落翻倍，云津仙楼开启血月特场！', 4.5);
  }
  state.sky = skyState;
  state.realm = realm;
  state.cultV2 = cultV2.view(inVeinZone() ? 0.75 : 1);
  state.realmName = state.cultV2.name;
  state.economy = economy.view();
  state.ownSectName = ownSect.isFounded() ? ownSect.name() : '';
  state.companion = economy.activeCompanion();
  state.foxOwned = economy.hasCompanion('fox');
  state.flightAllowed = flightAllowed();
  state.flying = flightActive;
  const contest = wildVisit?.view().contest;
  if (contest && ['fight', 'cache'].includes(contest.stage)) updateGoal();
  if (!expedition) {
    const wildNodes = wildVisit?.nodes() ?? [];
    if (contest?.stage === 'fight') wildNodes.push({ id: 'encounter:contest', x: contest.x, z: contest.z, kind: contest.kind, name: contest.name });
    wildVisual.sync(wildNodes);
  }
  state.caveView = customRegion?.id === 'cave' ? cave.view() : null;
  if (state.caveView) state.caveDisplay = {
    swordTier: state.economy.sword.tier, bell: state.journal.includes(clues.bell), lantern: state.ending === 'carry', mirror: state.phase === 'complete',
  };
  state.customRegion = customRegion ? { id: customRegion.id, name: customRegion.name } : null;
  if (state.screen === 'world-map') {
    const maxChapter = maxUnlockedStoryChapter();
    const questSummary = Object.fromEntries(worldRegions.map((r) => [r.id, questBoard.summaryForRegion(r.id)]));
    state.worldMap = {
      currentRegionId: currentWorldRegionId(),
      selectedRegionId: selectedMapRegion,
      maxChapter,
      anomaly: activeWorldAnomaly(Date.now(), { maxChapter }),
      questSummary,
      inCombat,
      waitingForGuide: state.sectGuide === 'arrival',
    };
  } else if (state.screen === 'quests') {
    state.questsPanel = { quests: questBoard.view(), economy: state.economy, notice: panelNotice };
  } else if (state.screen === 'pavilion') {
    state.pavilionPanel = { economy: state.economy, tab: pavilionTab, inMarket: pavilionInMarket, notice: panelNotice };
  } else if (state.screen === 'auction') {
    state.auctionPanel = { ...auction.view(), notice: panelNotice };
  } else if (state.screen === 'companions') {
    state.companionPanel = { ...economy.companionView(), notice: panelNotice, restricted: activeEnemies || Boolean(expedition) };
  } else if (state.screen === 'cave-panel') {
    state.cavePanel = { ...state.caveView, selection: caveSelection, items: state.economy.items, stones: state.economy.stones, notice: panelNotice };
  }
  if (state.screen === 'expeditions') {
    state.expeditions = {
      ...cultivation.view(state.chapter, Boolean(expedition), inCombat),
      realm,
      daily: dailyLedger.today(),
      towerMode,
    };
  }
  syncMusicMode();
  hud.update(state);
  syncSectOverlay();
  lastHudAt = clock;
}

function step(dt) {
  clock += dt;
  const bonuses = economy.bonuses();
  state.skillCooldown = Math.max(0, state.skillCooldown - dt);
  state.dashCooldown = Math.max(0, state.dashCooldown - dt);
  state.counterReady = Math.max(0, state.counterReady - dt);
  state.guardReady = Math.max(0, state.guardReady - dt);
  dashAge += dt;
  state.relicCooldown = Math.max(0, state.relicCooldown - dt);
  if (!flightActive) state.spirit = Math.min(state.maxSpirit, state.spirit + dt * (9.6 + towerPerk('clarity') * 3) * bonuses.spiritRegenScale);
  comboTimer = Math.max(0, comboTimer - dt);
  invulnerable = Math.max(0, invulnerable - dt);
  flash = Math.max(0, flash - dt);
  if (state.dialogue && clock >= dialogueExpiry) advanceDialogue();
  if (state.notice && clock >= noticeExpiry) state.notice = '';

  const wish = inputDirection();
  const movingSpeed = wish.length();
  updateFlight(dt, movingSpeed);
  if (dash > 0) {
    dash = Math.max(0, dash - dt);
    velocity.copy(heading).multiplyScalar(13.4);
  } else {
    const speed = (flightActive ? 10.35 : skill || relicPulse > 0 ? 0.76 : attack ? 2.35 : 5.05) * bonuses.speedScale;
    velocity.lerp(wish.multiplyScalar(speed), 1 - Math.exp(-dt * 17));
    if (movingSpeed > 0.1 && !attack && !skill && relicPulse === 0) {
      heading.copy(wish).normalize();
      rotateActor(hero.object, heading, 1 - Math.exp(-dt * 16));
    }
  }
  const lastZ = player.z;
  moveActor(player, velocity.x * dt, velocity.z * dt, 0.38);
  if (!expedition && !customRegion) traverseCoast(lastZ);
  if (!flightActive || !flightLandingBlocked()) flightSafe.copy(player);
  heroShadow.position.copy(player).addScaledVector(THREE.Object3D.DEFAULT_UP, 0.05);
  if (!dash && queuedCounter) {
    queuedCounter = false;
    if (state.counterReady > 0) startAttack();
  }
  updateActions(dt);
  techniques.update(dt);
  for (const enemy of enemies) {
    if (state.screen !== 'play') break;
    updateEnemy(enemy, dt);
  }
  if (state.screen === 'play') {
    updateCompanion(dt, movingSpeed);
    if (!expedition) updateWildEncounters(dt);
  }
  if (expedition && state.screen === 'play') {
    expedition.tick(dt, enemiesAlive());
    if (state.screen === 'play') {
      updateFallingStar();
      updateHeavenlyMarks();
    }
  }
  const moveRatio = clamp(velocity.length() / 5.05, 0, 1);
  hero.update(dt, clock, {
    moving: moveRatio,
    attack: attack ? clamp(attack.t / attack.duration, 0.001, 1) : 0,
    skill: skill ? clamp(skill.t / castDuration, 0.001, 1) : relicPulse ? 1 - relicPulse / 0.57 : 0,
    dash: dash ? 1 - dash / 0.25 : 0, hit: flash / 0.37, dead: state.health === 0, element: state.element, combo,
  });
  realmVisuals.update(realm.rank, clock, moveRatio, state.health === 0, flightLift);
  flightVisual.update(dt, clock, player, heading, flightLift);
  const shadowScale = 0.66 * (1 - Math.min(.24, realm.rank * .055));
  heroShadow.scale.set(shadowScale, 1, shadowScale * 0.73);
  if (clock - lastHudAt > 0.08 || currentPrompt?.id !== promptAtPlayer()?.id) refreshHud();
}

function setScreen(screen) {
  state.screen = screen;
  keys.clear();
  touch.set(0, 0);
  flightTouch = false;
  sound.setPaused(screen !== 'play');
  music.setPaused(screen !== 'play');
  refreshHud();
}

function handleAction(action) {
  if (state.teleporting) return;
  if (typeof action === 'object' && action) {
    if ('flight' in action) {
      flightTouch = state.screen === 'play' && action.flight === true;
      if (flightTouch) unlockAudio();
      return;
    }
    if ('jadeImport' in action) {
      if (state.screen !== 'expeditions' || expedition || state.expeditions?.inCombat) return;
      const outcome = importJadeSlip(action.jadeImport);
      if (!outcome.ok) {
        state.jadeStatus = outcome.error;
        refreshHud();
        return;
      }
      reloadProgressStores();
      state.jadeCode = action.jadeImport.trim();
      state.jadeStatus = `玉简解封成功 · 已迁移 ${outcome.count} 项修行记录。`;
      reset(campaign.read());
      notify('玉简传功完成 · 主线、境界与战绩已同步', 3.6);
      return;
    }
    touch.set(action.moveX || 0, action.moveY || 0);
    if (touch.lengthSq() > 0.01) unlockAudio();
    return;
  }
  unlockAudio();
  if (state.screen === 'sect-map' && typeof action === 'string') {
    if (['close', 'pause', 'world-map'].includes(action)) setScreen(sectMapReturn);
    else if (action.startsWith('sect-travel:')) travelToSectLandmark(action.slice('sect-travel:'.length));
    return;
  }
  if (state.screen === 'cave-panel' && typeof action === 'string') {
    handleCaveAction(action);
    return;
  }
  if (state.screen === 'auction' && typeof action === 'string') {
    if (['close', 'pause'].includes(action)) {
      if (auction.view().leader?.id === 'player' && auction.view().phase === 'bidding') {
        panelNotice = '你当前出价最高，落槌后即可离开。';
        refreshHud();
      } else setScreen('play');
      return;
    }
    const moves = { 'auction-start': 'open', 'auction-bid': 'bid', 'auction-pass': 'pass', 'auction-next': 'next' };
    if (Object.hasOwn(moves, action) && auction[moves[action]]()) {
      panelNotice = '';
      sound.play('interact');
      refreshHud();
    }
    return;
  }
  if (state.screen === 'companions' && typeof action === 'string') {
    if (['close', 'pause', 'companions'].includes(action)) { setScreen(worldPanelReturn); return; }
    if (state.companionPanel.restricted) return;
    const [verb, id] = action.split(':');
    if (verb === 'pet-equip' && economy.equipCompanion(id === 'none' ? null : id)) {
      syncCompanion();
      panelNotice = id === 'none' ? '灵宠已入灵囊。' : `${companionSpecies[id].name}已并肩同行。`;
    } else if (verb === 'pet-hatch' && economy.hatchCompanion(id)) {
      syncCompanion();
      panelNotice = `灵契已成 · ${companionSpecies[id].name}。`;
      sound.play('pass');
    } else if (verb === 'pet-feed' && economy.companionBond(12, id, true)) {
      panelNotice = `${companionSpecies[id].name}的契缘 +12。`;
      sound.play('interact');
    }
    refreshHud();
    return;
  }
  if (state.screen === 'report' && typeof action === 'string') {
    if (action === 'report-close' || action === 'pause') {
      setScreen(reportReturnScreen);
      return;
    }
    if (action === 'report-download' && state.report?.dataUrl) {
      const link = document.createElement('a');
      link.href = state.report.dataUrl;
      link.download = `xuejin-wendao-${dailyDateKey()}.png`;
      link.click();
      state.report.status = '战报图已开始下载。';
      refreshHud();
      return;
    }
    if (action === 'report-copy' && state.report?.shareText) {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(state.report.shareText).then(() => {
          state.report.status = '战报口令与直达链接已复制。';
          refreshHud();
        }).catch(() => {
          state.report.status = '浏览器限制自动复制，可点击保存战报图分享。';
          refreshHud();
        });
      } else {
        state.report.status = '当前环境不支持自动复制，请保存战报图分享。';
        refreshHud();
      }
      return;
    }
    return;
  }
  if (state.screen === 'tower-draft' && typeof action === 'string') {
    if (action === 'tower-retire') expedition.retire();
    else if (action.startsWith('tower-pick:')) {
      const id = action.slice('tower-pick:'.length);
      if (!expedition.draft().choices.some((choice) => choice.id === id)) return;
      clearCombat(false);
      positionHero(0, expeditionOriginZ + 7);
      if (expedition.choose(id)) {
        setScreen('play');
        document.activeElement?.blur();
      }
    }
    return;
  }
  if (state.screen === 'expeditions' && typeof action === 'string') {
    if (action === 'close' || action === 'expeditions' || action === 'pause') {
      setScreen(expeditionBookReturn);
      return;
    }
    if (action === 'jade-export') {
      const code = encodeJadeSlip();
      state.jadeCode = code;
      state.jadeStatus = '已生成玉简码，可复制到其他设备导入。';
      refreshHud();
      navigator.clipboard?.writeText(code).then(() => {
        state.jadeStatus = '已生成并复制玉简码，可直接粘贴至其他设备。';
        refreshHud();
      }).catch(() => {});
      return;
    }
    if (action.startsWith('tower-mode:')) {
      const mode = action.slice('tower-mode:'.length);
      if (isChallengeMode(mode)) {
        towerMode = mode;
        refreshHud();
      }
      return;
    }
    const { inCombat } = state.expeditions;
    if (!expedition && !inCombat && action === 'daily-tower') {
      beginExpedition('tower', { dailyDate: dailyDateKey(), mode: towerMode });
      return;
    }
    if (!expedition && !inCombat && action === 'realm-breakthrough' && realm.available) {
      beginBreakthrough();
      return;
    }
    if (!expedition && !inCombat && action.startsWith('expedition:')) {
      const id = action.slice('expedition:'.length);
      if (Object.hasOwn(expeditions, id) && cultivation.unlocked(id, state.chapter)) {
        beginExpedition(id, id === 'tower' ? { mode: towerMode } : undefined);
      }
      return;
    }
    if (!expedition && !inCombat && action.startsWith('cultivate:')) {
      const result = cultivation.upgrade(action.slice('cultivate:'.length));
      if (!result) return;
      applyCharacterStats();
      const message = `${result.name} · 第 ${result.level} 阶${result.saved ? '' : '（仅此会话有效）'}`;
      state.cultivationNotice = message;
      notify(message, 3.5);
      refreshHud();
    }
    return;
  }
  if (typeof action === 'string' && action.startsWith('training:') && state.screen === 'training') {
    const selected = action.slice(9);
    if (!isTraining(selected)) return;
    state.training = selected;
    campaign.chooseTraining(selected);
    state.saveStatus = campaign.status;
    setScreen('play');
    notify(selected === 'flow' ? '已修习 · 行云印' : '已修习 · 镇岳印', 2.4);
    refreshHud();
    return;
  }
  if (['world-map', 'quests', 'pavilion'].includes(state.screen) && typeof action === 'string') {
    if (action === 'close' || action === 'pause' || action === state.screen) {
      setScreen(worldPanelReturn);
      return;
    }
    if (action.startsWith('world-select:')) {
      selectedMapRegion = action.slice('world-select:'.length);
      refreshHud();
      return;
    }
    if (action.startsWith('world-teleport:')) {
      const targetId = action.slice('world-teleport:'.length);
      teleportToRegion(targetId);
      return;
    }
    if (action.startsWith('quest-accept:')) {
      const res = questBoard.accept(action.slice('quest-accept:'.length));
      panelNotice = res.ok ? `已接取悬赏：${res.quest.title}` : res.error;
      if (res.ok) sound.play('interact');
      refreshHud();
      return;
    }
    if (action.startsWith('quest-claim:')) {
      panelNotice = claimSectQuest(action.slice('quest-claim:'.length)).message;
      refreshHud();
      return;
    }
    if (action === 'sect-promote') {
      const res = economy.promoteSectRank();
      panelNotice = res.ok ? `恭喜晋升「${res.rank.name}」！获赠俸禄 ${res.rank.stipend} 灵石，藏宝阁已开至第 ${res.rank.pavilionFloor} 层。` : res.error;
      if (res.ok) sound.play('breakthrough');
      refreshHud();
      return;
    }
    if (action.startsWith('pavilion-tab:')) {
      pavilionTab = action.slice('pavilion-tab:'.length);
      panelNotice = '';
      refreshHud();
      return;
    }
    if (action.startsWith('shop-buy:')) {
      const res = economy.buyItem(action.slice('shop-buy:'.length), { discount: pavilionInMarket ? 0.9 : 1 });
      panelNotice = res.ok ? `已购入 ${res.item.name} ×1（花费 ${res.cost} 灵石）。` : res.error;
      if (res.ok) {
        sound.play('interact');
        if (pavilionInMarket) notifyQuestUpdates(questBoard.record('market_trade', 1));
      }
      refreshHud();
      return;
    }
    if (action.startsWith('shop-manual:')) {
      const res = economy.buyManual(action.slice('shop-manual:'.length));
      panelNotice = res.ok ? `已研习 ${res.manual.name}！战力与身法即刻生效。` : res.error;
      if (res.ok) sound.play('breakthrough');
      refreshHud();
      return;
    }
    if (action.startsWith('craft-recipe:')) {
      const res = economy.craftRecipe(action.slice('craft-recipe:'.length));
      panelNotice = res.ok
        ? `丹成开炉！获得 ${res.outputItem.name} ×${res.produced ?? res.recipe.quantity}${res.extra ? '（丹霞丹火增产 +1）' : ''}。`
        : res.error;
      if (res.ok) sound.play('pass');
      refreshHud();
      return;
    }
    if (action === 'forge-sword') {
      const res = economy.forgeNextSword();
      panelNotice = res.ok ? `重铸大成！本命飞剑进阶为「${res.sword.name}」。` : res.error;
      if (res.ok) {
        applyCharacterStats();
        sound.play('breakthrough');
      }
      refreshHud();
      return;
    }
    if (action.startsWith('sell-item:')) {
      const res = economy.sellItem(action.slice('sell-item:'.length), 1, { bonus: pavilionInMarket ? 1.25 : 1 });
      panelNotice = res.ok ? `已出售 ${res.item.name} ×${res.qty}，获 ${res.earned} 灵石。` : res.error;
      if (res.ok) {
        sound.play('interact');
        if (pavilionInMarket) notifyQuestUpdates(questBoard.record('market_trade', 1));
      }
      refreshHud();
      return;
    }
    if (action.startsWith('use-item:')) {
      useConsumable(action.slice('use-item:'.length));
      panelNotice = state.notice || '已使用。';
      refreshHud();
      return;
    }
    if (!['world-map', 'quests', 'pavilion', 'companions'].includes(action)) return;
  }
  switch (action) {
    case 'lobby-go-goal': {
      if (!state.lobby) return;
      const goalId = computeSectLobbyGoal()[2];
      if (goalId) walkToLobbyLandmark(goalId);
      return;
    }
    case 'open-cultivation':
      if (!expedition && ['play', 'pause'].includes(state.screen)) openSectOrder('cultivation');
      return;
    case 'sect-order':
      if (sectOrderOpen) closeSectOrder();
      else if (['play', 'pause'].includes(state.screen) && !expedition) openSectOrder();
      return;
    case 'closure-close':
      closureData = null;
      refreshHud();
      return;
    case 'return-sect':
    case 'closure-return':
      if (expedition || enemiesAlive() > 0) {
        notify('脱离战斗后方可御剑返回青冥主峰。', 2.2);
        return;
      }
      closureData = null;
      teleportToRegion('sect');
      return;
    case 'companions':
      if (['play', 'pause', 'chapter-end', 'win', 'pavilion'].includes(state.screen)) {
        if (state.screen !== 'pavilion') worldPanelReturn = state.screen;
        panelNotice = '';
        setScreen('companions');
      }
      return;
    case 'world-map':
    case 'quests':
    case 'pavilion':
      if (action === 'world-map' && state.lobby && customRegion?.id === 'sect'
        && ['play', 'pause', 'quests', 'pavilion'].includes(state.screen)) {
        if (!sectOrderOpen) openSectMap();
        return;
      }
      if (['play', 'pause', 'chapter-end', 'win', 'world-map', 'quests', 'pavilion'].includes(state.screen) && !expedition) {
        if (state.screen === action) {
          setScreen(worldPanelReturn);
          return;
        }
        if (!['world-map', 'quests', 'pavilion'].includes(state.screen)) worldPanelReturn = state.screen;
        panelNotice = '';
        if (action === 'world-map') selectedMapRegion = currentWorldRegionId();
        if (action === 'pavilion') pavilionInMarket = customRegion?.id === 'market';
        setScreen(action);
      }
      return;
    case 'expeditions':
      if (['play', 'pause', 'chapter-end', 'win'].includes(state.screen)) {
        expeditionBookReturn = state.screen;
        state.cultivationNotice = '';
        state.jadeStatus = '';
        setScreen('expeditions');
      }
      return;
    case 'open-report':
      if (activeReport && ['expedition-end', 'chapter-end', 'win'].includes(state.screen)) {
        const rank = computeReportRank(activeReport);
        const payload = { ...activeReport, rank };
        reportReturnScreen = state.screen;
        state.report = {
          dataUrl: renderReportCard(payload),
          shareText: formatShareText(payload),
          status: '',
        };
        setScreen('report');
      }
      return;
    case 'expedition-retry':
      if (expedition && state.screen === 'expedition-end') {
        if (expedition.run.id === 'breakthrough') beginBreakthrough();
        else if (expedition.run.id === 'tower') beginExpedition('tower', { dailyDate: towerDailyDate, mode: towerMode });
        else beginExpedition(expedition.run.id);
      }
      return;
    case 'expedition-return':
      if (expedition && ['expedition-end', 'pause'].includes(state.screen)) returnFromExpedition();
      return;
    case 'restart': {
      if (expedition) return;
      const saved = ['death', 'pause'].includes(state.screen) ? campaign.read() : null;
      if (!saved && ['win', 'chapter-end'].includes(state.screen)) campaign.clear();
      reset(saved);
      sound.setPaused(false);
      music.setPaused(false);
      return;
    }
    case 'continue':
      if (state.screen === 'chapter-end' && state.ending && state.chapter === 2) reset(saveCheckpoint('tide'));
      return;
    case 'training':
      if (expedition) return;
      if (state.screen === 'training') { setScreen('play'); return; }
      if (!state.relicUnlocked || !['play', 'pause'].includes(state.screen)) return;
      if (!state.trainingAvailable) {
        notify('平息战斗后再切换修行印。', 2.2);
        refreshHud();
        return;
      }
      setScreen('training');
      return;
    case 'mute': sound.setMuted(!sound.muted); music.setMuted(sound.muted); state.muted = sound.muted; refreshHud(); return;
    case 'resume': if (!['win', 'chapter-end', 'death', 'expedition-end'].includes(state.screen)) setScreen('play'); return;
    case 'pause':
    case 'help':
    case 'map': {
      if (action === 'pause' && sectOrderOpen) { closeSectOrder(); return; }
      if (['win', 'chapter-end', 'death', 'expedition-end'].includes(state.screen) || (expedition && action === 'map')) return;
      const current = state.screen;
      setScreen(current === action || (action === 'pause' && current !== 'play') ? 'play' : action);
      return;
    }
    case 'dialogue': advanceDialogue(); refreshHud(); return;
  }
  if (state.screen !== 'play') return;
  switch (action) {
    case 'attack': startAttack(); break;
    case 'skill': startSkill(); break;
    case 'dash': startDash(); break;
    case 'interact': interact(); break;
    case 'relic': ringRelic(); break;
    default:
      if (typeof action === 'string' && action.startsWith('use-item:')) {
        useConsumable(action.slice('use-item:'.length));
        return;
      }
      if (typeof action === 'string' && action.startsWith('element:')) {
        const selected = action.slice(8);
        if (elementData[selected] && selected !== state.element) {
          state.element = selected;
          sound.play('element', selected);
          fx.burst(player.clone().setY(1.1), elementData[selected].color, 12, 1.35);
          notify(`切换 · ${elementData[selected].skill}`, 1.45);
        }
      }
  }
  refreshHud();
}

const keyActions = {
  KeyJ: 'attack', KeyE: 'skill', Space: 'dash', KeyQ: 'relic', KeyF: 'interact',
  Digit1: 'element:frost', Digit2: 'element:fire', Digit3: 'element:thunder',
  Digit4: 'use-item:heal_pill', Digit5: 'use-item:spirit_pill', Digit6: 'use-item:thunder_talisman',
  Escape: 'pause', KeyH: 'help', Tab: 'map', KeyM: 'mute', KeyR: 'training', KeyB: 'expeditions',
  KeyG: 'world-map', KeyV: 'quests', KeyC: 'pavilion', KeyP: 'companions', KeyO: 'sect-order',
};
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);

addEventListener('keydown', (event) => {
  if (event.target?.matches?.('input, textarea') && event.code !== 'Escape') return;
  if (event.altKey || event.metaKey || event.ctrlKey || (event.code === 'Tab' && state.screen !== 'play' && event.target.closest?.('button'))) return;
  if (state.screen === 'tower-draft' && /^Digit[123]$/.test(event.code)) {
    event.preventDefault();
    const choice = expedition.draft().choices[Number(event.code.at(-1)) - 1];
    if (choice && !event.repeat) handleAction(`tower-pick:${choice.id}`);
    return;
  }
  const action = keyActions[event.code];
  if (!action && !movementKeys.has(event.code)) return;
  if (event.code === 'Space' && event.target.closest?.('button')) return;
  event.preventDefault();
  if (movementKeys.has(event.code)) {
    if (state.screen === 'play') {
      keys.add(event.code);
      unlockAudio();
    }
    return;
  }
  if (!event.repeat || (action === 'attack' && state.screen === 'play')) handleAction(action);
});
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('blur', () => {
  keys.clear();
  touch.set(0, 0);
  flightTouch = false;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.screen === 'play') setScreen('pause');
});
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.pointerType === 'touch' || state.screen !== 'play') return;
  unlockAudio();
  pointer.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3());
  if (state.lobby || state.peacefulSectRoom) {
    if (hit && customRegion) {
      const b = customRegion.bounds;
      hit.x = clamp(hit.x, b.minX + .6, b.maxX - .6);
      hit.z = clamp(hit.z, b.minZ + .6, b.maxZ - .6);
      customRegion.constrainPoint?.(hit, .6);
      const { x: cx, z: cz } = hit;
      // Clicking a landmark can auto-walk. Region entrances still require interaction.
      let clickedLandmark = null;
      let bestDist = 2.0;
      for (const item of customInteractions()) {
        const d = Math.hypot(item.x - cx, item.z - cz);
        if (d < bestDist) {
          bestDist = d;
          clickedLandmark = item;
        }
      }
      if (clickedLandmark && state.lobby) {
        walkToLobbyLandmark(clickedLandmark.id);
      } else {
        lobbyWalkInteractId = clickedLandmark?.id ?? null;
        lobbyWalkTarget = new THREE.Vector3(clickedLandmark?.x ?? cx, 0, clickedLandmark?.z ?? cz);
        fx.charge(lobbyWalkTarget, 0x9ef7dc);
      }
    }
    return;
  }
  if (hit) hit.sub(player).setY(0).normalize();
  startAttack(hit && hit.lengthSq() > 0 ? hit : undefined);
});

function resize() {
  const aspect = innerWidth / innerHeight;
  baseHeight = aspect < 0.85 ? 19.2 : 18.7;
  renderer.setPixelRatio(softwareGraphics ? 0.72 : Math.min(devicePixelRatio, aspect < 0.85 ? 1.22 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  setProjection();
}
function setProjection() {
  const half = (baseHeight + zoom) / 2;
  const aspect = innerWidth / innerHeight;
  camera.left = -half * aspect;
  camera.right = half * aspect;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

function updateCamera(dt) {
  const terminal = state.phase === 'win' || state.phase === 'complete';
  const sect = !expedition && (customRegion?.id === 'sect' || customRegion?.id === 'own-sect');
  const lead = sect ? 6.4 : customRegion?.room ? 1.65 : terminal ? 1.8 : state.phase === 'approach' ? 3.5 : 3.15;
  cameraTarget.copy(player).addScaledVector(forward, lead);
  if (impactBeat?.kind === 'execution' && !reducedMotion.matches) cameraTarget.lerp(impactBeat.point, .36);
  if (!customRegion && !expedition && state.phase === 'approach' && player.distanceTo(shrine) < 14) {
    cameraTarget.x = THREE.MathUtils.lerp(player.x, shrine.x, 0.18);
  }
  cameraTarget.y = 0.42;
  focus.lerp(cameraTarget, 1 - Math.exp(-dt * 3.6));
  trauma = Math.max(0, trauma - dt * 2.0);
  const shake = reducedMotion.matches ? 0 : trauma * trauma * 0.47;
  camera.position.copy(focus).add(cameraOffset);
  camera.position.addScaledVector(right, Math.sin(clock * 73) * shake);
  camera.position.y += Math.cos(clock * 91) * shake * 0.5;
  camera.lookAt(focus);
  const northernAir = THREE.MathUtils.smoothstep(-focus.z, 24, 50);
  const shadowZ = expedition || customRegion ? focus.z : Math.min(-7, focus.z);
  moon.target.position.z = shadowZ;
  moon.position.z = shadowZ + 16;
  if (expedition) scene.fog.color.copy(expeditionFog[expedition.run.id]);
  else if (customRegion) scene.fog.color.setHex(customRegion.fogColor);
  else scene.fog.color.copy(southFog).lerp(northFog, northernAir).lerp(tideFog, THREE.MathUtils.smoothstep(-focus.z, 62, 77));
  scene.fog.density = sect ? 0.008 : customRegion?.id === 'mist-sea' ? mistSea.view().fogDensity : 0.017;
  const secondForm = boss && secondForms[boss.kind];
  bossMood = THREE.MathUtils.lerp(bossMood, secondForm && boss.phase === 2 && boss.hp > 0 ? 1 : 0, 1 - Math.exp(-dt * 4));
  moon.color.copy(moonlight);
  const outdoors = !expedition && customRegion?.id !== 'cave' && (customRegion?.room?.outdoor ?? true);
  if (sect) {
    scene.background.copy(scene.fog.color);
    hemiLight.color.setHex(0xd6fff6);
    hemiLight.groundColor.setHex(0x4a7365);
    hemiLight.intensity = 2.45;
    moon.intensity = 2.85;
    moon.color.setHex(0xfff0cc);
  } else if (outdoors) {
    hemiLight.color.setHex(0xbad4f0);
    hemiLight.groundColor.setHex(0x2d3c52);
    skyTintColor.setHex(skyState.fogTint);
    scene.fog.color.lerp(skyTintColor, skyState.marketNight ? .46 : .24);
    scene.background.copy(scene.fog.color);
    hemiLight.intensity = 1.85 * skyState.light;
    moon.intensity = 2.55 * skyState.light;
    if (skyState.moon > .01) moon.color.lerp(bloodMoonColor, skyState.moon * .54);
  } else {
    hemiLight.color.setHex(0xbad4f0);
    hemiLight.groundColor.setHex(0x2d3c52);
    hemiLight.intensity = 1.85;
    moon.intensity = 2.55;
  }
  if (secondForm && bossMood > .01) {
    scene.fog.color.lerp(secondForm.fog, bossMood * .74);
    moon.color.lerp(secondForm.light, bossMood * .58);
  }
  const desired = sect ? (state.lobby ? 4.0 : 1.3) : customRegion?.room ? -1.4 : impactBeat?.kind === 'execution' && !reducedMotion.matches ? -1.8
    : state.phase === 'tide-warden' ? 1.85 : state.phase === 'warden' ? 1.62 : state.phase === 'boss' ? 1.26 : dash > 0 ? 0.44 : 0;
  zoom = THREE.MathUtils.lerp(zoom, desired, 1 - Math.exp(-dt * 6));
  setProjection();
}

function positionLobbyCue(target) {
  const height = target.height ?? (target.z > 5.5 ? 1.0 : 2.35);
  lobbyCuePoint.set(target.x, groundHeight(target.x, target.z) + height, target.z).project(camera);
  hud.positionLobbyCue((lobbyCuePoint.x + 1) * innerWidth * .5, (1 - lobbyCuePoint.y) * innerHeight * .5);
}

syncCompanion();
reset(campaign.read());
resize();
updateCamera(1);
renderer.render(scene, camera);

let lastFrame = performance.now();
let worldClock = 0;
let frameCount = 0;
let recentFrame = 0;
function frame(now) {
  const raw = Math.max(0, (now - lastFrame) / 1000);
  const dt = Math.min(raw, 0.14);
  lastFrame = now;
  recentFrame = recentFrame ? recentFrame * 0.94 + raw * 0.06 : raw;
  frameCount += 1;
  if (!freezeForCapture) {
    if (state.screen === 'auction' && !document.hidden) {
      auction.tick(dt);
      if (now >= auctionHudAt) {
        auctionHudAt = now + 125;
        refreshHud();
      }
    }
    if ((state.screen === 'cave-panel' || sectOrderOpen) && now >= nextCaveUpdate) {
      nextCaveUpdate = now + 950;
      if (sectOrderOpen) syncSectOverlay();
      else refreshHud();
    }
    if (impactBeat) {
      impactBeat.remaining -= dt;
      if (impactBeat.remaining <= 0) {
        impactBeat = undefined;
        delete game.dataset.impact;
      }
    }
    const playing = state.screen === 'play' && !sectOrderOpen;
    const animating = playing || ['death', 'win', 'chapter-end', 'expedition-end'].includes(state.screen);
    if (playing) {
      const steps = Math.max(1, Math.ceil(dt / 0.035));
      for (let index = 0; index < steps && state.screen === 'play'; index++) {
        const slice = dt / steps;
        const slow = hitstop > 0;
        hitstop = Math.max(0, hitstop - slice);
        step(slice * (slow ? 0.24 : 1));
      }
    }
    if (state.screen === 'death' || (state.screen === 'expedition-end' && state.health === 0)) {
      hero.update(dt, worldClock, { moving: 0, attack: 0, skill: 0, dash: 0, hit: 0, dead: true, element: state.element, combo });
      realmVisuals.update(realm.rank, worldClock, 0, true);
    } else if (animating && !playing) {
      realmVisuals.update(realm.rank, worldClock, 0, false);
    }
    if (animating) worldClock += dt;
    if (!expedition) wildVisual.update(animating ? dt : 0, worldClock);
    if (expedition) expeditionWorld.update(animating ? dt : 0, expedition.run);
    else if (customRegion) customRegion.update(animating ? dt : 0, worldClock, player, state);
    else {
      if (worldPhase !== state.phase) {
        worldPhase = state.phase;
        world.update(0, worldClock, state.phase, state);
      }
      world.update(animating ? dt : 0, worldClock, state.phase, state);
    }
    relayKeeper.object.visible = !expedition && !customRegion && player.z < -20;
    if (relayKeeper.object.visible) {
      const nearRelay = player.distanceToSquared(relayKeeper.object.position) < 13;
      relayKeeper.update(animating ? dt : 0, worldClock, nearRelay);
    }
    if (tideKeeper) {
      tideKeeper.object.visible = !expedition && !customRegion && state.chapter === 3 && player.z > -89;
      if (tideKeeper.object.visible) tideKeeper.update(animating ? dt : 0, worldClock, player.distanceToSquared(tideKeeper.object.position) < 11);
    }
    const landmark = activeLandmark();
    const lobbyGuidePoint = state.lobby && state.screen === 'play'
      ? (lobbyWalkTarget || (landmark ? lobbyGuideVec.set(landmark.x, 0, landmark.z) : null))
      : null;
    fx.landmark(state.lobby ? lobbyGuidePoint : landmark, worldClock, !!currentPrompt);
    if (lobbyGuidePoint) {
      const dist = Math.hypot(lobbyGuidePoint.x - player.x, lobbyGuidePoint.z - player.z);
      lobbyGuideTrail.visible = dist > 2.4;
      if (lobbyGuideTrail.visible) {
        const phase = (worldClock * 0.65) % 1;
        for (let i = 0; i < guideBeads.length; i++) {
          const t = ((i + phase) / guideBeads.length);
          const bx = THREE.MathUtils.lerp(player.x, lobbyGuidePoint.x, t);
          const bz = THREE.MathUtils.lerp(player.z, lobbyGuidePoint.z, t);
          const by = groundHeight(bx, bz) + 0.24 + Math.sin(t * Math.PI) * 0.16;
          guideBeads[i].position.set(bx, by, bz);
          guideBeads[i].rotation.y = worldClock * 2.2 + i;
          const sc = 0.65 + Math.sin(t * Math.PI) * 0.55;
          guideBeads[i].scale.setScalar(sc);
        }
      }
    } else {
      lobbyGuideTrail.visible = false;
    }
    fx.update(animating ? dt : 0, worldClock);
    updateCamera(dt);
    if (state.lobbyCue && state.screen === 'play' && !state.dialogue && (currentPrompt || landmark)) {
      positionLobbyCue(currentPrompt || landmark);
    }
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);

if (import.meta.env.DEV || import.meta.env.VITE_GAME_QA === '1') {
  window.__SNOWBOUND_QA__ = {
    read: () => ({
      phase: state.phase, screen: state.screen, prompt: state.prompt, health: state.health, spirit: state.spirit,
      player: { x: player.x, z: player.z, heading: hero.object.rotation.y },
      element: state.element, relic: state.relicUnlocked, lantern: state.lanternUsed,
      chapter: state.chapter, checkpoint: state.checkpoint, saveStatus: state.saveStatus, echoes: [...state.echoes],
      ending: state.ending, route: state.route, tideLow: state.tideLow, tideGust: state.tideGust, tideWard: state.tideWard, warning: state.warning, training: state.training, counterReady: state.counterReady, guardReady: state.guardReady, journal: state.journal.map((entry) => entry.title),
      enemies: enemies.map((enemy) => ({ kind: enemy.kind, hp: enemy.hp, phase: enemy.phase, poise: Math.round(enemy.poise), mark: enemy.mark?.element, stage: enemy.stage, timer: enemy.t, x: enemy.actor.object.position.x, z: enemy.actor.object.position.z })),
      drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      frameCount, frameMs: Math.round(recentFrame * 1000), dpr: renderer.getPixelRatio(), graphics: graphicsName, softwareGraphics,
      cooldowns: { skill: state.skillCooldown, dash: state.dashCooldown, relic: state.relicCooldown },
      notice: state.notice, invulnerable,
      expedition: expedition ? { ...expedition.run, starWarning: fallingStar?.active ?? false, heavenlyMarks: heavenlyMarks.size } : null,
      cultivation: characterStats(),
      realm: { ...realm },
      currentRegion: currentWorldRegionId(),
      economy: economy.view(),
      auction: state.screen === 'auction' ? auction.view() : null,
      ambush: economy.roadAmbush(),
      flight: { active: flightActive, lift: flightLift, allowed: flightAllowed() },
      sky: { phase: skyState.phase, label: skyState.label, marketNight: skyState.marketNight, lootScale: skyState.lootScale },
      cave: state.caveView,
      wild: wildVisit ? { ...wildVisit.view(), nodes: wildVisit.nodes() } : null,
      companion: { ...economy.companionView(), casts: companionCasts, finds: companionFinds, drops: stoneDrops.count, hint: lastCompanionHint },
      musicMode,
      combat: { ...techniques.status(), preciseBells, executions, bellWindow: state.bellWindow, executionReady: state.executionReady },
    }),
    freeze: (frozen) => { freezeForCapture = frozen; },
  };
}
