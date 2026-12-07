import './style.css';
import { echoSites, finalLamps, northArena, station, trailNote } from '../story/story.js';
import { tideLandmarks as tidePoints } from '../story/tide-story.js';
import { renderPavilionPanel, renderQuestsPanel, renderWorldMapPanel } from './world-hud.js';
import { renderAuction, renderCompanions } from './market-hud.js';
import { renderCavePanel } from './cave-hud.js';
import { renderSectMap, sectMinimap, updateSectMinimapPlayer } from './sect-map.js';

const worldPanels = ['sect-map', 'world-map', 'quests', 'pavilion', 'auction', 'companions', 'cave-panel'];

const icons = {
  sword: '<path d="M6 19 17 8l3-5-5 2L4 16m1-3 6 6m-2-1-4 4-3-3 4-4"/><path d="m9 15 8-8"/>',
  frost: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4.5l3 2.7 3-2.7m-6 15 3-2.7 3 2.7M4 10.5l4-.9-.8-4m9.7 12.9-.8-4 4-.9m-16 .1 4 .9-.8 4m9.7-13-.8 4 4 .9"/>',
  fire: '<path d="M13 2c1 5.2 6.7 6.5 6.7 12a7.7 7.7 0 1 1-15.4 0c0-2.4 1.6-4.4 3-5.8.1 2.5 1.2 3.7 2.3 4.5C12 9.5 13.1 6.5 13 2Z"/><path d="M12.4 13.4c.1 2 3 2.9 3 5.1a3.4 3.4 0 0 1-6.8 0c0-1.7 2.2-3 3.8-5.1Z"/>',
  thunder: '<path d="m13 2-8.5 12h6L10 22l9.5-12h-6l.5-8Z"/>',
  dash: '<path d="M2 9h12m-7 7h10m-4-11 7 4-7 4m4 0 5 3-5 3"/>',
  relic: '<path d="m12 2 6 3.5v12L12 22l-6-4.5v-12L12 2Z"/><path d="m12 2 2 6v9l-2 5-2-5V8l2-6ZM6 5.5l4 2.5h4l4-2.5M6 17.5l4-.5h4l4 .5M2 8v2m20 4v2"/>',
  lock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3m-3.5 4v2.8"/>',
  pause: '<path d="M9 6v12m6-12v12"/>',
  sound: '<path d="M4 10v4h4l5 4V6l-5 4H4Zm12-1a4.2 4.2 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  muted: '<path d="M4 10v4h4l5 4V6l-5 4H4Zm12 0 5 5m0-5-5 5"/>',
  help: '<path d="M9 9a3 3 0 1 1 5.1 2.1C12.8 12.4 12 13 12 15m0 3v.1"/><circle cx="12" cy="12" r="9"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
  journal: '<path d="M5 4h14v16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 0v16m5-11h5m-5 4h6m-6 4h4"/>',
  star: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19m7-17 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z"/>',
  tower: '<path d="M12 2v2M6 9l6-5 6 5H6Zm2 0v3m8-3v3M4 15l4-3h8l4 3H4Zm3 0v3m10-3v3M2 21l5-3h10l5 3H2Zm10-6v3"/>',
  execution: '<path d="m3 19 4-4m3 0-1-1-2-2m1 4L19.5 4.5 22 2l-2.5 5.5L9 17.7m2.8-.1c3.4.1 6.4-1.1 8.8-3.3M5.6 9.2c2.4-2.3 5.7-3.5 9-3.4"/>',
  interact: '<path d="m12 2 3.5 6.5L22 12l-6.5 3.5L12 22l-3.5-6.5L2 12l6.5-3.5L12 2Z"/><path d="M12 8v8m-4-4h8"/>',
  flow: '<path d="M3 13c4-5 7-5 10-3s5 2 8 0m-15 6c4-3 9-.4 12-1.5M6 7c2-1.6 4.5-2.2 7.1-.4"/><path d="m17.2 6.5 3.8 3.5-4.9 2.1"/>',
  guard: '<path d="M3 17 8.4 8l2.5 3.6L15 4l6 13H3Z"/><path d="M3 20h18m-11-6 1-2m4-3 2 4"/>',
  lotus: '<path d="M12 19c-5.4 0-8.4-3.3-9-8.1 2.4 0 4.6.7 6.1 2.4M12 19c5.4 0 8.4-3.3 9-8.1-2.4 0-4.6.7-6.1 2.4M12 19c-5.3-4.5-4.8-9 0-14 4.8 5 5.3 9.5 0 14Z"/>',
  cave: '<path d="m2.8 19 3.7-9.7 3.8-4.4 5.3 1.3 5.6 8.2V19h-5.6l-.2-4.4-3.2-3-2.8 2.5L8.3 19H2.8Z"/>',
  chest: '<path d="M3 10 6 5h12l3 5v9H3v-9Zm0 0h18m-11 0v3h4v-3"/>',
  gate: '<path d="m2 8 10-4 10 4H2Zm2 3h16M6 11v9m12-9v9M3 20h5m8 0h5m-11-9v6m4-6v6"/>',
  anvil: '<path d="M3 7h18l-4 5h-3v4l3 2H7l3-2v-4H7L3 7Z"/>',
  bell: '<path d="M12 3v2c-3 0-5 2-5 6v3l-2 3h14l-2-3v-3c0-4-2-6-5-6m-2 14a2 2 0 0 0 4 0"/>',
  stele: '<path d="M4 20h16M7 18V6l2-2h6l2 2v12M10 8h4m-4 3h4m-4 3h3"/>',
  book: '<path d="M12 6v13m0-13C8 4 5 4 3 5v12c3-1 6-1 9 2 3-3 6-3 9-2V5c-2-1-5-1-9 1Z"/>',
  scroll: '<path d="M8 4h11a2 2 0 0 1 2 2v2h-4m0-2v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3h4V6a2 2 0 0 1 2-2m1 5h4m-4 4h4"/>',
  bowl: '<path d="M4 12h16c-.7 4-3 6-7.5 6S5 16 4 12Zm5 8h6M8 9c-1-2 1-3 1-5m3 5c-1-2 1-3 1-5m3 5c-1-2 1-3 1-5"/>',
  herb: '<path d="M6 20c3-5 7-8 12-13M10 15C4 15 4 10 5 7c4 0 7 2 6 7m1-2c-1-6 3-8 8-8 1 5-2 9-8 8Z"/>',
  paw: '<path d="M8 17c0-2 2-4 4-4s4 2 4 4c0 2-2 2-4 1-2 1-4 1-4-1Z"/><ellipse cx="5.6" cy="10" rx="1.4" ry="2"/><ellipse cx="9.8" cy="7.6" rx="1.3" ry="2"/><ellipse cx="14.2" cy="7.6" rx="1.3" ry="2"/><ellipse cx="18.4" cy="10" rx="1.4" ry="2"/>',
};

function icon(name, modifier = '') {
  return '<svg class="hud-icon ' + modifier + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}

const elements = {
  frost: { name: '寒霜', key: '1' },
  fire: { name: '玄火', key: '2' },
  thunder: { name: '惊雷', key: '3' },
};

const landmarks = [
  { x: 0, z: 8.2, label: '寒灯山道', side: 1 },
  { x: 0, z: -3, label: '镇妖祭坛', side: -1 },
  { x: 6, z: -10, label: '听雪灯', side: 1 },
  { x: 0, z: -18, label: '镇妖阵', side: -1 },
  { x: 0, z: -24, label: '山门', side: 1 },
  { x: station.x, z: station.z, label: '雪驿', side: 1 },
  { x: trailNote.x, z: trailNote.z, label: '旧行记', side: -1 },
  { x: 0, z: -41, label: '断霜桥', side: 1 },
  ...echoSites.map(({ point, name }) => ({ x: point.x, z: point.z, label: name, side: Math.sign(point.x) })),
  { x: northArena.x, z: northArena.z, label: '封雪台', side: 1 },
];
const tideLandmarks = [
  ['entry', '潮生观入口', 1],
  ['trailhead', '观前岔口', 1],
  ['letter', '漂流信', -1],
  ['wheel', '引潮轮', -1],
  ['bell', '风铃', 1],
  ['door', '洞门', 1],
  ['court', '潮生庭', -1],
  ['mirror', '澄潮镜', 1],
].map(([id, label, side]) => ({ x: tidePoints[id].x, z: tidePoints[id].z, label, side }));

const mainTrail = 'M-.6 10 L-.6 7 L1 2 L0 -3 L-.5 -8 L.7 -13 L0 -18 L0 -24 L1.1 -27 L2 -31 L.8 -36 L0 -41 L0 -44 L.4 -49 L0 -54 L0 -56 M0 -63 L0 -69 M0 -88 L0 -90 L.2 -94 L0 -102';
const sideTrails = 'M-.5 -8 L2.5 -8.2 L6 -10 M2 -31 L7 -33 L4 -36 L.8 -36 M2 -31 L-2 -33 L-7 -34 L-4 -35 L.8 -36 M0 -44 L-5.5 -47 L-3 -51 L0 -54 M0 -44 L5.6 -48 L2.8 -52 L0 -54 M0 -69 L-3 -70.2 L-8 -72';
const tideTrails = {
  west: 'M0 -69 L-3 -71 L-7 -74 L-7 -76 L-7.5 -80 L-7 -84 L-4 -86 L0 -88',
  east: 'M0 -69 L3 -71 L6.7 -74 L7 -77 L7.6 -81 L7 -84 L3.5 -86.5 L0 -88',
};
const tidalRun = 'M-26 -78 L-13 -78.5 L-10 -77 L-8.9 -78.4 L-5.3 -78.8 L-5 -80.3 L-1 -80.5 L0 -81.9 L4 -80 L9 -80.6 L10.7 -79.6 L15 -80.8 L24 -82 L26 -85 L18 -84.6 L14 -83.5 L10 -84.1 L6 -83.3 L2 -85.3 L-3.5 -83.3 L-6.2 -83.4 L-9.7 -82.5 L-13 -82.6 L-16 -81.4 L-26 -82.1 Z';
const iceRift = 'M-26 -37 L-19 -39 L-16 -38.6 L-12 -40.1 L-7 -39.7 L-2.7 -40.5 L-1.4 -39.8 L1.4 -39.8 L4 -40.7 L8 -39.3 L12 -41.4 L18 -40.5 L24 -43 L24 -46 L19 -43.4 L13 -44.3 L8 -42.2 L4 -43.4 L1.4 -42.2 L-1.4 -42.2 L-3.5 -43.1 L-8 -42.7 L-12 -43.5 L-19 -42.1 L-26 -43.2 Z';
const terrainContours = [-1, 1].flatMap((side) => Array.from({ length: 8 }, (_, band) => {
  const vertices = Array.from({ length: 51 }, (_, index) => {
    const z = -115 + index * 2.7;
    const edge = 9.3 + 2.2 * Math.sin(z * .27 + side) + 1.15 * Math.cos(z * .58 - side * band * .17);
    const x = side * (edge + band * 2.75 + .3 * Math.sin(z * .9 + band));
    return `${x.toFixed(1)} ${z.toFixed(1)}`;
  });
  return `<path d="M ${vertices.join(' L ')}"/>`;
})).join('');

