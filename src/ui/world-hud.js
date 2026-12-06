import './world-hud.css';
import { alchemyRecipes, itemCatalog, manualsCatalog } from '../systems/inventory.js';
import { isRegionUnlocked, worldRegions, worldRoutes } from '../regions/registry.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderWorldMapPanel(container, model) {
  const { currentRegionId, selectedRegionId, maxChapter, anomaly, questSummary, inCombat, waitingForGuide } = model;
  const selected = worldRegions.find((item) => item.id === selectedRegionId) ?? worldRegions[0];
  const unlocked = isRegionUnlocked(selected, { maxChapter });
  const isHere = selected.id === currentRegionId;
  const isAnomalyHere = anomaly?.regionId === selected.id;
  const needsGuide = waitingForGuide && selected.id === 'cold-mountain';

  const lines = worldRoutes.map(([aId, bId]) => {
    const a = worldRegions.find((r) => r.id === aId);
    const b = worldRegions.find((r) => r.id === bId);
    if (!a || !b) return '';
    return `<line class="world-map-route" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />`;
  }).join('');

  const nodes = worldRegions.map((region) => {
    const open = isRegionUnlocked(region, { maxChapter });
    const here = region.id === currentRegionId;
    const picked = region.id === selected.id;
    const hasAnomaly = anomaly?.regionId === region.id;
    const q = questSummary?.[region.id];
    const tags = [];
    if (here) tags.push('<span class="world-node-tag is-here">当前</span>');
    if (hasAnomaly) tags.push('<span class="world-node-tag">异象</span>');
    if (q?.readyCount) tags.push('<span class="world-node-tag is-quest">可交</span>');
    else if (q?.activeCount) tags.push('<span class="world-node-tag is-quest">悬赏</span>');
    return `
      <button type="button" class="world-map-node ${here ? 'is-current' : ''} ${open ? '' : 'is-locked'}"
        data-action="world-select:${region.id}" aria-pressed="${picked}"
        style="left:${(region.x / 1000) * 100}%;top:${(region.y / 620) * 100}%">
        <span>${escapeHtml(region.name)}</span>
        <small>${escapeHtml(region.realmHint)}</small>
        ${tags.length ? `<span class="world-node-tags">${tags.join('')}</span>` : ''}
      </button>`;
  }).join('');

  const buttonLabel = !unlocked
    ? `需主线推进至第 ${selected.chapter} 章解锁`
    : needsGuide ? '先与问剑广场的接引弟子交谈'
    : inCombat
      ? '平息当前战斗后可御剑传送'
      : isHere
        ? '当前正位于此地'
        : selected.kind === 'trial'
          ? `御剑前往 · ${selected.name}`
          : `御剑传送至 ${selected.name}`;

  container.innerHTML = `
    <div class="world-map-grid">
      <div class="world-map-stage" aria-label="九州山海大舆图">
        <svg class="world-map-svg" viewBox="0 0 1000 620" aria-hidden="true">
          <defs>
            <radialGradient id="wm-moon" cx="28%" cy="68%" r="65%">
              <stop offset="0%" stop-color="#6ee4c4" stop-opacity=".28"/>
              <stop offset="55%" stop-color="#2c7a7c" stop-opacity=".14"/>
              <stop offset="100%" stop-color="#0d1e29" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="wm-danxia" cx="26%" cy="90%" r="36%">
              <stop offset="0%" stop-color="#d96c4c" stop-opacity=".26"/>
              <stop offset="100%" stop-color="#1a1824" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="1000" height="620" fill="url(#wm-moon)" />
          <rect width="1000" height="620" fill="url(#wm-danxia)" />
          <path d="M0 450 Q210 375 430 425 T1000 365 L1000 620 L0 620 Z" fill="#133336" opacity=".76"/>
          <path d="M0 245 Q275 180 560 225 T1000 145 L1000 350 L0 365 Z" fill="#18424a" opacity=".52"/>
          <path d="M620 0 Q720 140 820 260 T1000 450 L1000 0 Z" fill="#123a4c" opacity=".56"/>
          <path d="M290 0 Q430 95 575 145 L620 0 Z" fill="#3a526e" opacity=".32"/>
          ${lines}
        </svg>
        ${nodes}
      </div>
      <aside class="world-detail-card">
        <div>
          <h3>${escapeHtml(selected.name)}</h3>
          <div class="world-detail-sub">${escapeHtml(selected.subtitle)} · 推荐 ${escapeHtml(selected.realmHint)}</div>
        </div>
        <p>${escapeHtml(selected.summary)}</p>
        <ul class="world-detail-features">
          ${(selected.features ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
        ${isAnomalyHere ? `<div class="world-anomaly-box"><strong>天地异象 · ${escapeHtml(anomaly.title)}</strong>${escapeHtml(anomaly.detail)}</div>` : ''}
        ${anomaly && !isAnomalyHere ? `<div class="world-anomaly-box"><strong>当前异象在「${escapeHtml(worldRegions.find((r) => r.id === anomaly.regionId)?.name || '')}」</strong>${escapeHtml(anomaly.title)}</div>` : ''}
        <button type="button" class="world-teleport-btn" data-action="world-teleport:${selected.id}"
          ${(!unlocked || inCombat || isHere || needsGuide) ? 'disabled' : ''}>${escapeHtml(buttonLabel)}</button>
      </aside>
    </div>`;
}

