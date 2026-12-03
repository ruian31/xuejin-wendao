import './market-hud.css';
import { companionSpecies } from '../systems/companions.js';

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);

const renderedAuction = new WeakMap();

export function renderAuction(container, view) {
  const { phase, lot, lots, participants, leader, remaining, total, index, line, history, balance, result, canBid, canPass, nextPrice, notice } = view;
  const key = JSON.stringify([phase, index, lot?.id, leader, history.length, balance, result, canBid, canPass, nextPrice, notice, lots]);
  if (renderedAuction.get(container) === key && container.querySelector('.auction-room')) {
    const clock = container.querySelector('.auction-time');
    if (clock) clock.textContent = `${Math.ceil(remaining)} 秒`;
    return;
  }
  renderedAuction.set(container, key);
  const focus = container.contains(document.activeElement) ? document.activeElement?.dataset.action : null;
  const hall = participants.map((rival) => `<li class="${rival.id === leader?.id ? 'is-leading' : ''}"><strong>${escape(rival.name)}</strong><span>${escape(rival.title)}</span></li>`).join('');
  const schedule = lots.map((entry, i) => `<li ${lot?.id === entry.id ? 'aria-current="true"' : ''}><span>${i + 1} · ${escape(entry.name)}</span><small>${entry.opening} 灵石起</small></li>`).join('');
  const active = phase === 'bidding';
  const finished = phase === 'result';
  const resultText = result?.ambush ? '墨无归压低声音，约你在城外再叙。' : result?.line;
  const controls = active
    ? `<button type="button" data-action="auction-bid" ${canBid ? '' : 'disabled'}>${leader?.id === 'player' ? '你的出价领先' : `举牌 · ${nextPrice}`}</button>
       <button type="button" data-action="auction-pass" ${canPass ? '' : 'disabled'}>本件让拍</button>`
    : finished
      ? `<button type="button" data-action="auction-next">${index < total ? '下一件拍品' : '结束这场拍卖'}</button>`
      : phase === 'ready' && lots.length
        ? '<button type="button" data-action="auction-start">请掌柜开拍</button>' : '';

  container.innerHTML = `<section class="auction-room">
    <div class="market-balance"><span>${view.marketNight ? '云津仙楼 · 子夜血月特场' : '云津仙楼'}</span><strong>${balance} 灵石</strong></div>
    <ol class="auction-lots" aria-label="本场拍品">${schedule}</ol>
    <div class="auction-focus">
      <header>
        <div><small>${active || finished ? `第 ${index} / ${total} 件` : '仙楼名帖'}</small><h3>${escape(lot?.name ?? (phase === 'closed' ? '本场落槌' : '珍品待开'))}</h3></div>
        ${active ? `<strong class="auction-time">${Math.ceil(remaining)} 秒</strong>` : ''}
      </header>
      <p>${escape(lot?.summary ?? (lots.length ? '每次加价都会延长落槌倒计时。只有赢标才扣灵石。' : '这一批珍宝已经拍完，下一批随坊市时辰刷新。'))}</p>
      ${active ? `<p class="auction-bidline"><strong>${view.highBid ? `${view.highBid} 灵石` : `${lot.opening} 灵石起拍`}</strong> <span>${escape(leader?.name ?? '暂无人出价')}</span></p>`
        : result?.winner ? `<p class="auction-bidline"><strong>${result.price} 灵石成交</strong> <span>${escape(result.winner)}</span></p>` : ''}
      <p class="auction-line" role="status">${escape(resultText || line)}</p>
      <div class="market-actions">${controls}</div>
    </div>
    <ul class="auction-rivals" aria-label="竞价修士">${hall}</ul>
    ${history.length ? `<ol class="auction-history" aria-label="最近出价">${[...history].reverse().slice(0, 3).map((bid) => `<li>${escape(bid.bidder?.name ?? bid.bidder)} <strong>${bid.amount}</strong> 灵石</li>`).join('')}</ol>` : ''}
    <p class="panel-notice">${escape(notice)}</p>
  </section>`;
  if (focus) Array.from(container.querySelectorAll('button')).find((button) => button.dataset.action === focus && !button.disabled)?.focus({ preventScroll: true });
}

export function renderCompanions(container, { owned, active, eggs, cores, restricted, notice }) {
  const cards = Object.values(companionSpecies).map(({ id, name, element, summary }) => {
    const pet = owned.find((item) => item.id === id);
    const following = id === active;
    const glyph = { frost: '霜', fire: '火', thunder: '雷' }[element];
    const meter = pet?.next ? `<p>契缘 ${pet.xp} / ${pet.next}</p>` : pet ? '<p>契缘圆满</p>' : '';
    const train = pet && pet.next ? `<button type="button" data-action="pet-feed:${id}" ${cores > 0 && !restricted ? '' : 'disabled'}>喂内丹 · 契缘 +12</button>` : '';
    const pick = pet ? `<button type="button" data-action="pet-equip:${following ? 'none' : id}" ${restricted ? 'disabled' : ''}>${following ? '收回灵囊' : '召来同行'}</button>`
      : `<button type="button" data-action="pet-hatch:${id}" ${eggs > 0 && !restricted ? '' : 'disabled'}>${eggs > 0 ? '以' + glyph + '气破壳' : '尚未结契'}</button>`;
    return `<article class="companion-card ${following ? 'is-following' : ''}" data-element="${element}">
      <div class="companion-seal" aria-hidden="true">${glyph}</div><div><h3>${escape(name)}</h3>
        <small>${following ? '随行 · ' : ''}${pet ? `契缘 ${pet.rank} 阶` : `${glyph}印`}</small></div>
      <p>${escape(summary)}</p>${meter}<div class="market-actions">${pick}${train}</div></article>`;
  }).join('');

  container.innerHTML = `<section class="companion-book">
    <div class="market-balance"><strong>灵宠蛋 ${eggs}</strong><span>妖兽内丹 ${cores}</span></div>
    <p>${restricted ? '离开战斗或秘境后可更换、孵化和喂养。' : '在云津仙楼拍下灵宠蛋，或去寒霜妖林查看狐狸足迹。同行可叠元素印记、提示灵物并拾取散落灵石。'}</p>
    <div class="companion-grid">${cards}</div><p class="panel-notice" role="status">${escape(notice)}</p>
  </section>`;
}
