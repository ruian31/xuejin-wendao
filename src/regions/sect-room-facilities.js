export const sectFacilityRooms = [
  {
    id: 'sect-room-pavilion', entrance: 'sect-pavilion', name: '藏宝阁', size: [18.6, 16.8], palette: 'plum',
    guide: '左侧柜台兑换丹药，右侧经架查阅功法，正厅剑架办理铸剑与锻造。',
    stations: [
      { id: 'room-treasury-counter', use: 'sect-pavilion', name: '丹药柜台', x: -5.35, z: .7, model: 'table' },
      { id: 'room-treasury-books', use: 'sect-pavilion', name: '功法经架', x: 5.35, z: -2.3, model: 'shelf' },
      { id: 'room-treasury-swords', use: 'sect-pavilion', tab: 'forge', name: '剑器陈列', x: 0, z: -5.35, model: 'swords' },
    ],
    decor: [['shelf', -7.3, -5.65, 1.13], ['shelf', 7.3, -5.65, 1.13], ['crate', 6.7, 3.9, 1.2], ['table', -3.8, -4.0, .82]],
    people: [{ x: -5.1, z: -.85, color: 0xaa847e }],
  },
  {
    id: 'sect-room-order-pillar', entrance: 'sect-order-pillar', name: '宗门谱碑堂', size: [14.6, 16.2], palette: 'slate',
    guide: '沿石路到宗谱碑前核对宗门身份，右侧执事负责开宗立派。',
    stations: [
      { id: 'room-sect-register', use: 'sect-order-pillar', orderTab: 'identity', name: '宗门谱碑', x: 0, z: -4.35, model: 'monolith' },
      { id: 'room-sect-founder', use: 'sect-order-pillar', orderTab: 'own-sect', name: '立宗执事', x: 4.35, z: 1.25, model: 'table' },
      { id: 'room-sect-scroll', name: '门规石刻', x: -4.3, z: -.25, model: 'board', description: '石刻记着外门入册、内门传剑与自立山门的旧例。' },
    ],
    decor: [['shrine', -4.55, -5.8, .88], ['shrine', 4.55, -5.8, .88], ['shelf', -4.7, 4.4, .75]],
    people: [{ x: 4.35, z: -.25, color: 0x889fbc }],
  },
  {
    id: 'sect-room-duel', entrance: 'sect-duel', name: '演武场', outdoor: true, size: [22.5, 20.2], palette: 'amber',
    guide: '中央沙地供同门切磋，右侧的机关木桩可以反复试招。',
    stations: [
      { id: 'room-duel-challenge', use: 'sect-duel', foeSpawn: [0, -5.25], name: '与同门切磋', x: -4.75, z: -.35, model: 'board' },
      { id: 'room-duel-dummy', use: 'sect-dummy', foeSpawn: [7.25, -1.6], name: '机关木桩', x: 6.15, z: .35, model: 'dummy' },
    ],
    decor: [['ring', 0, -2.3, 4.2], ['swords', -6.3, -6.9, .9], ['swords', 6.2, -6.7, .9], ['crate', -8.2, 4.95, 1.15], ['crate', 8.4, 4.95, 1.15]],
    people: [{ x: -5, z: -2.0, color: 0x8b9fb3 }],
  },
  {
    id: 'sect-room-alchemy-mini', entrance: 'sect-alchemy-mini', name: '真火丹房', size: [16.4, 15.5], palette: 'ember',
    guide: '走到真火炉前选择丹方并控火炼丹，左侧药案可以查看丹材。',
    stations: [
      { id: 'room-alchemy-furnace', use: 'sect-alchemy-mini', name: '真火炉', x: 0, z: -2.7, model: 'furnace' },
      { id: 'room-alchemy-herbs', name: '备药案', x: -4.6, z: .65, model: 'herbs', description: '寒霜灵草、赤炎花和紫雷藤分别摊开，免得混了药性。' },
    ],
    decor: [['herbs', 4.7, -4.6, 1.25], ['shelf', -4.75, -5.15, 1.0], ['crate', 5.55, 3.35, 1.16], ['furnace', 4.7, -.05, .58]],
  },
  {
    id: 'sect-room-forge', entrance: 'sect-forge', name: '宗门器坊', size: [18.1, 16.1], palette: 'ember',
    guide: '靠近淬剑砧查看装备和淬炼，北侧炉台可锻造本命飞剑。',
    stations: [
      { id: 'room-forge-anvil', use: 'sect-forge', name: '淬剑砧', x: -3.9, z: -.4, model: 'anvil' },
      { id: 'room-forge-furnace', use: 'sect-pavilion', tab: 'forge', name: '本命剑炉', x: 3.55, z: -4.15, model: 'furnace' },
      { id: 'room-forge-display', name: '刀剑架', x: -4.85, z: -5.0, model: 'swords', description: '几柄未开锋的练习剑在炉火里映出不同颜色。' },
    ],
    decor: [['crate', 5.65, 2.9, 1.5], ['anvil', -6.35, -2.6, .65], ['swords', 6.4, -5.05, .93]],
  },
  {
    id: 'sect-room-fortune', entrance: 'sect-fortune', name: '问签亭', outdoor: true, size: [12.8, 13.8], palette: 'plum',
    guide: '亭中签案可求每日灵签，旁边的小案留着今日道心机缘。',
    stations: [
      { id: 'room-fortune-draw', action: 'life-draw-fortune', name: '摇灵签', x: 0, z: -2.6, model: 'charms' },
      { id: 'room-fortune-encounter', use: 'sect-fortune', name: '道心机缘案', x: 3.75, z: -.48, model: 'table' },
    ],
    decor: [['pine', -4.6, -4.65, 1.05], ['pine', 4.8, -4.7, .80], ['shrine', -3.35, 1.0, .60], ['stone', 3.97, 3.75, .82]],
  },
  {
    id: 'sect-room-fishing', entrance: 'sect-fishing', name: '碧玉潭内湾', outdoor: true, size: [20.8, 18.3], palette: 'water',
    guide: '石路尽头是浅水钓台，靠近水边后可以抛竿。西岸有歇脚的木凳。',
    stations: [
      { id: 'room-fishing-pier', use: 'sect-fishing', name: '临潭钓位', x: 0, z: 1.85, model: 'pier' },
      { id: 'room-fishing-bank', name: '西岸石凳', x: -5.55, z: -1.0, model: 'bench', description: '岸边能看见碧玉灵鲤游过水下的青石。' },
    ],
    decor: [['pool', .8, -3.55, 4.08], ['pine', -7.45, -5.95, 1.02], ['pine', 7.7, -4.9, 1.09], ['stone', 5.4, .3, 1.17], ['pine', 7.95, 4.1, .71]],
  },
];
