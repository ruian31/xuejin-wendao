import { questTemplates } from '../systems/sect-quests.js';
import { sectCourtyardRooms } from './sect-room-courtyard-plans.js';
import { sectFacilityRooms } from './sect-room-facilities.js';

export const sectRoomPlans = [
  {
    id: 'sect-room-quests', entrance: 'sect-quests', name: '任务殿', outdoor: false,
    size: [17.5, 17], palette: 'amber',
    guide: '两侧悬赏架分别挂着委托，到榜前可接取、查看或交付。',
    stations: questTemplates.map((quest, index) => ({
      id: `room-quest:${quest.id}`, questId: quest.id, name: quest.title.split(' · ')[1],
      x: index < 3 ? -5.2 : 5.2, z: -4.25 + index % 3 * 3.85, model: 'board',
    })),
    decor: [
      ['table', 0, -5.85, 1.22], ['shelf', -5.85, -7.35, 1.05], ['shelf', 5.85, -7.35, 1.05],
      ['crate', -7.25, 5.65, 1.1], ['crate', 7.25, 5.65, .88],
    ],
    people: [{ x: 0, z: -7.0, color: 0xb2a088 }],
  },
  {
    id: 'sect-room-cultivate', entrance: 'sect-cultivate', name: '问心坛', outdoor: true,
    size: [17.8, 17.5], palette: 'jade',
    guide: '中央蒲团可引气吐纳，西侧药案和东侧丹案可借灵物修行，北侧阵眼用于破境。',
    stations: [
      { id: 'room-cultivate-stone', action: 'cultivate-stone', name: '吐纳蒲团', x: 0, z: -.45, model: 'meditation' },
      { id: 'room-cultivate-herb', action: 'cultivate-item:frost_herb', name: '寒霜草药案', x: -5.4, z: .8, model: 'herbs' },
      { id: 'room-cultivate-pill', action: 'cultivate-item:spirit_pill', name: '聚灵丹案', x: 5.4, z: .8, model: 'table' },
      { id: 'room-cultivate-break', action: 'cultivate-major', name: '破境阵眼', x: 0, z: -5.25, model: 'array' },
      { id: 'room-cultivate-repair', action: 'cultivate-repair-body', name: '还元石台', x: 5.8, z: -4.85, model: 'shrine' },
      { id: 'room-cultivate-merit', action: 'cultivate-item:merit_pill', name: '洗髓丹案', x: -5.8, z: -4.85, model: 'table' },
    ],
    decor: [
      ['pine', -7.7, -6.4, .9], ['pine', 7.7, -6.4, .9], ['pine', -7.55, 5.0, .71], ['pine', 7.55, 5.0, .71],
      ['stone', -6.95, -1.6, 1.1], ['stone', 6.95, -1.6, 1.1],
    ],
  },
  ...sectFacilityRooms,
  ...sectCourtyardRooms,
];

export const sectRoomByEntrance = new Map(sectRoomPlans.map((plan) => [plan.entrance, plan]));
