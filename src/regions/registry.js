export const worldRegions = [
  {
    id: 'sect',
    name: '照雪剑宗',
    subtitle: '宗门山门 · 传送枢纽',
    kind: 'sect',
    x: 235,
    y: 445,
    realmHint: '炼气可入',
    summary: '许青砚师门所在。广场设九州传送阵、任务殿悬赏碑、藏宝阁、演武台与后山洞府，是修行与补给之所。',
    features: ['任务殿赚灵石', '藏宝阁与炼丹铸剑', '演武场宗门大比', '洞府聚灵领俸禄'],
    lazy: true,
    load: () => import('./sect-world.js'),
  },
  {
    id: 'market',
    name: '云津坊市',
    subtitle: '仙家集市 · 灵材商贸',
    kind: 'market',
    x: 475,
    y: 515,
    realmHint: '炼气可入',
    summary: '山海交界处的散修坊市。灯火彻夜不歇，可将猎妖所得内丹与灵草高价出手，也能淘到打折丹符与奇珍。',
    features: ['灵材收购换灵石', '坊市特惠丹符', '云津仙楼实时报价与稀世拍品'],
    lazy: true,
    load: () => import('./market-world.js'),
  },
  {
    id: 'cave', name: '九曲洞府', subtitle: '灵田与聚灵台', kind: 'cave', x: 86, y: 330,
    realmHint: '炼气可入', summary: '照雪剑宗后山崖洞。栽培三色灵草、升炼洞府灵脉，也可观赏随行法宝。',
    features: ['离线药园', '三阶灵脉', '炼丹真火炉与本命剑架'], lazy: true, load: () => import('./cave-world.js'),
  },
  {
    id: 'own-sect',
    name: '自建仙宗',
    subtitle: '开宗立派 · 专属山门',
    kind: 'sect',
    x: 325,
    y: 355,
    realmHint: '360 灵石立宗',
    summary: '自立山门开辟的专属 2.5D 宗门驻地。自定宗名与旗色，升级聚灵主脉、药矿坊、炼器宝库与传功堂，招徒委派赚灵石。',
    features: ['自定义宗名与旗色', '离线灵脉税收', '招徒外出历练', '护山镇宗印'],
    lazy: true,
    load: () => import('./own-sect-world.js'),
  },
  {
    id: 'alchemy-sect',
    name: '丹霞赤焰谷',
    subtitle: '丹火宗门 · 炼丹增产',
    kind: 'sect',
    x: 245,
    y: 555,
    realmHint: '炼气可入',
    summary: '南麓地火灵脉汇聚之谷。拜入丹霞赤焰谷可习得丹火真传：开炉炼丹额外多成一枚丹药，玄火术法伤害大增。',
    features: ['拜入丹火流', '炼丹产量 +1', '玄火伤害 +18%', '丹火台切磋炎璃'],
    lazy: true,
    load: () => import('./alchemy-sect-world.js'),
  },
  {
    id: 'thunder-sect',
    name: '九霄雷音阁',
    subtitle: '雷符宗门 · 天雷引符',
    kind: 'sect',
    x: 870,
    y: 310,
    realmHint: '炼气可入',
    summary: '东崖雷云缭绕之巅。拜入九霄雷音阁可习得雷符秘传：九霄引雷符追加第四道落雷并大幅增伤，惊雷术法愈加凌厉。',
    features: ['拜入雷符流', '引雷符 +1 雷 +25% 伤', '惊雷伤害 +18%', '雷台切磋青霄'],
    lazy: true,
    load: () => import('./thunder-sect-world.js'),
  },
  {
    id: 'cold-mountain',
    name: '寒灯山',
    subtitle: '主线一章 · 寒灯引',
    kind: 'story',
    chapter: 1,
    x: 420,
    y: 345,
    realmHint: '炼气境',
    summary: '师父许青砚传音中断之地。循山道查探镇妖祭坛、取回镇魂铃，与守印石傀一战并开启山门。',
    features: ['镇妖祭坛', '听雪灯', '守印石傀', '霜魈与烬魈'],
    lazy: false,
  },
  {
    id: 'mist-reef',
    name: '寒霜妖林',
    subtitle: '野外灵脉 · 采药狩猎',
    kind: 'wilds',
    x: 685,
    y: 385,
    realmHint: '炼气～筑基',
    summary: '寒灯山东麓的古林灵脉。盛产寒霜灵草与寒铁精髓，常有妖群与林间妖王出没，适合刷取灵石、内丹与悬赏。',
    features: ['寒霜灵草采集', '寒铁灵矿脉', '巡逻妖群掉灵石', '林间妖王祭坛与灵狐奇遇'],
    lazy: true,
    load: () => import('./wilds-world.js'),
  },
  {
    id: 'north-snow',
    name: '雪线以北',
    subtitle: '主线二章 · 断霜封雪',
    kind: 'story',
    chapter: 2,
    x: 455,
    y: 205,
    realmHint: '炼气～筑基',
    summary: '穿过山门后的极寒雪原。在雪驿遇见等父亲回家的阿芒，唤醒鸣霜碑与回雷盘，于封雪台唤回执灯人裴照。',
    features: ['雪驿与阿芒', '断霜桥', '元素回声机关', '执灯人·裴照'],
    lazy: false,
  },
  {
    id: 'tide-temple',
    name: '潮生观',
    subtitle: '主线三章 · 潮退见山',
    kind: 'story',
    chapter: 3,
    x: 735,
    y: 165,
    realmHint: '筑基～金丹',
    summary: '雪线极北的海隅古观。可择西线引潮水道或东线风铃栈道入观，归还盐九漂流信，与听潮使无晦交锋。',
    features: ['引潮水道 / 风铃栈道', '盐九与漂流信', '听潮使·无晦', '澄潮镜'],
    lazy: false,
  },
  {
    id: 'mist-sea',
    name: '沉舟雾海',
    subtitle: '第四章 · 踏剑冻浪',
    kind: 'wilds',
    x: 898,
    y: 86,
    realmHint: '筑基～金丹',
    summary: '潮生观东北的无边雾海。以寒霜术法冻浪成桥或踏剑飞海，点亮三座古礁残灯驱散迷雾，与沉舟渡人沧溟一战并启封许青砚的海上残信。',
    features: ['寒霜冻浪造冰桥', '踏剑飞渡海沟', '三座灯塔照雾', '沉舟渡人·沧溟'],
    lazy: true,
    load: () => import('./mist-sea-world.js'),
  },
  {
    id: 'tower-peak',
    name: '问剑雪塔',
    subtitle: '宗门试炼 · 肉鸽爬塔',
    kind: 'trial',
    expeditionId: 'tower',
    x: 205,
    y: 230,
    realmHint: '全境界',
    summary: '照雪剑宗北峰古塔。逐层破阵、三选一道箓构筑流派，赚取大量灵砂、道行与灵石，并可生成问道战报。',
    features: ['九种道箓流派', '五层镇塔首领', '每日同种挑战', '问道战报'],
    lazy: false,
  },
];