export function renderQuestsPanel(container, model) {
  const { quests, economy, notice } = model;
  const rows = quests.map((q) => {
    const rewardParts = [];
    if (q.reward.stones) rewardParts.push(`${q.reward.stones} 灵石`);
    if (q.reward.contribution) rewardParts.push(`${q.reward.contribution} 贡献`);
    if (q.reward.insight) rewardParts.push(`${q.reward.insight} 道行`);
    if (q.reward.item) rewardParts.push(`${itemCatalog[q.reward.item.id]?.name || q.reward.item.id} ×${q.reward.item.count}`);
    const badge = q.status === 'ready' ? '可交任务'
      : q.status === 'active' ? `进行中 ${q.progress}/${q.target}`
        : q.status === 'done' ? '已完成' : q.category;
    const actionBtn = q.status === 'ready'
      ? `<button type="button" data-action="quest-claim:${q.id}">领取赏格</button>`
      : q.status === 'available'
        ? `<button type="button" data-action="quest-accept:${q.id}">接取悬赏</button>`
        : q.status === 'active'
          ? `<button type="button" data-action="world-teleport:${q.regionId}">前往目标地</button>`
          : '<button type="button" disabled>已结案</button>';
    return `
      <article class="panel-card ${q.status === 'ready' ? 'is-ready' : ''}">
        <div class="panel-card-head"><h4>${escapeHtml(q.title)}</h4><span class="panel-card-badge">${escapeHtml(badge)}</span></div>
        <p>${escapeHtml(q.summary)}</p>
        <div class="panel-card-foot">
          <span class="panel-reward">赏格：${escapeHtml(rewardParts.join(' · '))}</span>
          ${actionBtn}
        </div>
      </article>`;
  }).join('');

  container.innerHTML = `
    <div class="panel-header-bar">
      <div class="panel-stats">
        <span>身份：<strong>${escapeHtml(economy.rank.name)}</strong></span>
        <span>灵石：<strong>${economy.stones}</strong></span>
        <span>宗门贡献：<strong>${economy.contribution}</strong></span>
      </div>
      ${economy.nextRank
        ? `<button type="button" class="world-nav-pill" data-action="sect-promote" ${economy.canPromote ? '' : 'disabled'}>
            ${economy.canPromote ? `晋升「${escapeHtml(economy.nextRank.name)}」` : `晋升需 ${economy.nextRank.contribution} 贡献`}
          </button>`
        : '<span class="panel-card-badge">已位列剑宗首席</span>'}
    </div>
    <div class="panel-grid">${rows}</div>
    <p class="panel-notice">${escapeHtml(notice || '')}</p>`;
}