const atlasRegions = {
  snow: { x: 141, y: 355, scale: 5.12, height: 439, label: '寒灯山与雪线以北', landmarks },
  tide: { x: 141, y: 904, scale: 8.15, height: 390, label: '潮生观', landmarks: tideLandmarks },
};
const localMapScale = 4.9;

function mapGeometry() {
  return `
    <g class="map-contours">${terrainContours}</g>
    <path class="map-rift" d="${iceRift}" />
    <path class="map-rift map-tidal-run" d="${tidalRun}" />
    <path class="map-route" d="${mainTrail}" />
    <path class="map-route side" d="${sideTrails}" />
    ${Object.entries(tideTrails).map(([id, shape]) => `<path class="map-route side route-${id}" d="${shape}" />`).join('')}
    <path class="map-route side map-endings" d="${finalLamps.map(({ point }) => `M0 -54 L${point.x} ${point.z}`).join(' ')}" />
    <g class="map-fixed-points">${[...landmarks, ...tideLandmarks].map(({ x, z }) => `<circle cx="${x}" cy="${z}" r=".51"/>`).join('')}</g>
    <g data-points></g>`;
}

function minimap() {
  return `<svg class="terrain-map" viewBox="0 0 160 160" aria-hidden="true">
    <defs><clipPath id="hud-mini-disk"><circle cx="80" cy="80" r="69"/></clipPath>
      <radialGradient id="hud-mini-fog"><stop offset="0" stop-color="#526881" stop-opacity=".28"/><stop offset="1" stop-color="#0e1728" stop-opacity=".94"/></radialGradient>
    </defs>
    <circle cx="80" cy="80" r="73" class="map-rim"/>
    <g clip-path="url(#hud-mini-disk)">
      <circle cx="80" cy="80" r="69" fill="url(#hud-mini-fog)"/>
      <path class="map-axis" d="M80 4v152M4 80h152" />
      <g data-map-view>${mapGeometry()}</g>
      <path data-map-player class="map-player" d="m0-7 5 10L0 1-5 3Z"/>
      <path data-map-direction class="map-offscreen" d="m0-4 4 7-4-1-4 1Z" hidden/>
    </g>
    <circle cx="80" cy="80" r="69" class="map-inner"/>
    <path class="map-cardinals" d="M80 4v7m0 138v7M4 80h7m138 0h7"/>
    <text x="80" y="24" text-anchor="middle" class="map-north">北</text>
  </svg>`;
}

function atlasLabel(region, { x, z, label, side }, className = '') {
  const a = region.x + x * region.scale;
  const b = region.y + z * region.scale;
  return `<g class="${className}"><path class="atlas-leader" d="M${a} ${b}h${side * 12}"/><text x="${a + side * 17}" y="${b + 3.75}" text-anchor="${side < 0 ? 'end' : 'start'}" class="atlas-place">${label}</text></g>`;
}

function routeSheet(id) {
  const region = atlasRegions[id];
  const prefix = 'hud-atlas-' + id;
  return `<svg class="terrain-map route-sheet route-sheet--${id}" data-map-page="${id}" viewBox="0 0 282 ${region.height}" aria-label="${region.label}地形图" role="img" ${id === 'tide' ? 'hidden' : ''}>
    <defs>
      <clipPath id="${prefix}-clip"><rect x="7" y="7" width="268" height="${region.height - 14}" rx="2"/></clipPath>
      <radialGradient id="${prefix}-fog"><stop stop-color="${id === 'tide' ? '#294854' : '#2a3c54'}"/><stop offset="1" stop-color="#111c2f"/></radialGradient>
    </defs>
    <rect class="atlas-frame" x="7" y="7" width="268" height="${region.height - 14}" rx="2" fill="url(#${prefix}-fog)"/>
    <g clip-path="url(#${prefix}-clip)">
      <path class="atlas-grid" d="M8 55h266M8 105h266M8 155h266M8 205h266M8 255h266M8 305h266M8 355h266M8 405h266M41 7v425M91 7v425M141 7v425M191 7v425M241 7v425" />
      <g transform="translate(${region.x} ${region.y}) scale(${region.scale})" data-map-view>${mapGeometry()}</g>
      ${id === 'snow' ? `<path d="M15 224.5h250" class="atlas-chapter-line" />
      <text x="17" y="215" class="atlas-region">雪线以北</text>
      <text x="17" y="242" class="atlas-region">寒灯山</text>` : `<text x="19" y="247" class="atlas-region route-west">引潮水道</text><text x="263" y="247" text-anchor="end" class="atlas-region route-east">风铃栈道</text>`}
      ${region.landmarks.map((landmark) => atlasLabel(region, landmark)).join('')}
      ${id === 'snow' ? finalLamps.map(({ id, point }) => atlasLabel(region, {
        x: point.x, z: point.z, label: id === 'rest' ? '留灯' : '携灯', side: Math.sign(point.x),
      }, 'map-endings')).join('') : ''}
      <path data-map-player class="map-player" d="m0-6 4.4 9L0 1-4.4 3Z"/>
    </g>
    <g transform="translate(29 32)">
      <path class="map-cardinals" d="m0-8 4 13L0 3-4 5Zm-7 1h14"/>
      <text x="0" y="-13" text-anchor="middle" class="map-north">北</text>
    </g>
  </svg>`;
}

