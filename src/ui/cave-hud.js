import { caveCrops } from '../systems/cave.js';

const panelKeys = new WeakMap();

function duration(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes ? `${minutes} 分 ` : ''}${seconds % 60} 秒`;
}

export function renderCavePanel(container, view) {
  const selected = view.plots.find((plot) => plot.id === view.selection);
  const key = JSON.stringify([view.selection, selected?.ready, selected?.cropId, view.rank.id, view.meditation.cycles, view.items, view.stones, view.notice]);
  if (panelKeys.get(container) === key && container.querySelector('.cave-panel')) {
    const clock = container.querySelector('[data-cave-clock]');
    if (clock) clock.textContent = duration(selected ? selected.remainingMs : view.meditation.nextMs);
    return;
  }
  panelKeys.set(container, key);
  const focus = container.contains(document.activeElement) ? document.activeElement?.dataset.action : null;
  const stats = `<div class="market-balance"><span>${view.rank.name} · ${view.rank.id} 阶</span><strong>${view.stones} 灵石</strong></div>`;
  const body = selected
    ? `<article class="auction-focus">
        <header><h3>${selected.crop?.name ?? '选择播种'}</h3></header>
        ${selected.crop
          ? `<p>${selected.ready ? `现可采收 ${selected.quantity} 株` : `距成熟还有 <strong data-cave-clock>${duration(selected.remainingMs)}</strong>`}。</p>
             <div class="market-actions"><button type="button" data-action="cave-harvest:${selected.id}" ${selected.ready ? '' : 'disabled'}>采收灵草</button></div>`
          : `<div class="market-actions">${Object.values(caveCrops).map((crop) => {
            const seeds = view.items[crop.seedId] ?? 0;
            return `<button type="button" data-action="cave-plant:${selected.id}:${crop.id}" ${seeds > 0 ? '' : 'disabled'}>${crop.name} · ${seeds} 枚种子</button>`;
          }).join('')}</div><p>种下后可离开洞府。灵草按真实时间生长。</p>`}
      </article>`
    : `<article class="auction-focus">
        <header><h3>聚灵台</h3></header>
        <p>${view.meditation.cycles ? `可领取 ${view.meditation.insight} 道行${view.meditation.items.length ? '与灵草' : ''}。` : `距下次吐纳所得还有 <strong data-cave-clock>${duration(view.meditation.nextMs)}</strong>。`}</p>
        <p>离线聚灵最多累计 ${view.meditation.capHours} 小时。</p>
        <div class="market-actions">
          <button type="button" data-action="cave-meditate" ${view.meditation.cycles ? '' : 'disabled'}>领取聚灵所得</button>
          ${view.nextRank ? `<button type="button" data-action="cave-upgrade" ${view.stones >= view.nextRank.cost && !view.meditation.cycles ? '' : 'disabled'}>疏通灵脉 · ${view.nextRank.cost} 灵石</button>` : '<span>灵脉已臻圆满</span>'}
          <button type="button" data-action="cave-stipend">领宗门俸禄</button>
        </div>
        ${view.nextRank && view.meditation.cycles ? '<p>先结清当前灵脉的所得，再升级。</p>' : ''}
      </article>`;
  container.innerHTML = `<section class="cave-panel auction-room">${stats}${body}<p class="panel-notice" role="status"></p></section>`;
  container.querySelector('.panel-notice').textContent = view.notice;
  if (focus) Array.from(container.querySelectorAll('button')).find((button) => button.dataset.action === focus && !button.disabled)?.focus({ preventScroll: true });
}
