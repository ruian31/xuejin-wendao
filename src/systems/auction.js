export const auctionLots = {
  egg: { id: 'egg', name: '变异灵宠蛋', summary: '蛋壳里三道灵纹交错。到伴灵谱以霜、火或雷择一种灵契。', opening: 42, step: 7, coveted: true },
  pill: { id: 'pill', name: '极品筑基护劫丹', summary: '丹香浑厚。渡劫前服用可召出一道护劫灵盾。', opening: 44, step: 7, coveted: false },
  manual: { id: 'manual', name: '天阶剑诀残卷', summary: '少了最后一页的剑谱，残缺之处仍可听见剑鸣。', opening: 82, step: 11, coveted: true },
  blade: { id: 'blade', name: '古宝剑胚', summary: '匣内寒铁已成剑形。炉中淬炼时可作重铸灵材。', opening: 96, step: 13, coveted: true },
};

const player = { id: 'player', name: '你', title: '持牌修士' };
const rivals = [
  { id: 'scion', name: '魏照流', title: '世家公子', appetite: { egg: 3, pill: 3, manual: 6, blade: 6 }, line: '云津的灯亮着，这点灵石还难不住我。' },
  { id: 'wanderer', name: '沈孤舟', title: '冷面散修', appetite: { egg: 2, pill: 4, manual: 4, blade: 6 }, line: '我只出这个价。' },
  { id: 'masked', name: '墨无归', title: '黑袍魔修', appetite: { egg: 4, pill: 1, manual: 5, blade: 7 }, line: '想拿走这东西？城外也有人等。' },
  { id: 'scholar', name: '闻素', title: '药商', appetite: { egg: 2, pill: 4, manual: 2, blade: 1 }, line: '地道的灵物，可不是这方价。' },
];
const participants = rivals.map(({ id, name, title }) => ({ id, name, title }));
const bidWindow = 7.2;