function utility(action, glyph, label) {
  return `<button type="button" class="utility-button" data-action="${action}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
}

function slot(action, glyph, label, key) {
  return `<button type="button" class="action-slot ${action}" data-action="${action}" aria-label="${label}（${key}）" title="${label}（${key}）">
    <span class="slot-face"><span class="slot-art">${icon(glyph)}</span><span class="slot-count" hidden></span><kbd>${key}</kbd></span>
    <span class="slot-label">${label}</span>
  </button>`;
}

const screens = {
  pause: { glyph: 'pause', title: '暂歇', text: '到达检查点时自动保存进度。', actions: [['resume', '继续游历'], ['expeditions', '山行录'], ['help', '操作说明'], ['restart', '从第一章重走']] },
  help: { glyph: 'help', title: '行走要诀', text: '', actions: [['resume', '返回雪境']] },
  map: { glyph: 'map', title: '山行图', text: '', actions: [['resume', '收起地图']] },
  training: { glyph: 'interact', title: '修行印', text: '选定一枚印，调整接下来的战斗方式。', actions: [['resume', '返回山道']] },
  expeditions: { glyph: 'journal', title: '山行录', text: '', actions: [['close', '合上山行录']] },
  'world-map': { glyph: 'map', title: '山海大舆图', text: '选定九州节点，御剑遁光传送（场景按需加载）。', actions: [['close', '收起大舆图']] },
  'sect-map': { glyph: 'map', title: '宗门地图', text: '', actions: [['close', '收起地图']] },
  quests: { glyph: 'journal', title: '宗门任务殿', text: '承接除妖悬赏与灵材委托，赚取灵石与宗门贡献。', actions: [['close', '离开任务殿']] },
  pavilion: { glyph: 'star', title: '藏宝阁与储物袋', text: '以灵石与宗门贡献换取丹药、符箓、功法玉简并铸炼本命飞剑。', actions: [['close', '收起藏宝阁']] },
  auction: { glyph: 'star', title: '云津仙楼拍卖', text: '', actions: [['close', '离席']] },
  companions: { glyph: 'frost', title: '伴灵谱', text: '', actions: [['close', '合上伴灵谱']] },
  'cave-panel': { glyph: 'star', title: '九曲洞府', text: '', actions: [['close', '起身离开']] },
  'tower-draft': { glyph: 'tower', title: '雪塔择诀', text: '选一枚道箓，带入下一层。', actions: [['tower-retire', '收剑离塔 · 结算本局']] },
  'expedition-end': { glyph: 'interact', title: '秘境结算', text: '', actions: [['expedition-retry', '再试一次'], ['expedition-return', '返回原处']] },
  'chapter-end': { glyph: 'interact', title: '雪尽见归途', text: '旧灯的去向已定。', actions: [['continue', '继续北行'], ['open-report', '生成问道战报'], ['expeditions', '山行录']] },
  win: { glyph: 'interact', title: '雪尽见归途', text: '寒灯山的封印已经重续。', actions: [['open-report', '生成问道战报'], ['expeditions', '山行录'], ['restart', '从第一章重走']] },
  report: { glyph: 'journal', title: '问道战报', text: '', actions: [['report-download', '保存战报图'], ['report-copy', '复制战报口令'], ['report-close', '返回']] },
  death: { glyph: 'sword', title: '道身已陨', text: '留意妖物出手前的预警，及时闪避。', actions: [['restart', '从第一章重走']] },
};

const trainings = {
  flow: { name: '行云印', text: '反击更强，出手机会更长，命中后加快闪避恢复。' },
  guard: { name: '镇岳印', text: '缩短镇魂铃冷却，摇铃后短暂减伤。' },
};

function checkpointHint(state) {
  if (state.saveStatus === 'unavailable') return '当前浏览器无法保存进度。此页面内仍可从已到达的检查点重试。';
  if (state.checkpoint && state.saveStatus === 'saved') return `已保存至${state.checkpointName || '山门'}，重新打开游戏可继续。`;
  return screens.pause.text;
}

const chapterNames = [
  ['第一章', '寒灯引'],
  ['第二章', '雪线以北'],
  ['第三章', '潮生观'],
];
const endings = {
  rest: { title: '送亡者归家', choice: '留灯' },
  carry: { title: '续未竟之路', choice: '携灯' },
};
const routes = {
  west: '西线引潮水道',
  east: '东线风铃栈道',
};
const markerShapes = {
  objective: 'M0-.95 .95 0 0 .95-.95 0Z',
  story: 'M0-.78 .78 0 0 .78-.78 0Z',
  echo: 'M0-.73 .73 0 0 .73-.73 0Z M-.25 0h.5',
  checked: 'M-.68 0-.18 .48 .68-.53',
  enemy: 'M-.48 .46 0-.5 .48 .46Z',
  boss: 'M-.67-.67h1.34v1.34h-1.34Z',
  lantern: 'M-.49-.59h.98v1.18h-.98Z',
  relic: 'M-.49-.59h.98v1.18h-.98Z',
};

const guide = [
  ['WASD / ↑↓←→', '移动'],
  ['J / 鼠标左键', '连斩 · 完美闪避后可反击'],
  ['E', '释放元素术法 · 异元素叠加可引发反应'],
  ['Space', '滑步闪避'],
  ['Shift / 长按御剑', '野外踏剑低飞 · 消耗灵力'],
  ['Q', '摇镇魂铃 · 命中前可弹反，破势后可处决'],
  ['R', '选择修行印 · 获得镇魂铃后'],
  ['B / G / V / C', '山行录 / 地图 / 任务殿 / 藏宝阁与储物袋'],
  ['4 / 5 / 6', '回春丹 / 聚灵丹 / 九霄引雷符'],
  ['F', '交互 / 继续对话'],
  ['1 / 2 / 3', '切换寒霜 / 玄火 / 惊雷'],
  ['Tab / Esc', '地图与线索 / 暂停'],
  ['霜＋火', '雪烬爆破 · 范围冲击'],
  ['霜＋雷', '寒雷碎甲 · 削减首领韧性'],
  ['火＋雷', '业火天劫 · 连续追踪落雷'],
];

function setText(node, message) {
  const value = String(message ?? '');
  if (node.textContent !== value) node.textContent = value;
}

function setAttribute(node, name, value) {
  const text = String(value);
  if (node.getAttribute(name) !== text) node.setAttribute(name, text);
}

function catalogRow(list, index, markup) {
  if (!list.children[index]) {
    const row = document.createElement('li');
    row.innerHTML = markup;
    list.append(row);
  }
  return list.children[index];
}

function bestExpeditionTime(best) {
  if (typeof best === 'string') return best;
  if (!Number.isFinite(best) || best <= 0) return '';
  const seconds = Math.ceil(best);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const towerCategories = {
  剑诀: ['sword', 'blade'],
  心法: ['interact', 'mind'],
  法宝: ['relic', 'relic'],
  法宝词条: ['relic', 'relic'],
};

function renderTowerBuild(list, build = []) {
  const signature = JSON.stringify(build);
  if (list.dataset.build === signature) return;
  list.dataset.build = signature;
  list.replaceChildren(...build.map((entry) => {
    const item = document.createElement('li');
    const rank = document.createElement('span');
    rank.textContent = `×${entry.rank}`;
    item.append(document.createTextNode(entry.name), rank);
    return item;
  }));
}

function updateMap(map, position, heading, markers) {
  const worldX = position?.x ?? 0;
  const worldZ = position?.z ?? 0;
  const rotation = 180 - (heading ?? 0) * 180 / Math.PI;
  const x = map.direction ? 80 : map.region.x + worldX * map.region.scale;
  const y = map.direction ? 80 : map.region.y + worldZ * map.region.scale;
  setAttribute(map.player, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rotation.toFixed(1)})`);
  if (map.direction) {
    const shiftX = x - worldX * localMapScale;
    const shiftY = y - worldZ * localMapScale;
    setAttribute(map.view, 'transform', `translate(${shiftX.toFixed(2)} ${shiftY.toFixed(2)}) scale(${localMapScale})`);
    const target = markers.find((mark) => mark.kind === 'objective');
    const dx = ((target?.x ?? worldX) - worldX) * localMapScale;
    const dy = ((target?.z ?? worldZ) - worldZ) * localMapScale;
    const distance = Math.hypot(dx, dy);
    map.direction.toggleAttribute('hidden', distance <= 64);
    if (distance > 64) {
      const pointerX = x + dx * 61 / distance;
      const pointerY = y + dy * 61 / distance;
      const angle = 90 + Math.atan2(dy, dx) * 180 / Math.PI;
      setAttribute(map.direction, 'transform', `translate(${pointerX.toFixed(2)} ${pointerY.toFixed(2)}) rotate(${angle.toFixed(1)})`);
    }
  }
  const registry = JSON.stringify(markers);
  if (map.registry === registry) return;
  map.registry = registry;
  const points = document.createDocumentFragment();
  const objectives = document.createDocumentFragment();
  for (const marker of markers) {
    if (!Number.isFinite(marker.x) || !Number.isFinite(marker.z)) continue;
    const pin = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const kind = Object.hasOwn(markerShapes, marker.kind) ? marker.kind : 'objective';
    pin.setAttribute('d', markerShapes[kind]);
    pin.setAttribute('transform', `translate(${marker.x} ${marker.z})`);
    pin.setAttribute('class', `map-point ${kind}`);
    (kind === 'objective' ? objectives : points).append(pin);
  }
  points.append(objectives);
  map.points.replaceChildren(points);
}