export const worldRoutes = [
  ['sect', 'cold-mountain'],
  ['sect', 'cave'],
  ['sect', 'own-sect'],
  ['own-sect', 'market'],
  ['sect', 'market'],
  ['sect', 'alchemy-sect'],
  ['sect', 'tower-peak'],
  ['alchemy-sect', 'market'],
  ['market', 'cold-mountain'],
  ['market', 'mist-reef'],
  ['cold-mountain', 'mist-reef'],
  ['cold-mountain', 'north-snow'],
  ['north-snow', 'tide-temple'],
  ['north-snow', 'tower-peak'],
  ['mist-reef', 'tide-temple'],
  ['mist-reef', 'thunder-sect'],
  ['tide-temple', 'thunder-sect'],
  ['tide-temple', 'mist-sea'],
];

const ambushRoad = { id: 'black-road', name: '断雪古道', kind: 'wilds', lazy: true, load: () => import('./ambush-world.js') };
const regionIndex = new Map([...worldRegions, ambushRoad].map((item) => [item.id, item]));

export function getRegion(id) {
  return regionIndex.get(id) ?? null;
}

export function isRegionUnlocked(region, { maxChapter = 1 } = {}) {
  if (!region) return false;
  if (region.kind === 'story') return (region.chapter ?? 1) <= Math.max(1, maxChapter);
  return true;
}

const anomalyPool = [
  {
    regionId: 'mist-reef',
    title: '寒霜妖林 · 妖气暴涨',
    detail: '妖林北端灵脉异动，此时斩妖与采矿额外获得灵石，林间妖王必掉寒铁精髓。',
    bonusStones: 35,
    bonusMaterial: 'cold_iron',
  },
  {
    regionId: 'cold-mountain',
    title: '寒灯山 · 寒潮凝灵',
    detail: '山道古阵灵气外溢，清剿妖物可获得额外灵石与妖兽内丹。',
    bonusStones: 28,
    bonusMaterial: 'monster_core',
  },
  {
    regionId: 'north-snow',
    title: '雪线以北 · 冰原灵雪',
    detail: '断霜桥北岸降下灵雪，战斗额外掉落灵石与寒霜灵草。',
    bonusStones: 38,
    bonusMaterial: 'frost_herb',
  },
  {
    regionId: 'tide-temple',
    title: '潮生观 · 潮汐涌宝',
    detail: '观外海潮卷来灵脉碎晶，清剿潮卫与首领将获得双倍灵石赏格。',
    bonusStones: 45,
    bonusMaterial: 'cold_iron',
  },
];

export function activeWorldAnomaly(nowMs = Date.now(), { maxChapter = 1 } = {}) {
  const unlocked = anomalyPool.filter((item) => isRegionUnlocked(getRegion(item.regionId), { maxChapter }));
  const list = unlocked.length ? unlocked : [anomalyPool[0]];
  const windowId = Math.floor(Math.max(0, nowMs) / (30 * 60 * 1000));
  const selected = list[windowId % list.length];
  return { ...selected, windowId };
}