function seededRandom(seed) {
  let value = 2166136261;
  for (const char of String(seed)) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let noise = Math.imul(value ^ (value >>> 15), value | 1);
    noise ^= noise + Math.imul(noise ^ (noise >>> 7), noise | 61);
    return ((noise ^ (noise >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(source, random) {
  const values = [...source];
  for (let index = values.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [values[index], values[swap]] = [values[swap], values[index]];
  }
  return values;
}

export function createAuction({ seed, listLots = Object.keys(auctionLots), balance, settle, marketNight = false }) {
  const available = [...new Set(listLots.filter((id) => Object.hasOwn(auctionLots, id)))];
  let serial = 0;

  function catalog() {
    const random = seededRandom(`${seed}:${serial}:selection`);
    const preferred = marketNight
      ? ['blade', 'manual', 'egg', 'pill'].find((id) => available.includes(id))
      : available.includes('egg') && (available.length < 4 || random() < .85) ? 'egg'
        : available.includes('pill') ? 'pill' : null;
    const others = shuffle(available.filter((id) => id !== preferred), random);
    return (preferred ? [preferred, ...others] : others).slice(0, 3).map((id) => auctionLots[id]);
  }

  let lots = catalog();
  let phase = 'ready';
  let index = -1;
  let lot = null;
  let leader = null;
  let highBid = 0;
  let history = [];
  let result = null;
  let line = '仙楼掌柜正在验看这一场的拍品。';
  let elapsed = 0;
  let closeAt = 0;
  let replyAt = Infinity;
  let withdrawn = false;
  let rivalsTouched = new Set();
  let ceiling = {};
  let risk = false;
  let random;

  const nextPrice = () => highBid ? highBid + lot.step : lot?.opening ?? 0;
  const funds = () => {
    const amount = balance();
    return Number.isSafeInteger(amount) && amount >= 0 ? amount : 0;
  };
  const playerLeading = () => leader?.id === player.id;

  function startLot() {
    index++;
    lot = lots[index];
    leader = null;
    highBid = 0;
    withdrawn = false;
    result = null;
    history = [];
    elapsed = 0;
    closeAt = bidWindow;
    const lotSeed = `${seed}:${serial}:${index}:${lot.id}`;
    random = seededRandom(`${lotSeed}:bids`);
    risk = seededRandom(`${lotSeed}:risk`)() < .80;
    replyAt = 1.58 + random() * .8;
    phase = 'bidding';
    rivalsTouched = new Set();
    ceiling = Object.fromEntries(rivals.map((rival) => {
      const appetite = rival.appetite[lot.id];
      const wiggle = Math.floor(random() * 3) - 1;
      return [rival.id, lot.opening + lot.step * Math.max(0, appetite + wiggle)];
    }));
    line = `掌柜揭匣：「${lot.name}」。${lot.opening} 灵石起拍。`;
  }

  function raise(bidder, note) {
    highBid = nextPrice();
    leader = bidder;
    if (bidder.id !== player.id) rivalsTouched.add(bidder.id);
    line = note;
    history.push({ bidder: { ...bidder }, amount: highBid, line });
    closeAt = elapsed + (withdrawn ? 2.2 : bidWindow);
    replyAt = elapsed + 1.18 + random() * 1.08;
  }

  function bidRival() {
    const candidates = rivals.filter((rival) => rival.id !== leader?.id && ceiling[rival.id] >= nextPrice());
    if (!candidates.length) { replyAt = Infinity; return; }
    const masked = lot.coveted && !rivalsTouched.has('masked') && candidates.find((rival) => rival.id === 'masked');
    const chosen = masked || candidates[Math.floor(random() * candidates.length)];
    const bidder = participants.find(({ id }) => id === chosen.id);
    raise(bidder, `${bidder.name}：「${chosen.line}」`);
  }

  function finishLot() {
    phase = 'result';
    const eligible = playerLeading() && funds() >= highBid;
    const contested = lot.coveted && rivalsTouched.has('masked');
    const ambush = Boolean(eligible && contested && risk);
    const won = eligible && settle({ id: lot.id, price: highBid, ambush }) === true;
    if (!won && playerLeading()) {
      const fallback = history.findLast((bid) => bid.bidder.id !== player.id);
      leader = fallback?.bidder ?? null;
      highBid = fallback?.amount ?? 0;
    }
    line = won ? (ambush ? '一锤定音。你接过封匣，墨无归已离席。' : '一锤定音。掌柜将拍品封匣交给你。')
      : leader ? `${leader.name}以 ${highBid} 灵石拍得此物。` : '无人举牌，此物暂时流拍。';
    result = { id: lot.id, winner: leader?.name ?? null, price: highBid, won, ambush: won && ambush, line };
  }

  return {
    view() {
      const bidding = phase === 'bidding';
      const availableFunds = funds();
      const price = nextPrice();
      return {
        phase, lot, lots: [...lots], index: index + 1, total: lots.length, participants,
        highBid, leader, nextPrice: price, remaining: bidding ? Math.max(0, closeAt - elapsed) : 0,
        balance: availableFunds, marketNight, canBid: bidding && !withdrawn && !playerLeading() && availableFunds >= price,
        canPass: bidding && !withdrawn && !playerLeading(), withdrawn, line, history: [...history], result,
      };
    },
    open() {
      if (phase === 'closed') {
        serial++;
        lots = catalog();
      } else if (phase !== 'ready') return false;
      if (!lots.length) return false;
      index = -1;
      startLot();
      return true;
    },
    bid() {
      if (phase !== 'bidding' || withdrawn || playerLeading() || funds() < nextPrice()) return false;
      raise(player, '你举起了牌。掌柜重新倒转沙漏。');
      return true;
    },
    pass() {
      if (phase !== 'bidding' || withdrawn || playerLeading()) return false;
      withdrawn = true;
      closeAt = Math.min(closeAt, elapsed + 2.2);
      replyAt = Math.min(replyAt, elapsed + .26);
      line = '你放下此物的牌，等候掌柜落锤。';
      return true;
    },
    next() {
      if (phase !== 'result') return false;
      if (index + 1 < lots.length) startLot();
      else {
        phase = 'closed';
        line = '本场举牌已毕，仙楼掌柜收起沙漏。';
      }
      return true;
    },
    tick(dt) {
      if (phase !== 'bidding' || !Number.isFinite(dt) || dt <= 0) return;
      const until = elapsed + dt;
      while (Math.min(closeAt, replyAt) <= until && phase === 'bidding') {
        if (closeAt <= replyAt) {
          elapsed = closeAt;
          finishLot();
        } else {
          elapsed = replyAt;
          bidRival();
        }
      }
      if (phase === 'bidding') elapsed = until;
    },
  };
}
