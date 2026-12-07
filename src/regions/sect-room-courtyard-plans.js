import { sectCourtyardSites as sites } from './sect-layout.js';

function court(site, plan) {
  return { ...plan, id: `sect-room-${site.id.slice(5)}`, entrance: site.id, name: site.name };
}

export const sectCourtyardRooms = [
  court(sites.guest, {
    size: [14.6, 14.4], palette: 'amber', guide: '进门直走是接待案，西侧木牌架登记着到访的同道。',
    stations: [
      { id: 'room-guest-ledger', name: '访客名册', x: -3.25, z: -2.15, model: 'table', description: '今日登记上山的有一名挑药的散修、两位来访剑客，以及借宿了一夜的云游道人。' },
      { id: 'room-guest-host', name: '知客弟子', x: 3.55, z: -3.6, model: 'table', description: '初来可在堂中歇脚。出了门沿主路向上就是主殿，西边石路通斋堂。' },
    ],
    decor: [['shelf', -5.9, -4.6, .86], ['bench', 5.4, 2.9, 1.12], ['crate', -5.5, 2.85, .86]],
    people: [{ x: 3.55, z: -4.8, color: 0x9cb69c }],
  }),
  court(sites.bell, {
    size: [13.3, 14.75], outdoor: true, palette: 'slate', guide: '回廊围着钟架，走到铜钟前可用悬木撞钟。',
    stations: [
      { id: 'room-bell-chime', name: '敲青铜钟', x: 0, z: -2.05, model: 'bell', effect: 'chime', description: '钟声越过回廊，向云下缓缓荡开。' },
      { id: 'room-bell-inscription', name: '晨暮钟记', x: -4.1, z: .60, model: 'monolith', description: '晨钟开山，暮钟收剑。碑记上还刻着山门过去几次大雪的年份。' },
    ],
    decor: [['rail', -4.5, -3.5, 1.18], ['rail', 4.5, -3.5, 1.18], ['pine', 4.85, -4.45, .92], ['bench', 3.95, 2.05, 1.02]],
  }),
  court(sites.stele, {
    size: [13.55, 15.3], outdoor: true, palette: 'moss', guide: '碎石径通向祖师碑，亭外是拓片案。',
    stations: [
      { id: 'room-founder-inscription', name: '祖师碑文', x: 0, z: -4.0, model: 'monolith', description: '碑首只剩「立剑守山」四个清楚的大字，后几行已经被雾水磨平。' },
      { id: 'room-founder-rubbing', name: '拓片案', x: 3.85, z: -.25, model: 'table', description: '纸上能看出石碑缺失的一行：门人外出三载，回山须先认归处。' },
    ],
    decor: [['shrine', -2.65, -4.6, .75], ['shrine', 2.55, -4.6, .75], ['pine', -4.9, .5, .8], ['stone', -5.6, -4.5, 1.01]],
  }),
  court(sites.library, {
    size: [19.5, 18.1], palette: 'slate', guide: '经架分成两列，穿过去就是靠墙的抄经席。',
    stations: [
      { id: 'room-library-methods', name: '功法书架', x: -5.25, z: -2.05, model: 'shelf', description: '《引气略说》卷首记着每日吐纳的时辰，旁边是一册夹着黄叶的《御剑初记》。' },
      { id: 'room-library-trails', name: '山行题记', x: 5.35, z: -2.65, model: 'shelf', description: '西页画着通往寒灯山的石阶，东页被抄经人用浅墨圈出了云津坊市。' },
      { id: 'room-library-reading', name: '抄经席', x: 0, z: -6.4, model: 'table', description: '案上抄到一半的是宗门旧录，墨还没有干。' },
    ],
    decor: [['shelf', -7.65, -5.9, 1.2], ['shelf', 7.65, -5.9, 1.2], ['shelf', -6.45, 2.1, .84], ['shelf', 6.45, 2.1, .84], ['bench', 0, .7, 1.4]],
  }),
  court(sites.lecture, {
    size: [15.5, 14.7], outdoor: true, palette: 'amber', guide: '到讲席前可听当日讲解，身后的蒲团留给旁听弟子。',
    stations: [
      { id: 'room-lecture-teacher', name: '听今日讲经', x: 0, z: -4.65, model: 'table', description: '师叔讲到去寒灯山辨认风雪旧径的那一段，叮嘱弟子先记路，再急着找剑。' },
      { id: 'room-lecture-notes', name: '弟子讲记', x: 4.5, z: -1.2, model: 'board', description: '讲记末尾留了一行很小的字：若听见钟声，先记下风的方向。' },
    ],
    decor: [['seats', 0, -.65, 1.1], ['pine', -5.9, -3.5, .92], ['bench', -4.6, 1.55, 1.15]],
    people: [{ x: .08, z: -5.75, color: 0xb9b5bf }, { x: -1.65, z: -.7, color: 0x7ea4ab }],
  }),
  court(sites.dining, {
    size: [17.4, 15.6], palette: 'ember', guide: '两排长桌之间留着过道，灶边挂着今日斋食。',
    stations: [
      { id: 'room-dining-menu', name: '今日斋食', x: -4.7, z: -3.4, model: 'board', description: '木牌上写着山笋、粟粥和松子糕。炉里还温着给晚归弟子留的那碗。' },
      { id: 'room-dining-kitchen', name: '探看蒸笼', x: 4.7, z: -4.25, model: 'steam', description: '蒸笼冒着气，掀盖能闻见新蒸的米香。' },
    ],
    decor: [['banquet', -3.6, .6, 1.15], ['banquet', 3.6, 1.05, 1.15], ['shelf', 5.85, -6.2, .83], ['crate', -6.1, 3.55, 1.0]],
    people: [{ x: 3.25, z: -5.35, color: 0xbda178 }],
  }),
  court(sites.quarters, {
    size: [16.6, 16.2], outdoor: true, palette: 'moss', guide: '寝舍围着小院，门旁挂的是外门弟子名册。',
    stations: [
      { id: 'room-quarters-names', name: '查看寝舍名牌', x: -4.5, z: -2.95, model: 'board', description: '甲舍名牌有三块。最后一块刚换过，坠着一截还没有褪色的青绳。' },
      { id: 'room-quarters-rest', name: '院中歇脚凳', x: 3.9, z: .50, model: 'bench', description: '凳面被坐得发亮，旁边摆着一双还没晾干的布鞋。' },
    ],
    decor: [['hut', -4.35, -5.1, .93], ['hut', 4.35, -4.7, .93], ['pine', -5.65, 3.15, .71], ['crate', 5.3, 3.55, .74]],
  }),
  court(sites.well, {
    size: [12.75, 14.3], outdoor: true, palette: 'water', guide: '石槽把水引向院门，走到井沿可以取水。',
    stations: [
      { id: 'room-well-draw', name: '汲取泉水', x: -.55, z: -2.0, model: 'well', effect: 'water', description: '你提上小半桶清水。水从指间滑落，石槽里泛起一圈浅青的波纹。' },
      { id: 'room-well-channel', name: '观察引泉石槽', x: 3.5, z: 1.15, model: 'bench', description: '水沿着斜凿的石槽流向生活院，日日把井边石头洗得透亮。' },
    ],
    decor: [['pine', -4.55, -3.9, .91], ['stone', 4.8, -4.0, 1.18], ['crate', -3.7, 2.0, .76]],
  }),
  court(sites.herbs, {
    size: [14.6, 15.2], outdoor: true, palette: 'moss', guide: '迎阳处是晒架，背风处的竹筛可以逐一查看。',
    stations: [
      { id: 'room-herb-baskets', name: '辨认竹筛里的药材', x: -3.5, z: -2.65, model: 'herbs', description: '白叶是寒霜草，赤花留在中间。紫雷藤单独放在最靠里的竹筛，以免卷在一起。' },
      { id: 'room-herb-hanging', name: '查看晒药架', x: 3.9, z: -4.85, model: 'drying', description: '药束刚翻过面，叶背还带着潮气，木牌上写着明早再收。' },
    ],
    decor: [['drying', -3.9, -5.1, .91], ['herbs', 3.75, .3, 1.23], ['herbs', -4.45, 1.85, .94], ['pine', 5.5, -5.65, .78]],
  }),
  court(sites.charms, {
    size: [14.8, 14.0], palette: 'plum', guide: '沿矮架进里间，朱砂案上留着一道未画完的符。',
    stations: [
      { id: 'room-charms-ink', name: '看未画完的符', x: 0, z: -3.5, model: 'charms', description: '符尾断在第三折，画符的人在砚边留了一句「落笔先稳，起势须轻」。' },
      { id: 'room-charms-shelf', name: '翻看镇风符样', x: 4.4, z: .15, model: 'shelf', description: '卷首画着引风入袖的几笔，页角沾了几点朱砂。' },
    ],
    decor: [['shelf', -5.25, -4.2, 1.13], ['charms', -4.3, .3, .85], ['crate', 5.25, 3.2, .86]],
  }),
  court(sites.ginkgo, {
    size: [16.8, 15.55], outdoor: true, palette: 'autumn', guide: '碎叶铺着两条岔径，左路绕到老树，右路通向试剑石。',
    stations: [
      { id: 'room-ginkgo-leaves', name: '查看古银杏', x: -3.7, z: -3.95, model: 'ginkgo', description: '树根抬起了两块旧石。一枚还很新的剑穗系在最低那根枝桠上。' },
      { id: 'room-ginkgo-sword-scars', name: '查看试剑石', x: 3.95, z: -.95, model: 'scar', description: '岩面留着深浅不一的剑痕，其中最早的三道已经被青苔填满。' },
    ],
    decor: [['stone', 5.42, -4.8, 1.3], ['stone', -5.4, 1.75, .95], ['pine', 6.4, 2.7, .68], ['bench', -.95, -5.3, .82]],
  }),
  court(sites.waterside, {
    size: [17.7, 16.8], outdoor: true, palette: 'water', guide: '顺栈桥绕过潭边，小亭和栏杆都是停留处。',
    stations: [
      { id: 'room-water-view', name: '凭栏观潭', x: 4.45, z: -3.45, model: 'rail', description: '潭里倒映着另一岸的瓦檐。风一起，倒影便在水面碎成几段。' },
      { id: 'room-water-rest', name: '小榭石凳', x: 4.75, z: 1.55, model: 'bench', description: '石凳是凉的，坐在这里能听见水从栈桥木缝底下流过。' },
    ],
    decor: [['pool', -2.9, -2.5, 3.65], ['pier', .75, -.2, 1.23], ['hut', 5.15, -5.7, .75], ['pine', -6.8, 3.1, .91], ['stone', 6.65, 3.55, .90]],
  }),
  court(sites.beasts, {
    size: [16.6, 17.4], outdoor: true, palette: 'moss', guide: '从围栏外转到青瓦兽舍，可在食槽和矮栏边探望幼兽。',
    stations: [
      { id: 'room-beast-gate', name: '探望幼兽', x: 0, z: -2.2, model: 'beasts', effect: 'animal', description: '两只小兽听见脚步抬起头，其中一只在草窝里打了个滚。' },
      { id: 'room-beast-feed', name: '查看食槽', x: 4.4, z: .45, model: 'trough', description: '槽里的灵草已经添过了，旁边木牌记着养兽弟子下次喂食的时辰。' },
    ],
    decor: [['hut', -4.55, -5.55, .78], ['rail', -4.65, .15, 1.12], ['pine', 5.45, -5.0, .83], ['crate', 5.25, 3.85, .76]],
  }),
  court(sites.stars, {
    size: [14.0, 17.8], outdoor: true, palette: 'night', guide: '沿石阶到山脊高台，铜环与平台边缘各能看到不同的星象。',
    stations: [
      { id: 'room-stars-dial', name: '观测铜制星盘', x: 0, z: -4.5, model: 'stars', effect: 'stars', description: '铜环上的刻线指向北方，北斗的斗柄正偏向云海之外。' },
      { id: 'room-stars-horizon', name: '远眺山门灯火', x: 4.65, z: -.75, model: 'rail', description: '沿崖向南望去，还能看见山门石阶两旁的灯盏。' },
    ],
    decor: [['seats', 0, .75, .78], ['stone', -5.3, -3.1, 1.12], ['stone', 5.3, -5.0, .97], ['shrine', -3.65, -6.15, .71]],
  }),
];
