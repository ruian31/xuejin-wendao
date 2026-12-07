import { Color, OrthographicCamera, Vector2, Vector4 } from 'three';
import { sectMapBounds as mapBounds } from '../regions/sect-layout.js';
import './sect-map.css';

const mapWidth = mapBounds.maxX - mapBounds.minX;
const mapHeight = mapBounds.maxZ - mapBounds.minZ;
const districts = ['山门', '主殿与侧院', '生活院', '丹器坊', '后山'];
const markerOffsets = {
  'sect-quests': [-2.4, -1.1],
  'sect-cultivate': [0, -.8],
  'sect-cave': [0, .75],
  'sect-pavilion': [2, .6],
  'sect-order-pillar': [-.9, .8],
  'sect-alchemy-mini': [.2, .1],
  'sect-forge': [1.7, -.75],
  'sect-fortune': [-2.25, -1.8],
  'sect-fishing': [.9, .45],
  'sect-founder-stele': [-1.2, 0],
  'sect-library': [-.85, -1.8],
  'sect-lecture-court': [-.42, -1.01],
  'sect-spirit-well': [-.8, -.2],
  'sect-ginkgo-stone': [-.85, .1],
  'sect-herb-yard': [1.35, -.5],
  'sect-water-pavilion': [1.4, -.8],
  'sect-spirit-beast-yard': [2.2, -.05],
  'sect-observatory': [0, -1.3],
};

export function captureSectMap(renderer, scene, gameplayCamera, regionRoot) {
  const size = renderer.getSize(new Vector2());
  const viewport = renderer.getViewport(new Vector4());
  const pixelRatio = renderer.getPixelRatio();
  const { background, fog } = scene;
  const camera = new OrthographicCamera(-mapWidth / 2, mapWidth / 2, mapHeight / 2, -mapHeight / 2, .1, 110);
  const centerX = (mapBounds.minX + mapBounds.maxX) / 2;
  const centerZ = (mapBounds.minZ + mapBounds.maxZ) / 2;
  camera.up.set(0, 0, -1);
  camera.position.set(centerX, 42, centerZ);
  camera.lookAt(centerX, 0, centerZ);

  const hidden = scene.children.filter((node) => node.visible && node !== regionRoot && !node.isLight);
  regionRoot.traverse((node) => {
    if (node.visible && node.isSprite) hidden.push(node);
  });
  for (const node of hidden) node.visible = false;
  try {
    scene.background = new Color('#24484f');
    scene.fog = null;
    renderer.setDrawingBufferSize(1120, Math.round(1120 * mapHeight / mapWidth), 1);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/jpeg', .9);
  } catch {
    return '';
  } finally {
    for (const node of hidden) node.visible = true;
    scene.background = background;
    scene.fog = fog;
    renderer.setDrawingBufferSize(size.x, size.y, pixelRatio);
    renderer.setViewport(viewport);
    renderer.render(scene, gameplayCamera);
  }
}

function mapPosition(x, z) {
  return {
    x: Math.max(0, Math.min(100, 100 * (x - mapBounds.minX) / mapWidth)),
    y: Math.max(0, Math.min(100, 100 * (z - mapBounds.minZ) / mapHeight)),
  };
}

export function sectMinimap() {
  return `
    <button type="button" class="sect-minimap" data-ref="sectMinimap" data-action="world-map"
        aria-label="打开宗门地图（G）" aria-haspopup="dialog" aria-expanded="false" hidden>
      <span class="sect-minimap-stage" style="aspect-ratio:${mapWidth}/${mapHeight}" aria-hidden="true">
        <img data-ref="sectMinimapImage" alt="" draggable="false" hidden>
        <span class="sect-minimap-player" data-ref="sectMinimapPlayer"></span>
      </span>
      <span class="sect-minimap-caption">宗门地图 <kbd>G</kbd></span>
    </button>`;
}

export function updateSectMinimapPlayer(marker, position) {
  const { x, y } = mapPosition(position.x, position.z);
  marker.style.left = `${x}%`;
  marker.style.top = `${y}%`;
}

export function renderSectMap(container, { landings, position, backdrop }, icon) {
  container.parentElement.style.setProperty('--sect-map-aspect', mapWidth / mapHeight);
  const markers = landings.map((point) => {
    const [dx, dz] = markerOffsets[point.id] ?? [0, 0];
    return { ...point, anchor: mapPosition(point.x, point.z), marker: mapPosition(point.x + dx, point.z + dz) };
  });
  const player = mapPosition(position.x, position.z);
  container.innerHTML = `
    <div class="sect-map-layout">
      <aside class="sect-map-rail" aria-label="宗门地标">
        <div class="sect-map-directory">
          ${districts.map((district) => `
            <section class="sect-map-district" aria-label="${district}">
              <h3>${district}</h3>
              ${markers.filter(({ area }) => area === district).map(({ id, name, glyph }) => `
                <button type="button" class="sect-map-row" data-sect-location="${id}" data-action="sect-travel:${id}" aria-label="传送到${name}">
                  ${icon(glyph)}<span>${name}</span>
                </button>`).join('')}
            </section>`).join('')}
        </div>
      </aside>
      <div class="sect-map-viewport" aria-label="宗门地标分布图">
        <div class="sect-map-stage" style="aspect-ratio:${mapWidth}/${mapHeight}">
          ${backdrop ? `<img src="${backdrop}" alt="" draggable="false">` : ''}
          <svg class="sect-map-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            ${markers.filter(({ id }) => markerOffsets[id]).map(({ anchor, marker }) => `
              <path d="M ${anchor.x} ${anchor.y} L ${marker.x} ${marker.y}"/>
              <circle cx="${anchor.x}" cy="${anchor.y}" r=".41"/>`).join('')}
          </svg>
          <span class="sect-map-player" style="left:${player.x}%;top:${player.y}%"><span>当前位置</span></span>
          ${markers.map(({ id, name, glyph, marker, prominent }) => `
            <button type="button" class="sect-map-marker${prominent ? ' is-major' : ''}"
                tabindex="-1" data-sect-location="${id}" data-action="sect-travel:${id}" aria-label="传送到${name}"
                style="left:${marker.x}%;top:${marker.y}%">
              ${icon(glyph)}<span>${name}</span>
            </button>`).join('')}
        </div>
      </div>
    </div>
    <p class="sect-map-hint"><span>左右滑动看地图 · </span>点击地标，传送到该处</p>`;

  const layout = container.firstElementChild;
  const buttons = layout.querySelectorAll('[data-sect-location]');
  const viewport = layout.querySelector('.sect-map-viewport');
  function highlight(element) {
    const id = element?.closest('[data-sect-location]')?.dataset.sectLocation;
    for (const button of buttons) button.classList.toggle('is-highlighted', button.dataset.sectLocation === id);
  }
  layout.addEventListener('pointerover', (event) => highlight(event.target));
  layout.addEventListener('pointerleave', () => highlight(layout.contains(document.activeElement) ? document.activeElement : null));
  layout.addEventListener('focusin', (event) => highlight(event.target));
  layout.addEventListener('focusout', (event) => highlight(event.relatedTarget));
  requestAnimationFrame(() => {
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) * player.x / 100;
  });
}