export function renderPavilionPanel(container, model) {
  const { economy, tab = 'shop', inMarket = false, notice = '' } = model;
  const floor = economy.rank.pavilionFloor;
  const discount = inMarket ? 0.9 : 1;
  const sellBonus = inMarket ? 1.25 : 1;

  let body = '';
  if (tab === 'shop') {
    const goods = Object.values(itemCatalog)
      .filter((item) => item.price > 0)
      .map((item) => {
        const locked = item.floor > floor;
        const cost = Math.max(1, Math.round(item.price * discount));
        const owned = economy.items[item.id] ?? 0;
        return `
          <article class="panel-card">
            <div class="panel-card-head"><h4>${escapeHtml(item.name)}</h4><span class="panel-card-badge">${item.category} · 持有 ${owned}</span></div>
            <p>${escapeHtml(item.summary)}</p>
            <div class="panel-card-foot">
              <span class="panel-reward">${locked ? `藏宝阁 ${item.floor} 层解锁` : `${cost} 灵石${inMarket ? '（坊市9折）' : ''}`}</span>
              <button type="button" data-action="shop-buy:${item.id}" ${locked || economy.stones < cost ? 'disabled' : ''}>${locked ? '品阶不足' : '购入'}</button>
            </div>
          </article>`;
      }).join('');
    const manuals = Object.values(manualsCatalog).filter((manual) => manual.floor < 99).map((manual) => {
      const owned = economy.manuals.includes(manual.id);
      const locked = manual.floor > floor;
      const affordable = economy.stones >= manual.stones && economy.contribution >= manual.contribution;
      return `
        <article class="panel-card ${owned ? 'is-ready' : ''}">
          <div class="panel-card-head"><h4>${escapeHtml(manual.name)}</h4><span class="panel-card-badge">${owned ? '已研习' : `藏宝阁 ${manual.floor} 层`}</span></div>
          <p>${escapeHtml(manual.summary)}</p>
          <div class="panel-card-foot">
            <span class="panel-reward">${manual.stones} 灵石 · ${manual.contribution} 贡献</span>
            <button type="button" data-action="shop-manual:${manual.id}" ${owned || locked || !affordable ? 'disabled' : ''}>${owned ? '已习得' : locked ? '需晋升品阶' : '兑换玉简'}</button>
          </div>
        </article>`;
    }).join('');
    body = `<div class="panel-grid">${goods}${manuals}</div>`;
  } else if (tab === 'forge') {
    const nextSword = economy.nextSword;
    const swordCard = `
      <article class="panel-card is-ready">
        <div class="panel-card-head"><h4>本命飞剑 · ${escapeHtml(economy.sword.name)}</h4><span class="panel-card-badge">伤害 +${Math.round(economy.sword.damageBonus * 100)}%</span></div>
        <p>${escapeHtml(nextSword ? `下一阶「${nextSword.name}」：${nextSword.summary}` : economy.sword.summary)}</p>
        <div class="panel-card-foot">
          <span class="panel-reward">${nextSword ? `需 ${nextSword.stones} 灵石 · 寒铁精髓 ×${nextSword.iron}（当前 ${economy.items.cold_iron ?? 0}）` : '已臻古宝圆满'}</span>
          <button type="button" data-action="forge-sword" ${nextSword ? '' : 'disabled'}>${nextSword ? '重铸飞剑' : '已圆满'}</button>
        </div>
      </article>`;
    const recipes = alchemyRecipes.map((recipe) => {
      const matText = Object.entries(recipe.materials)
        .map(([id, qty]) => `${itemCatalog[id]?.name || id} ×${qty}（${economy.items[id] ?? 0}）`).join(' · ');
      return `
        <article class="panel-card">
          <div class="panel-card-head"><h4>${escapeHtml(recipe.name)}</h4><span class="panel-card-badge">炼丹炉</span></div>
          <p>${escapeHtml(recipe.summary)}</p>
          <div class="panel-card-foot">
            <span class="panel-reward">${recipe.stones} 灵石 · ${escapeHtml(matText)}</span>
            <button type="button" data-action="craft-recipe:${recipe.id}">开炉炼丹</button>
          </div>
        </article>`;
    }).join('');
    body = `<div class="panel-grid">${swordCard}${recipes}</div>`;
  } else {
    const ownedEntries = Object.entries(economy.items).filter(([, qty]) => qty > 0);
    const cards = ownedEntries.length ? ownedEntries.map(([id, qty]) => {
      const item = itemCatalog[id];
      if (!item) return '';
      const usable = item.category === '符箓' || item.category === '丹药';
      const sellVal = Math.round(item.sellPrice * sellBonus);
      return `
        <article class="panel-card">
          <div class="panel-card-head"><h4>${escapeHtml(item.name)} ×${qty}</h4><span class="panel-card-badge">${escapeHtml(item.category)}</span></div>
          <p>${escapeHtml(item.summary)}</p>
          <div class="panel-card-foot">
              <span class="panel-reward">${sellVal ? `收购价 ${sellVal} 灵石${inMarket ? '（坊市加价）' : ''}` : '仙楼珍品'}</span>
            <span style="display:flex;gap:5px">
              ${usable ? `<button type="button" data-action="use-item:${id}">使用</button>` : ''}
              ${id === 'mutant_egg' ? '<button type="button" data-action="companions">打开伴灵谱</button>' : ''}
              ${sellVal ? `<button type="button" data-action="sell-item:${id}">出售 ×1</button>` : ''}
            </span>
          </div>
        </article>`;
    }).join('') : '<p style="color:#b7c5d4">储物袋暂空，可去寒霜妖林采药猎妖或在藏宝阁采买。</p>';
    body = `<div class="panel-grid">${cards}</div>`;
  }

  container.innerHTML = `
    <div class="panel-header-bar">
      <div class="panel-stats">
        <span>${escapeHtml(economy.rank.name)}（阁 ${floor} 层）</span>
        <span>灵石：<strong>${economy.stones}</strong></span>
        <span>贡献：<strong>${economy.contribution}</strong></span>
      </div>
      <div class="panel-tabs" role="tablist">
        <button type="button" data-action="pavilion-tab:shop" aria-pressed="${tab === 'shop'}">${inMarket ? '坊市奇珍' : '藏宝阁'}</button>
        <button type="button" data-action="pavilion-tab:forge" aria-pressed="${tab === 'forge'}">炼丹铸剑</button>
        <button type="button" data-action="pavilion-tab:satchel" aria-pressed="${tab === 'satchel'}">储物袋 / 售材</button>
      </div>
    </div>
    ${body}
    <p class="panel-notice">${escapeHtml(notice)}</p>`;
}