export function createHud(root, onAction) {
  root.innerHTML = `
    <div class="hud-edge" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <section class="story-rail" aria-label="章节与任务">
      <header class="lobby-location" data-ref="lobbyLocation" hidden>
        <strong>青冥剑宗</strong><span data-ref="lobbyZone">青云广场</span>
      </header>
      ${sectMinimap()}
      <header class="game-brand">
        <div class="game-wordmark"><h1>青冥问道</h1><span class="game-seal" aria-hidden="true">青<br>冥</span></div>
        <div class="wordmark-foot">AZURE CLOUD DAO</div>
      </header>
      <div class="story-navigation">
        <div class="chapter-label"><span class="chapter-glyph" aria-hidden="true">◇</span><span data-ref="chapterNumber">第一章</span><span class="chapter-divider"></span><span data-ref="chapterName">寒灯引</span></div>
        <button type="button" class="expedition-entry" data-action="expeditions" data-ref="expeditionEntry" aria-haspopup="dialog" aria-expanded="false" title="山行录（B）">${icon('journal')}<span>山行录</span><kbd>B</kbd></button>
      </div>
      <div class="world-nav-row" aria-label="大世界与宗门入口">
        <button type="button" class="world-nav-pill return-sect-pill" data-action="return-sect" data-ref="returnSectBtn" title="御剑返回宗门大厅" hidden>回宗门大厅</button>
        <button type="button" class="world-nav-pill" data-action="world-map" title="打开山海大舆图（G）">山海舆图<kbd>G</kbd></button>
        <button type="button" class="world-nav-pill" data-action="sect-order" title="加入宗门 / 散修 / 开宗立派 / 法宝灵丹（O）">宗门仙途<kbd>O</kbd></button>
        <button type="button" class="world-nav-pill" data-action="quests" title="打开宗门任务殿（V）">任务殿<kbd>V</kbd></button>
        <button type="button" class="world-nav-pill" data-action="pavilion" title="打开藏宝阁与储物袋（C）">藏宝阁<kbd>C</kbd></button>
        <button type="button" class="world-nav-pill" data-action="companions" title="打开伴灵谱（P）">伴灵谱<kbd>P</kbd></button>
        <span class="world-currency-chip" data-ref="currencyChip">灵石 90 <span>· 外门弟子</span></span>
        <span class="sky-clock-chip" data-ref="skyChip">晴昼</span>
      </div>
      <article class="objective-panel" data-ref="objectivePanel" data-action="lobby-go-goal" title="在大厅点击可自动寻路前往目标地标">
        <div class="objective-crest" aria-hidden="true">${icon('interact')}</div>
        <div>
          <span class="objective-caption" data-ref="objectiveCaption">当前指引</span>
          <h2 data-ref="objective"></h2>
          <p data-ref="objectiveDetail"></p>
        </div>
      </article>
    </section>
    <aside class="map-rail" data-ref="mapRail" aria-label="地图与设置">
      <button type="button" class="minimap" data-action="map" data-ref="minimapButton" aria-label="打开山行图与线索（Tab）" title="山行图与线索（Tab）">${minimap()}</button>
      <div class="map-label"><span data-ref="mapZone">寒灯山道</span><kbd>Tab</kbd></div>
      <div class="utilities">
        <button type="button" class="utility-button" data-ref="lobbyOrder" data-action="sect-order" title="仙途宗门谱：加入宗门 / 散修 / 开宗立派 / 法宝灵丹（O）" aria-label="仙途宗门谱（O）">${icon('star')}</button>
        <button type="button" class="utility-button" data-ref="lobbyTravel" data-action="world-map" aria-haspopup="dialog" aria-expanded="false" hidden>${icon('map')}</button>
        ${utility('mute', 'sound', '切换声音（M）')}
        ${utility('help', 'help', '操作说明（H）')}
        ${utility('pause', 'pause', '暂停（Esc）')}
      </div>
      <details class="tower-quick" data-ref="towerQuick" hidden>
        <summary>${icon('tower')}<span data-ref="towerFloor"></span></summary>
        <div class="tower-quick-sheet">
          <ul class="tower-build" data-ref="towerQuickBuild" aria-label="当前构筑"></ul>
          <span data-ref="towerQuickEmpty">尚未习得道箓</span>
        </div>
      </details>
    </aside>
    <div class="boss-banner" data-ref="boss" hidden>
      <div class="boss-heading"><span class="boss-name" data-ref="bossName"></span><span class="boss-phase" data-ref="bossPhase" hidden></span></div>
      <div class="boss-track" role="meter" aria-label="首领气血" data-ref="bossHealth"><div class="boss-fill" data-ref="bossFill"></div></div>
      <div class="boss-poise" data-ref="bossPoise" hidden>
        <span>韧性</span><div class="boss-poise-track" role="meter" aria-label="首领韧性" data-ref="bossPoiseMeter"><div class="boss-poise-fill" data-ref="bossPoiseFill"></div></div>
      </div>
      <div class="boss-warning" data-ref="warning" role="status" hidden></div>
    </div>
    <div class="hud-notice" data-ref="notice" role="status" hidden></div>
    <aside class="closure-card" data-ref="closureCard" role="status" aria-live="polite" hidden>
      <span class="closure-kicker">✦ 历练收口</span>
      <strong data-ref="closureTitle"></strong>
      <div class="closure-gains" data-ref="closureGains"></div>
      <div class="closure-realm" data-ref="closureRealm"></div>
      <div class="closure-next" data-ref="closureNext"></div>
      <div class="closure-actions">
        <button type="button" class="closure-btn-primary" data-action="closure-return">御剑回宗门大厅</button>
        <button type="button" class="closure-btn-secondary" data-action="closure-close">继续探索</button>
      </div>
    </aside>
    <div class="lobby-cue" data-ref="lobbyCue" hidden>
      <i aria-hidden="true"></i>
      <button type="button" class="interact-prompt" data-ref="lobbyPrompt" data-action="interact" hidden>
        <kbd>F</kbd><span data-ref="lobbyPromptText"></span><span class="lobby-link-action" data-ref="lobbyLinkAction" hidden>前往 →</span>
      </button>
      <div class="lobby-preview" data-ref="lobbyPreview" hidden>
        <div><strong data-ref="lobbyPreviewName"></strong><span>预览</span></div>
        <p data-ref="lobbyPreviewDescription"></p>
      </div>
    </div>
    <div class="story-prompts">
      <button type="button" class="interact-prompt" data-ref="prompt" data-action="interact" hidden><kbd>F</kbd><span></span></button>
      <button type="button" class="dialogue-panel" data-ref="dialogue" data-action="dialogue" hidden>
        <span class="dialogue-speaker" data-ref="speaker"></span>
        <span class="dialogue-text" data-ref="dialogueText"></span>
        <span class="dialogue-next"><kbd data-ref="dialogueKey">F</kbd><span data-ref="dialogueCaption">继续 ↓</span></span>
      </button>
    </div>
    <div class="survival" aria-label="人物状态">
      <button type="button" class="spirit-seal" data-action="open-cultivation" data-ref="realmSeal" aria-label="当前境界（点击打开境界修炼）" title="当前境界（点击修炼破层 / 渡劫）">
        <span class="spirit-seal-inner"><span data-ref="realmFirst">炼</span><span data-ref="realmSecond">气</span></span>
      </button>
      <div class="vitals">
        <div class="vital health">
          <span class="vital-name">气血</span><div class="vital-track" role="meter" aria-label="气血"><span></span></div><span class="vital-value" data-ref="healthValue"></span>
        </div>
        <div class="vital spirit">
          <span class="vital-name">灵力</span><div class="vital-track" role="meter" aria-label="灵力"><span></span></div><span class="vital-value" data-ref="spiritValue"></span>
        </div>
      </div>
      <div class="lobby-status" data-ref="lobbyStatus" hidden>
        <strong data-ref="lobbyEconomy">灵石 90 · 照雪·外门弟子</strong>
        <span data-ref="lobbySky">破晓</span>
      </div>
    </div>
    <div class="arts-rail" aria-label="术法与战斗">
      <div class="element-picker" aria-label="当前元素">
        ${Object.entries(elements).map(([id, element]) => `<button type="button" class="element-button ${id}" data-action="element:${id}" title="${element.name}（${element.key}）" aria-label="${element.name}（${element.key}）" aria-pressed="false">${icon(id)}<span>${element.name}</span><kbd>${element.key}</kbd></button>`).join('')}
      </div>
      <div class="action-bar">
        ${slot('attack', 'sword', '剑击', 'J')}
        ${slot('skill', 'frost', '灵诀', 'E')}
        ${slot('dash', 'dash', '闪避', 'Space')}
        ${slot('relic', 'lock', '法宝', 'Q')}
      </div>
      <div class="quick-consumables" aria-label="丹药与符箓快捷栏">
        <button type="button" class="consumable-slot" data-action="use-item:heal_pill" data-ref="quickHeal" title="回春丹（4）"><kbd>4</kbd>回春丹 <strong data-ref="quickHealCount">0</strong></button>
        <button type="button" class="consumable-slot" data-action="use-item:spirit_pill" data-ref="quickSpirit" title="聚灵丹（5）"><kbd>5</kbd>聚灵丹 <strong data-ref="quickSpiritCount">0</strong></button>
        <button type="button" class="consumable-slot" data-action="use-item:thunder_talisman" data-ref="quickThunder" title="九霄引雷符（6）"><kbd>6</kbd>引雷符 <strong data-ref="quickThunderCount">0</strong></button>
      </div>
      <span class="hidden-announcement" role="status" data-ref="counterCue"></span>
      <span class="hidden-announcement" role="status" data-ref="relicCue"></span>
    </div>
    <div class="keyboard-hint" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>移动</span><i></i><kbd>F</kbd><span>交互</span></div>
    <div class="touch-move" data-ui-surface aria-label="方向摇杆"><div></div></div>
    <button type="button" class="flight-control" data-ref="flightControl" data-ui-surface aria-label="按住御剑" hidden>${icon('sword')}<span>御剑</span><kbd>Shift</kbd></button>
    <section class="game-overlay" data-ref="overlay" hidden>
      <div class="overlay-sheet" data-ref="sheet" role="dialog" aria-modal="true" aria-labelledby="overlay-title" data-ui-surface>
        <div class="overlay-crest" data-ref="screenGlyph"></div>
        <div class="ending-choice" data-ref="endingChoice" hidden></div>
        <h2 id="overlay-title" data-ref="screenTitle"></h2>
        <p data-ref="screenText"></p>
        <dl class="controls-list" data-ref="guide" hidden>${guide.map(([key, action]) => `<div><dt>${action}</dt><dd><kbd>${key}</kbd></dd></div>`).join('')}</dl>
        <div class="training-options" data-ref="training" aria-label="可选修行印" hidden>
          ${Object.entries(trainings).map(([id, seal]) => `<button type="button" class="training-option ${id}" data-action="training:${id}" aria-pressed="false">
            <span class="training-mark">${icon(id)}</span>
            <span class="training-description"><strong>${seal.name}</strong><span>${seal.text}</span></span>
          </button>`).join('')}
        </div>
        <div class="tower-draft" data-ref="towerDraft" hidden>
          <div class="tower-draft-choices" data-ref="towerChoices" role="group" aria-label="三选一"></div>
          <ul class="tower-build" data-ref="towerDraftBuild" aria-label="当前构筑" hidden></ul>
        </div>
        <div class="world-panel-body" data-ref="worldPanel" hidden></div>
        <div class="report-preview" data-ref="reportPreview" hidden>
          <img class="report-image" data-ref="reportImage" alt="青冥问道战报图" />
          <p class="report-status" data-ref="reportStatus" role="status"></p>
        </div>
        <div class="expedition-catalog" data-ref="expeditionCatalog" tabindex="0" aria-label="主线、秘境与修行" hidden>
          <section class="expedition-chapters" aria-labelledby="expedition-chapters-title">
            <h3 id="expedition-chapters-title">主线三章</h3>
            <ol data-ref="expeditionChapters"></ol>
          </section>
          <section class="expedition-activities" aria-labelledby="expedition-activities-title">
            <h3 id="expedition-activities-title">秘境与试炼</h3>
            <p class="expedition-restriction" data-ref="expeditionRestriction" hidden></p>
            <ul data-ref="expeditionActivities"></ul>
            <div class="daily-tower-card" data-ref="dailyTowerCard">
              <div class="daily-tower-head">
                <div class="expedition-activity-title">${icon('tower')}<h4 data-ref="dailyTitle">每日同种雪塔</h4></div>
                <span class="daily-record" data-ref="dailyRecord"></span>
              </div>
              <p class="daily-summary">同一天所有玩家面对相同的敌阵与道箓机缘，适合比拼通关速度、无伤与化凡一命。</p>
              <div class="daily-controls">
                <div class="mode-toggle" role="group" aria-label="雪塔挑战模式">
                  <button type="button" data-action="tower-mode:standard" data-ref="modeStandard" aria-pressed="true">常规问剑</button>
                  <button type="button" data-action="tower-mode:mortal" data-ref="modeMortal" aria-pressed="false">化凡一命</button>
                </div>
                <button type="button" class="daily-enter" data-action="daily-tower" data-ref="dailyEnter">进入今日雪塔</button>
              </div>
            </div>
          </section>
          <section class="expedition-realm" aria-labelledby="expedition-realm-title">
            <div class="expedition-cultivation-heading">
              <h3 id="expedition-realm-title">境界渡劫</h3>
              <span class="expedition-insight">${icon('thunder')}道行 <strong data-ref="realmInsight"></strong></span>
            </div>
            <div class="realm-card">
              <div class="realm-card-info">
                <div class="realm-card-title"><strong data-ref="realmCurrent"></strong><span data-ref="realmNext"></span></div>
                <p data-ref="realmSummary"></p>
                <div class="realm-track" role="meter" aria-label="道行进度" data-ref="realmMeter"><span data-ref="realmFill"></span></div>
              </div>
              <button type="button" data-action="realm-breakthrough" data-ref="realmAction"></button>
            </div>
          </section>
          <section class="expedition-cultivation" aria-labelledby="expedition-cultivation-title">
            <div class="expedition-cultivation-heading">
              <h3 id="expedition-cultivation-title">修行经脉</h3>
              <span class="expedition-essence">${icon('interact')}灵砂 <strong data-ref="expeditionEssence"></strong></span>
            </div>
            <ul data-ref="expeditionUpgrades"></ul>
            <p class="expedition-cultivation-notice" data-ref="expeditionCultivationNotice" role="status"></p>
          </section>
          <section class="expedition-jade" aria-labelledby="expedition-jade-title">
            <div class="expedition-cultivation-heading">
              <h3 id="expedition-jade-title">玉简传功 · 跨设备存档</h3>
            </div>
            <p>将主线检查点、境界、经脉与雪塔战绩封入玉简码，在任意设备粘贴导入即可续玩。</p>
            <div class="jade-controls">
              <input type="text" class="jade-input" data-ref="jadeInput" placeholder="粘贴 XJWD1-... 玉简码，或点击生成" aria-label="玉简存档码" spellcheck="false" autocomplete="off" />
              <button type="button" data-action="jade-export" data-ref="jadeExport">生成并复制</button>
              <button type="button" data-action="jade-import" data-ref="jadeImport">导入玉简</button>
            </div>
            <p class="jade-status" data-ref="jadeStatus" role="status"></p>
          </section>
        </div>
        <div class="overlay-map" data-ref="largeMap" tabindex="0" aria-label="山行图与沿途拾记" hidden>
          <div class="map-page">
            <div class="atlas-pager" data-ref="atlasPager" role="group" aria-label="图幅" hidden>
              <button type="button" data-map-region="snow" aria-pressed="true">寒灯山与雪线</button>
              <button type="button" data-map-region="tide" aria-pressed="false">潮生观</button>
            </div>
            <div class="map-position"><span>当前位置</span><strong data-ref="atlasZone"></strong></div>
            <p class="atlas-active-route" data-ref="atlasRoute" hidden></p>
            ${Object.keys(atlasRegions).map(routeSheet).join('')}
            <div class="map-legend"><span>◆ 路引</span><span>▲ 你的方向</span><span>✓ 已调查</span></div>
          </div>
          <section class="map-journal" aria-labelledby="journal-title">
            <h3 id="journal-title">沿途拾记</h3>
            <p data-ref="journalEmpty">调查发光的遗物，拾得的线索会记在这里。</p>
            <ul data-ref="journal"></ul>
          </section>
        </div>
        <div class="overlay-actions" data-ref="screenActions"></div>
      </div>
    </section>
    <div class="teleport-veil" data-ref="teleportVeil" hidden>
      <div class="teleport-veil-inner">
        <div class="teleport-veil-ring" aria-hidden="true"></div>
        <strong data-ref="teleportTitle">御剑遁光</strong>
        <span>正在按需加载该区域灵脉与景致…</span>
      </div>
    </div>
    <div id="sect-app-root" data-ref="sectAppRoot"></div>`;

  const query = (selector) => root.querySelector(selector);
  const refs = Object.fromEntries(Array.from(root.querySelectorAll('[data-ref]'), (node) => [node.dataset.ref, node]));
  const utilities = { mute: query('.utility-button[data-action=mute]') };
  const actionSlots = Object.fromEntries(['attack', 'skill', 'dash', 'relic'].map((action) => {
    const button = query('.action-slot.' + action);
    return [action, { button, art: button.querySelector('.slot-art'), count: button.querySelector('.slot-count'), label: button.querySelector('.slot-label') }];
  }));
  const meters = Object.fromEntries(['health', 'spirit'].map((stat) => {
    const track = query(`.vital.${stat} .vital-track`);
    return [stat, { track, fill: track.firstElementChild }];
  }));
  const maps = Object.fromEntries(Array.from(root.querySelectorAll('.terrain-map'), (svg) => {
    const id = svg.dataset.mapPage || 'mini';
    return [id, {
      svg, region: atlasRegions[id],
      view: svg.querySelector('[data-map-view]'),
      direction: svg.querySelector('[data-map-direction]'),
      player: svg.querySelector('[data-map-player]'),
      points: svg.querySelector('[data-points]'),
      registry: null,
    }];
  }));
  let mapRegion = 'snow';
  let mapState;
  let expeditionRegistry;
  let towerChoiceRegistry;

  function renderTowerDraft(draft) {
    const build = draft?.build ?? [];
    renderTowerBuild(refs.towerDraftBuild, build);
    refs.towerDraftBuild.hidden = !build.length;
    const choices = draft?.choices ?? [];
    const signature = JSON.stringify(choices);
    if (signature === towerChoiceRegistry) return;
    towerChoiceRegistry = signature;
    const moveFocus = refs.towerChoices.contains(document.activeElement);
    refs.towerChoices.replaceChildren(...choices.map((choice, index) => {
      const button = document.createElement('button');
      const [glyph, kind] = Object.hasOwn(towerCategories, choice.category) ? towerCategories[choice.category] : towerCategories.剑诀;
      button.type = 'button';
      button.className = 'tower-choice';
      button.dataset.action = `tower-pick:${choice.id}`;
      button.dataset.kind = kind;
      button.innerHTML = `
        <span class="tower-choice-top">${icon(glyph)}<span></span><kbd>${index + 1}</kbd></span>
        <strong></strong><span class="tower-choice-summary"></span><span class="tower-choice-rank"></span>`;
      setText(button.querySelector('.tower-choice-top > span'), choice.category);
      setText(button.querySelector('strong'), choice.name);
      setText(button.querySelector('.tower-choice-summary'), choice.summary);
      setText(button.querySelector('.tower-choice-rank'), choice.temporary ? '仅下一层' : choice.rank > 0 ? `升至第 ${choice.rank + 1} 阶` : '初习');
      return button;
    }));
    if (moveFocus) refs.towerChoices.firstElementChild?.focus({ preventScroll: true });
  }

  function renderExpeditions(journal) {
    if (!journal) return;
    const registry = JSON.stringify(journal);
    if (registry === expeditionRegistry) return;
    expeditionRegistry = registry;
    const { chapters, activities, upgrades, essence, active, inCombat, realm, daily, towerMode } = journal;
    const restricted = active || inCombat;
    const focused = document.activeElement;
    if (daily) {
      const rec = daily.record;
      setText(refs.dailyTitle, `每日同种雪塔 · ${daily.dateKey}`);
      const parts = [];
      if (rec.bestFloor > 0) parts.push(`今日最高 ${rec.bestFloor} 层`);
      if (rec.bestSeconds > 0) parts.push(`最快 ${bestExpeditionTime(rec.bestSeconds)}`);
      if (rec.noHit) parts.push('已达成无伤');
      if (rec.mortalBestFloor > 0) parts.push(`化凡 ${rec.mortalBestFloor} 层`);
      setText(refs.dailyRecord, parts.length ? parts.join(' · ') : '今日尚未登塔');
      setAttribute(refs.modeStandard, 'aria-pressed', towerMode !== 'mortal');
      setAttribute(refs.modeMortal, 'aria-pressed', towerMode === 'mortal');
      refs.dailyEnter.disabled = restricted;
      refs.jadeImport.disabled = restricted;
    }
    if (realm) {
      const capped = !realm.nextName;
      const ratio = capped ? 1 : Math.min(1, realm.insight / Math.max(1, realm.requirement));
      setText(refs.realmInsight, capped ? `${realm.insight} · 已圆满` : `${realm.insight} / ${realm.requirement}`);
      setText(refs.realmCurrent, `${realm.name}境`);
      setText(refs.realmNext, capped ? '已臻至境' : `下一境 · ${realm.nextName}`);
      setText(refs.realmSummary, capped
        ? '已历四重天劫，御剑悬月俱成。'
        : '经由主线、秘境与雪塔积攒道行。道行齐备后可入雷台撑过二十秒天雷，提升体魄、灵力、伤害与剑光仪态。');
      refs.realmFill.style.transform = `scaleX(${ratio})`;
      setAttribute(refs.realmMeter, 'aria-valuemin', 0);
      setAttribute(refs.realmMeter, 'aria-valuemax', capped ? Math.max(1, realm.insight) : realm.requirement);
      setAttribute(refs.realmMeter, 'aria-valuenow', realm.insight);
      refs.realmAction.disabled = capped || restricted || !realm.available;
      setText(refs.realmAction, capped ? '已臻化神' : realm.available ? `渡劫至${realm.nextName}` : '道行未足');
      setAttribute(refs.realmAction, 'aria-label', capped ? '已臻化神境' : realm.available ? `开始渡劫至${realm.nextName}境` : `需 ${realm.requirement} 道行方可渡劫至${realm.nextName}境`);
    }
    setText(refs.expeditionEssence, essence);
    refs.expeditionRestriction.hidden = !restricted;
    setText(refs.expeditionRestriction, active ? '返回原处后可进入其他秘境或修行。' : '脱离战斗后可进入秘境或修行。');
    chapters.forEach((chapter, index) => {
      const row = catalogRow(refs.expeditionChapters, index, '<strong></strong><p></p><span class="expedition-chapter-status">循主线开启</span>');
      setText(row.children[0], chapter.name);
      setText(row.children[1], chapter.summary);
      row.children[2].hidden = chapter.unlocked;
      row.classList.toggle('is-locked', !chapter.unlocked);
    });
    const activityGlyphs = { trial: 'sword', mirror: 'frost', star: 'star', tower: 'tower' };
    activities.forEach((activity, index) => {
      const glyph = Object.hasOwn(activityGlyphs, activity.id) ? activityGlyphs[activity.id] : 'interact';
      const row = catalogRow(refs.expeditionActivities, index, `
        <div class="expedition-activity-title">${icon(glyph)}<h4></h4></div>
        <p class="expedition-activity-summary"></p>
        <div class="expedition-record"><span></span><span></span></div>
        <button type="button"></button>`);
      setAttribute(row, 'data-kind', activity.id);
      setText(row.querySelector('h4'), activity.name);
      setText(row.querySelector('p'), activity.summary);
      const [reward, record] = row.querySelector('.expedition-record').children;
      const best = bestExpeditionTime(activity.best);
      const rewardLabel = typeof activity.reward === 'number' ? `灵砂 ×${activity.reward}` : activity.reward;
      setText(reward, activity.unlocked ? rewardLabel : activity.unlockText || '完成前置探索后开放');
      const recordLabel = activity.id === 'tower'
        ? activity.highestFloor > 0 ? `最高 ${activity.highestFloor} 层` : ''
        : activity.completions ? `通关 ${activity.completions} 次${best ? ` · 最快 ${best}` : ''}` : '';
      setText(record, recordLabel);
      record.hidden = !recordLabel;
      const button = row.querySelector('button');
      setAttribute(button, 'data-action', `expedition:${activity.id}`);
      setAttribute(button, 'aria-label', activity.unlocked ? `进入${activity.name}` : `${activity.name}未开放`);
      button.disabled = !activity.unlocked || restricted;
      setText(button, activity.unlocked ? (recordLabel ? '再次挑战' : '进入') : '未开放');
    });
    upgrades.forEach((upgrade, index) => {
      const row = catalogRow(refs.expeditionUpgrades, index, `
        <div class="expedition-upgrade-text"><h4></h4><p></p></div>
        <span class="expedition-rank"></span><button type="button"></button>`);
      const [description, rank, button] = row.children;
      const mastered = upgrade.level >= upgrade.max;
      setText(description.children[0], upgrade.name);
      setText(description.children[1], upgrade.summary);
      setText(rank, `${upgrade.level} / ${upgrade.max}`);
      setAttribute(rank, 'aria-label', `修行层数 ${upgrade.level}，上限 ${upgrade.max}`);
      setAttribute(button, 'data-action', `cultivate:${upgrade.id}`);
      setAttribute(button, 'aria-label', mastered ? `${upgrade.name}已圆满` : `消耗 ${upgrade.cost} 灵砂修习${upgrade.name}`);
      button.disabled = mastered || restricted || essence < upgrade.cost;
      setText(button, mastered ? '已圆满' : `${upgrade.cost} 灵砂`);
    });
    while (refs.expeditionChapters.children.length > chapters.length) refs.expeditionChapters.lastElementChild.remove();
    while (refs.expeditionActivities.children.length > activities.length) refs.expeditionActivities.lastElementChild.remove();
    while (refs.expeditionUpgrades.children.length > upgrades.length) refs.expeditionUpgrades.lastElementChild.remove();
    if (focused instanceof HTMLButtonElement && focused.disabled && refs.expeditionCatalog.contains(focused)) {
      const next = refs.expeditionUpgrades.querySelector('button:not(:disabled)') || refs.screenActions.firstElementChild;
      next?.focus({ preventScroll: true });
    }
  }

  function renderAtlas(region, state) {
    mapRegion = region;
    for (const button of refs.atlasPager.children) {
      const id = button.dataset.mapRegion;
      setAttribute(button, 'aria-pressed', id === mapRegion);
      maps[id].svg.toggleAttribute('hidden', id !== mapRegion);
    }
    const routeName = routes[state.route];
    refs.atlasRoute.hidden = region !== 'tide' || !routeName;
    setText(refs.atlasRoute, routeName);
    updateMap(maps[region], state.position, state.heading, state.markers ?? []);
  }

  root.addEventListener('click', (event) => {
    const page = event.target.closest('button[data-map-region]');
    if (page) {
      renderAtlas(page.dataset.mapRegion, mapState);
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    if (event.detail > 0) button.blur();
    if (button.dataset.action === 'jade-import') {
      onAction({ jadeImport: refs.jadeInput.value });
      return;
    }
    onAction(button.dataset.action);
  });
  refs.overlay.addEventListener('keydown', (event) => {
    const scrollKeys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp', ' '];
    if ([refs.largeMap, refs.expeditionCatalog].includes(event.target) && scrollKeys.includes(event.key)) {
      event.stopPropagation();
      return;
    }
    if (event.key !== 'Tab') return;
    event.stopPropagation();
    const actions = refs.screenActions.children;
    let first = actions[0];
    if (!refs.training.hidden) first = refs.training.firstElementChild;
    if (!refs.largeMap.hidden) first = refs.largeMap;
    if (!refs.worldPanel.hidden) first = refs.worldPanel.querySelector('button:not(:disabled)') ?? first;
    if (!refs.expeditionCatalog.hidden) first = refs.expeditionCatalog;
    if (!refs.towerDraft.hidden && refs.towerChoices.firstElementChild) first = refs.towerChoices.firstElementChild;
    const last = actions[actions.length - 1];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const pad = query('.touch-move');
  const handle = pad.firstElementChild;
  let movePointer = null;
  let flightPointer = null;
  const flightButton = refs.flightControl;
  function releaseFlight(event) {
    if (flightPointer === null || (event?.pointerId !== undefined && event.pointerId !== flightPointer)) return;
    const previous = flightPointer;
    flightPointer = null;
    if (flightButton.hasPointerCapture(previous)) flightButton.releasePointerCapture(previous);
    onAction({ flight: false });
  }
  flightButton.addEventListener('pointerdown', (event) => {
    if (flightPointer !== null || event.button !== 0) return;
    event.preventDefault();
    flightPointer = event.pointerId;
    flightButton.setPointerCapture(event.pointerId);
    onAction({ flight: true });
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) flightButton.addEventListener(event, releaseFlight);
  function move(event) {
    const bounds = pad.getBoundingClientRect();
    const radius = bounds.width * .34;
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    const magnitude = Math.max(radius, Math.hypot(dx, dy));
    const moveX = dx / magnitude;
    const moveY = dy / magnitude;
    handle.style.transform = `translate(${moveX * radius}px,${moveY * radius}px)`;
    pad.classList.add('is-held');
    onAction({ moveX, moveY });
  }
  function release(event) {
    if (movePointer === null || (event?.pointerId !== undefined && event.pointerId !== movePointer)) return;
    const previous = movePointer;
    movePointer = null;
    if (pad.hasPointerCapture(previous)) pad.releasePointerCapture(previous);
    pad.classList.remove('is-held');
    handle.style.transform = '';
    onAction({ moveX: 0, moveY: 0 });
  }
  pad.addEventListener('pointerdown', (event) => {
    if (movePointer !== null) return;
    event.preventDefault();
    movePointer = event.pointerId;
    pad.setPointerCapture(event.pointerId);
    move(event);
  });
  pad.addEventListener('pointermove', (event) => {
    if (movePointer === event.pointerId) move(event);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(event, release);
  window.addEventListener('blur', release);
  window.addEventListener('blur', releaseFlight);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { release(); releaseFlight(); }
  });

  function meter(stat, value, maximum) {
    const data = meters[stat];
    data.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, value / (maximum || 1)))})`;
    setAttribute(data.track, 'aria-valuenow', Math.ceil(value));
    setAttribute(data.track, 'aria-valuemax', maximum);
    setAttribute(data.track, 'aria-valuemin', 0);
    setText(refs[stat + 'Value'], `${Math.ceil(value)}/${maximum}`);
  }
  function cooldown(action, seconds) {
    const { button, count } = actionSlots[action];
    const active = seconds > 0.05;
    button.classList.toggle('is-cooling', active);
    count.hidden = !active;
    if (active) setText(count, seconds < 1 ? seconds.toFixed(1) : Math.ceil(seconds));
  }

  function bossMeter(meter, fill, value, maximum) {
    const actual = Math.max(0, Math.min(maximum, value));
    fill.style.transform = `scaleX(${actual / maximum})`;
    setAttribute(meter, 'aria-valuemax', maximum);
    setAttribute(meter, 'aria-valuenow', Math.ceil(actual));
  }

  let previousElement;
  let previousBellMode;
  let previousMute;
  let previousScreen;
  let previousFocus;
  let previousNotice;
  let previousJournal;
  let activeCounterWindow = 0;
  let counterVisible = false;
  let previousTraining;
  let previousWorldPanelSig = '';
  let previousSectMap;
  let previousSectMapBackdrop;
  return {
    positionLobbyCue(x, y) {
      refs.lobbyCue.style.setProperty('--cue-x', `${Math.round(x)}px`);
      refs.lobbyCue.style.setProperty('--cue-y', `${Math.round(y)}px`);
    },
    update(state) {
      const element = elements[state.element] ? state.element : 'frost';
      const screen = screens[state.screen] ? state.screen : 'play';
      const isPlaying = screen === 'play';
      const expeditionActive = Boolean(state.expeditionActive);
      const customRegion = state.customRegion;
      const tower = state.tower;
      const lobby = Boolean(state.lobby);
      const room = Boolean(state.peacefulSectRoom);
      root.toggleAttribute('data-sect-lobby', lobby || room);
      root.toggleAttribute('data-sect-room', room);
      refs.lobbyLocation.hidden = !lobby && !room;
      refs.lobbyTravel.hidden = !lobby;
      const hasSectMap = customRegion?.id === 'sect';
      refs.sectMinimap.hidden = !lobby || !hasSectMap;
      if (!refs.sectMinimap.hidden) {
        if (previousSectMapBackdrop !== state.sectMapBackdrop) {
          previousSectMapBackdrop = state.sectMapBackdrop;
          refs.sectMinimapImage.hidden = !state.sectMapBackdrop;
          if (state.sectMapBackdrop) refs.sectMinimapImage.src = state.sectMapBackdrop;
        }
        updateSectMinimapPlayer(refs.sectMinimapPlayer, state.position);
        setAttribute(refs.sectMinimap, 'aria-expanded', screen === 'sect-map');
      }
      const lobbyMapLabel = hasSectMap ? '宗门地图（G）' : '山海舆图（G）';
      setAttribute(refs.lobbyTravel, 'title', lobbyMapLabel);
      setAttribute(refs.lobbyTravel, 'aria-label', lobbyMapLabel);
      setAttribute(refs.lobbyTravel, 'aria-expanded', screen === 'sect-map' || screen === 'world-map');
      refs.lobbyTravel.classList.toggle('is-sect-map-entry', hasSectMap);
      refs.lobbyStatus.hidden = !lobby && !room;
      refs.returnSectBtn.hidden = lobby || room || expeditionActive || !isPlaying;
      refs.returnSectBtn.disabled = Boolean(state.enemiesLeft > 0);
      const showClosure = Boolean(state.closure) && isPlaying && !lobby && !expeditionActive;
      refs.closureCard.hidden = !showClosure;
      if (showClosure) {
        setText(refs.closureTitle, state.closure.title);
        setText(refs.closureGains, (state.closure.gains || []).join(' · '));
        setText(refs.closureRealm, state.closure.realmLine || '');
        refs.closureRealm.classList.toggle('is-ready', Boolean(state.closure.realmReady));
        setText(refs.closureNext, state.closure.nextLine || '');
      }
      if (lobby || room) {
        setText(refs.lobbyLocation.firstElementChild, customRegion?.name || '青冥剑宗');
        setText(refs.lobbyZone, room ? '青冥剑宗' : state.zone?.split(' · ').at(-1) || '青云广场');
        setText(refs.objectiveCaption, room ? '场所指引' : '当前指引 · 点击自动寻路');
      } else {
        setText(refs.objectiveCaption, '当前指引');
      }
      root.dataset.screen = screen;
      setAttribute(root, 'data-phase', state.phase || 'approach');
      setAttribute(root, 'data-route', Object.hasOwn(routes, state.route) ? state.route : '');
      const chapter = state.chapter === 2 || state.chapter === 3 ? state.chapter : 1;
      const [chapterNumber, chapterName] = chapterNames[chapter - 1];
      const breakthrough = state.phase === 'breakthrough';
      setText(refs.chapterNumber, breakthrough ? '渡劫' : expeditionActive ? '秘境' : customRegion ? '九州' : chapterNumber);
      setText(refs.chapterName, expeditionActive ? state.zone : customRegion ? customRegion.name : chapterName);
      setAttribute(root, 'data-chapter', chapter);
      refs.mapRail.classList.toggle('is-expedition', expeditionActive || Boolean(customRegion));
      refs.minimapButton.hidden = expeditionActive || Boolean(customRegion);
      setAttribute(refs.expeditionEntry, 'aria-expanded', screen === 'expeditions');
      if (state.economy) {
        const econ = state.economy;
        const roleLabel = econ.faction?.id === 'rogue'
          ? '自由散修'
          : econ.faction?.id === 'custom'
            ? `${state.ownSectName || '自建仙宗'}·宗主`
            : `${econ.faction?.short || '青冥'}·${econ.rank.name}`;
        const chipHtml = `灵石 ${econ.stones} <span>· ${roleLabel}</span>`;
        if (refs.currencyChip.innerHTML !== chipHtml) refs.currencyChip.innerHTML = chipHtml;
        if (lobby || room) {
          const cv = state.cultV2;
          const realmLabel = cv ? cv.fullLabel : (state.realmName || '炼气');
          const readyTag = cv?.canBreakthroughMajor
            ? ` · 可渡${cv.nextMajorName}劫`
            : cv?.soulForm
              ? ' · 元婴态'
              : '';
          setText(refs.lobbyEconomy, `${realmLabel}${readyTag} · 灵石 ${econ.stones} · ${roleLabel}`);
          refs.lobbyStatus.classList.toggle('is-breakthrough', Boolean(cv?.canBreakthroughMajor || state.realm?.available));
        }
        const q = econ.quickBar;
        setText(refs.quickHealCount, q.heal_pill);
        setText(refs.quickSpiritCount, q.spirit_pill);
        setText(refs.quickThunderCount, q.thunder_talisman);
        refs.quickHeal.disabled = q.heal_pill <= 0 || !isPlaying;
        refs.quickSpirit.disabled = q.spirit_pill <= 0 || !isPlaying;
        refs.quickThunder.disabled = q.thunder_talisman <= 0 || !isPlaying;
      }
      if (state.sky) {
        const mins = Math.floor(state.sky.remainingMs / 60000);
        const secs = String(Math.floor((state.sky.remainingMs % 60000) / 1000)).padStart(2, '0');
        const skyText = state.sky.marketNight ? `${state.sky.label} · 掉落×2 · ${mins}:${secs}` : `${state.sky.label} · ${mins}:${secs}`;
        setText(refs.skyChip, skyText);
        refs.skyChip.classList.toggle('is-blood-moon', Boolean(state.sky.marketNight));
        if (lobby || room) {
          setText(refs.lobbySky, state.sky.marketNight ? `${state.sky.label} · 仙楼夜拍 · ${mins}:${secs}` : skyText);
          refs.lobbySky.classList.toggle('is-blood-moon', Boolean(state.sky.marketNight));
        }
      }
      refs.teleportVeil.hidden = !state.teleporting;
      refs.flightControl.hidden = !state.flightAllowed || !isPlaying;
      refs.flightControl.classList.toggle('is-flying', Boolean(state.flying));
      if (state.teleporting) setText(refs.teleportTitle, `御剑前往 · ${state.teleporting}`);
      if (screen === 'sect-map' && state.sectMap) {
        if (previousSectMap !== state.sectMap) {
          previousSectMap = state.sectMap;
          previousWorldPanelSig = 'sect-map';
          renderSectMap(refs.worldPanel, state.sectMap, icon);
        }
      } else if (screen === 'world-map' && state.worldMap) {
        const sig = 'wm:' + JSON.stringify(state.worldMap);
        if (sig !== previousWorldPanelSig) {
          previousWorldPanelSig = sig;
          renderWorldMapPanel(refs.worldPanel, state.worldMap);
        }
      } else if (screen === 'quests' && state.questsPanel) {
        const sig = 'qp:' + JSON.stringify(state.questsPanel);
        if (sig !== previousWorldPanelSig) {
          previousWorldPanelSig = sig;
          renderQuestsPanel(refs.worldPanel, state.questsPanel);
        }
      } else if (screen === 'pavilion' && state.pavilionPanel) {
        const sig = 'pp:' + JSON.stringify(state.pavilionPanel);
        if (sig !== previousWorldPanelSig) {
          previousWorldPanelSig = sig;
          renderPavilionPanel(refs.worldPanel, state.pavilionPanel);
        }
      } else if (screen === 'auction' && state.auctionPanel) {
        previousWorldPanelSig = 'auction';
        renderAuction(refs.worldPanel, state.auctionPanel);
      } else if (screen === 'companions' && state.companionPanel) {
        const sig = 'cp:' + JSON.stringify(state.companionPanel);
        if (sig !== previousWorldPanelSig) {
          previousWorldPanelSig = sig;
          renderCompanions(refs.worldPanel, state.companionPanel);
        }
      } else if (screen === 'cave-panel' && state.cavePanel) {
        previousWorldPanelSig = 'cave';
        renderCavePanel(refs.worldPanel, state.cavePanel);
      } else {
        previousWorldPanelSig = '';
      }
      if (screen === 'expeditions') {
        renderExpeditions(state.expeditions);
        setText(refs.expeditionCultivationNotice, state.cultivationNotice);
        if (state.jadeCode && refs.jadeInput.value !== state.jadeCode && document.activeElement !== refs.jadeInput) {
          refs.jadeInput.value = state.jadeCode;
        }
        setText(refs.jadeStatus, state.jadeStatus || '');
      }
      if (screen === 'report' && state.report) {
        if (refs.reportImage.src !== state.report.dataUrl) refs.reportImage.src = state.report.dataUrl;
        setText(refs.reportStatus, state.report.status || '');
      }
      if (screen === 'tower-draft') renderTowerDraft(state.towerDraft);
      refs.towerQuick.hidden = !tower || !isPlaying;
      if (tower) {
        setText(refs.towerFloor, `第 ${tower.floor} 层 · 道箓`);
        if (isPlaying && refs.towerQuick.open) {
          const build = tower.build ?? [];
          renderTowerBuild(refs.towerQuickBuild, build);
          refs.towerQuickEmpty.hidden = build.length > 0;
        }
      }
      if (!tower || !isPlaying) {
        refs.towerQuick.open = false;
      }
      if (previousElement !== element) {
        previousElement = element;
        root.dataset.element = element;
        for (const button of root.querySelectorAll('.element-button')) setAttribute(button, 'aria-pressed', button.dataset.action === 'element:' + element);
        actionSlots.skill.art.innerHTML = icon(element);
      }
      const bellMode = !state.relicUnlocked ? 'locked'
        : isPlaying && state.executionReady ? 'execution'
          : isPlaying && state.bellWindow > 0 ? 'parry' : 'relic';
      if (previousBellMode !== bellMode) {
        const labels = { locked: '法宝尚未获得', execution: '处决（Q）', parry: '镇魂铃弹反中', relic: '镇魂铃（Q）' };
        previousBellMode = bellMode;
        actionSlots.relic.art.innerHTML = icon(bellMode === 'locked' ? 'lock' : bellMode === 'execution' ? 'execution' : 'relic');
        actionSlots.relic.button.classList.toggle('is-locked', bellMode === 'locked');
        setAttribute(actionSlots.relic.button, 'data-bell-mode', bellMode);
        setAttribute(actionSlots.relic.button, 'aria-label', labels[bellMode]);
        setAttribute(actionSlots.relic.button, 'title', labels[bellMode]);
        setText(actionSlots.relic.label, bellMode === 'execution' ? '处决' : bellMode === 'parry' ? '弹反中' : '法宝');
        setText(refs.relicCue, bellMode === 'execution' ? '首领破势，可以处决' : bellMode === 'parry' ? '镇魂铃弹反窗口已开启' : '');
      }
      actionSlots.relic.button.classList.toggle('is-ready', Boolean(state.relicReady && state.relicUnlocked));
      actionSlots.relic.button.classList.toggle('is-guard', isPlaying && state.guardReady > 0);
      const counterSeconds = isPlaying ? Math.max(0, state.counterReady || 0) : 0;
      activeCounterWindow = counterSeconds > 0 ? Math.max(activeCounterWindow, counterSeconds) : 0;
      if (counterSeconds > 0) actionSlots.attack.button.style.setProperty('--counter-ratio', counterSeconds / activeCounterWindow);
      if (counterVisible !== (counterSeconds > 0)) {
        counterVisible = counterSeconds > 0;
        actionSlots.attack.button.classList.toggle('is-counter', counterVisible);
        const attackLabel = counterVisible ? '反击（J）' : '剑击（J）';
        setAttribute(actionSlots.attack.button, 'aria-label', attackLabel);
        setAttribute(actionSlots.attack.button, 'title', attackLabel);
        setText(actionSlots.attack.label, counterVisible ? '反击' : '剑击');
        setText(refs.counterCue, counterVisible ? '可以反击' : '');
      }
      cooldown('skill', state.skillCooldown || 0);
      cooldown('dash', state.dashCooldown || 0);
      cooldown('relic', bellMode === 'execution' || bellMode === 'parry' ? 0 : state.relicCooldown || 0);
      meter('health', state.health ?? 100, state.maxHealth ?? 100);
      meter('spirit', state.spirit ?? 100, state.maxSpirit ?? 100);
      const cv = state.cultV2;
      const [realmFirst, realmSecond] = cv?.name || state.realmName || '凡人';
      const realmRank = Math.min(4, Math.max(0, (cv?.rank ?? 1) - 1));
      const realmReady = Boolean((cv?.canBreakthroughMajor || state.realm?.available) && !expeditionActive);
      setAttribute(root, 'data-realm', realmRank);
      refs.realmSeal.classList.toggle('is-ready', realmReady);
      setAttribute(refs.realmSeal, 'aria-label', realmReady
        ? `当前境界：${cv?.fullLabel || state.realmName}，可破境至${cv?.nextMajorName || state.realm?.nextName}（点击突破）`
        : `当前境界：${cv?.fullLabel || state.realmName}（点击打开境界修炼）`);
      setText(refs.realmFirst, realmFirst);
      setText(refs.realmSecond, realmSecond);

      setText(refs.mapZone, state.zone || '寒灯山道');
      setText(refs.objective, state.objective);
      setText(refs.objectiveDetail, state.objectiveDetail);
      refs.prompt.hidden = !state.prompt || !isPlaying || lobby;
      if (state.prompt) setText(refs.prompt.lastElementChild, state.prompt);
      refs.lobbyCue.hidden = !state.lobbyCue || !isPlaying || Boolean(state.dialogue);
      refs.lobbyPrompt.hidden = !state.prompt || !isPlaying || !lobby || Boolean(state.lobbyPreview);
      refs.lobbyPrompt.classList.toggle('is-link', Boolean(state.lobbyLink));
      refs.lobbyLinkAction.hidden = !state.lobbyLink;
      if (lobby && state.prompt) setText(refs.lobbyPromptText, state.lobbyLink ? '入口' : state.prompt);
      refs.lobbyPreview.hidden = !isPlaying || !state.lobbyPreview;
      if (!refs.lobbyPreview.hidden) {
        setText(refs.lobbyPreviewName, state.lobbyPreview.label);
        setText(refs.lobbyPreviewDescription, state.lobbyPreview.description);
      }
      refs.dialogue.hidden = !state.dialogue || !isPlaying;
      if (state.dialogue) {
        setText(refs.speaker, state.dialogue.speaker);
        setText(refs.dialogueText, state.dialogue.text);
        refs.dialogueKey.hidden = Boolean(state.prompt) && !lobby;
        setText(refs.dialogueCaption, state.prompt && !lobby ? '收起 ×' : '继续 ↓');
      }
      const warning = state.boss && isPlaying ? state.warning : '';
      refs.notice.hidden = !state.notice || !isPlaying || Boolean(warning);
      refs.warning.hidden = !warning;
      setText(refs.warning, warning);
      if (state.notice !== previousNotice) {
        previousNotice = state.notice;
        setText(refs.notice, state.notice);
      }
      refs.boss.hidden = !state.boss || !isPlaying;
      if (state.boss) {
        setText(refs.bossName, state.boss.name);
        const hasPoise = state.boss.maxPoise > 0 && Number.isFinite(state.boss.poise);
        const phase = state.boss.phase || 1;
        refs.bossPhase.hidden = phase < 2;
        setText(refs.bossPhase, phase === 2 ? '二阶段' : `第 ${phase} 阶段`);
        bossMeter(refs.bossHealth, refs.bossFill, state.boss.health, state.boss.maxHealth || 1);
        refs.bossPoise.hidden = !hasPoise;
        if (hasPoise) {
          bossMeter(refs.bossPoiseMeter, refs.bossPoiseFill, state.boss.poise, state.boss.maxPoise);
          const broken = state.boss.poise <= 0;
          refs.bossPoise.classList.toggle('is-broken', broken);
          setText(refs.bossPoise.firstElementChild, broken ? '破势' : '韧性');
        }
      }
      if (!expeditionActive) updateMap(maps.mini, state.position, state.heading, state.markers ?? []);
      if (screen === 'map') {
        mapState = state;
        refs.atlasPager.hidden = chapter < 3;
        const initialRegion = chapter === 3 ? 'tide' : 'snow';
        renderAtlas(previousScreen === 'map' ? mapRegion : initialRegion, state);
        setText(refs.atlasZone, state.zone || '寒灯山道');
        const journal = state.journal ?? [];
        const registry = JSON.stringify(journal);
        if (previousJournal !== registry) {
          previousJournal = registry;
          refs.journalEmpty.hidden = journal.length > 0;
          refs.journal.replaceChildren(...journal.map(({ title, text }) => {
            const entry = document.createElement('li');
            const heading = document.createElement('h4');
            const passage = document.createElement('p');
            heading.textContent = title;
            passage.textContent = text;
            entry.append(heading, passage);
            return entry;
          }));
        }
      }

      if (previousMute !== Boolean(state.muted)) {
        previousMute = Boolean(state.muted);
        utilities.mute.innerHTML = icon(previousMute ? 'muted' : 'sound');
        setAttribute(utilities.mute, 'aria-pressed', previousMute);
      }
      if (previousTraining !== state.training) {
        previousTraining = state.training;
        for (const button of refs.training.children) setAttribute(button, 'aria-pressed', button.dataset.action === 'training:' + state.training);
      }
      if (previousScreen !== screen) {
        if (previousScreen === 'play' && !isPlaying) previousFocus = document.activeElement;
        const wasSectMap = previousScreen === 'sect-map';
        previousScreen = screen;
        refs.overlay.hidden = isPlaying;
        const isWorldPanel = worldPanels.includes(screen);
        refs.sheet.classList.toggle('is-map', screen === 'map');
        refs.sheet.classList.toggle('is-expeditions', screen === 'expeditions');
        refs.sheet.classList.toggle('is-tower-draft', screen === 'tower-draft');
        refs.sheet.classList.toggle('is-report', screen === 'report');
        refs.sheet.classList.toggle('is-sect-map', screen === 'sect-map');
        refs.sheet.classList.toggle('is-world-panel', isWorldPanel && screen !== 'sect-map');
        if (isPlaying) {
          if (previousFocus instanceof HTMLElement && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
          else if (wasSectMap && !refs.sectMinimap.hidden) refs.sectMinimap.focus({ preventScroll: true });
          previousFocus = undefined;
        } else {
          release();
          releaseFlight();
          const data = screens[screen];
          const isEnding = screen === 'chapter-end' || screen === 'win';
          const ending = isEnding ? endings[state.ending] : null;
          const tideEnding = screen === 'win' && chapter === 3;
          const result = screen === 'expedition-end' ? state.expeditionResult : undefined;
          const towerTitle = screen === 'tower-draft' && state.towerDraft?.floor > 0 ? `第 ${state.towerDraft.floor} 层 · 择诀` : '';
          const title = tideEnding ? '潮退见山' : towerTitle || result?.title || ending?.title || data.title;
          const defaultText = tideEnding ? '潮水退去，澄潮镜已复明。' : result?.detail || data.text;
          refs.screenGlyph.innerHTML = icon(data.glyph);
          setText(refs.screenTitle, title);
          if (ending) setText(refs.endingChoice, `${tideEnding ? '前章故灯' : '结局'} · ${ending.choice}`);
          refs.endingChoice.hidden = !ending;
          const screenText = screen === 'pause' && breakthrough ? '渡劫中途离开不会损失道行，稍后可再次入阵。'
            : screen === 'pause' && tower ? `已过 ${tower.cleared} 层。阵中离开会放弃本局，清场后可收剑结算。`
              : screen === 'pause' && !expeditionActive ? checkpointHint(state) : isEnding && state.dialogue ? state.dialogue.text : defaultText;
          const activePause = screen === 'pause' && expeditionActive;
          setText(refs.screenText, screenText);
          refs.screenText.hidden = !screenText || (activePause && !tower && !breakthrough);
          refs.guide.hidden = screen !== 'help';
          refs.training.hidden = screen !== 'training';
          refs.largeMap.hidden = screen !== 'map';
          refs.expeditionCatalog.hidden = screen !== 'expeditions';
          refs.towerDraft.hidden = screen !== 'tower-draft';
          refs.reportPreview.hidden = screen !== 'report';
          refs.worldPanel.hidden = !isWorldPanel;
          const resumable = state.checkpoint && (screen === 'pause' || screen === 'death');
          let filteredActions = result?.noRetry ? data.actions.filter(([action]) => action !== 'expedition-retry') : [...data.actions];
          if (screen === 'expedition-end' && result?.canReport) filteredActions.splice(1, 0, ['open-report', '生成问道战报']);
          const orderedActions = result?.success ? [...filteredActions].reverse() : filteredActions;
          const screenActions = activePause
            ? [['resume', breakthrough ? '继续渡劫' : '继续探索'], ['expeditions', '山行录'], ['help', '操作说明'], ['expedition-return', breakthrough ? '放弃渡劫' : tower ? '放弃本局' : '退出秘境']]
            : orderedActions.map(([action, label]) => [
            action,
            action === 'restart' && resumable ? `从${state.checkpointName || '山门'}重来` : label,
          ]);
          if (screen === 'pause' && !expeditionActive && state.trainingAvailable) screenActions.splice(1, 0, ['training', state.training ? '切换修行印' : '选择修行印']);
          refs.screenActions.innerHTML = screenActions.map(([action, label]) => `<button type="button" data-action="${action}">${label}</button>`).join('');
          if (screen === 'map') refs.largeMap.scrollTop = 0;
          if (screen === 'expeditions') refs.expeditionCatalog.scrollTop = 0;
          let firstAction = refs.screenActions.firstElementChild;
          if (screen === 'training') firstAction = refs.training.querySelector('[aria-pressed="true"]') || refs.training.firstElementChild;
          if (screen === 'expeditions') firstAction = refs.expeditionCatalog;
          if (screen === 'tower-draft') firstAction = refs.towerChoices.firstElementChild || firstAction;
          if (isWorldPanel && screen !== 'sect-map') firstAction = refs.worldPanel.querySelector('button:not(:disabled)') ?? firstAction;
          firstAction?.focus({ preventScroll: true });
        }
      }
    },
  };
}
