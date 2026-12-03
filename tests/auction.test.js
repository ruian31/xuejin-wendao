import assert from 'node:assert/strict';
import test from 'node:test';
import { auctionLots, createAuction } from '../src/systems/auction.js';

function house({ seed = '云津今日', listLots, coins = 90, fail = false } = {}) {
  const settled = [];
  let wallet = coins;
  const auction = createAuction({
    seed, listLots,
    balance: () => wallet,
    settle(sale) {
      assert.ok(sale.price <= wallet);
      if (fail) return false;
      wallet -= sale.price;
      settled.push(sale);
      return true;
    },
  });
  return { auction, settled, spend: () => { wallet = 0; } };
}

function compete(auction) {
  let rounds = 0;
  while (auction.view().phase === 'bidding' && ++rounds < 120) {
    if (auction.view().canBid) assert.equal(auction.bid(), true);
    auction.tick(.75);
  }
  assert.equal(auction.view().phase, 'result');
  return auction.view().result;
}

test('the same seed repeats a three-lot schedule and competitors without duplicate listings', () => {
  const first = house().auction;
  const second = house().auction;
  assert.equal(first.view().phase, 'ready');
  assert.equal(first.view().total, 3);
  const ids = first.view().lots.map(({ id }) => id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(ids, second.view().lots.map(({ id }) => id));
  assert.equal(Object.keys(auctionLots).length, 4);
  for (const auction of [first, second]) assert.equal(auction.open(), true);
  for (const auction of [first, second]) auction.tick(6);
  assert.deepEqual(first.view().history, second.view().history);
  assert.ok(first.view().participants.some(({ title }) => title === '黑袍魔修'));
  assert.ok(first.view().history.length);
});

test('a bid restarts the live clock, leaves funds untouched until settlement and cannot be withdrawn', () => {
  const { auction, settled } = house({ listLots: ['egg'] });
  assert.equal(auction.open(), true);
  assert.equal(auction.open(), false);
  auction.tick(1);
  assert.ok(auction.view().remaining < 7);
  assert.equal(auction.bid(), true);
  assert.equal(auction.view().balance, 90);
  assert.ok(Math.abs(auction.view().remaining - 7.2) < 1e-6);
  assert.equal(auction.view().leader.id, 'player');
  assert.equal(auction.pass(), false);
  assert.equal(auction.bid(), false);
  assert.equal(settled.length, 0);
  const result = compete(auction);
  assert.equal(result.won, true);
  assert.equal(result.price + auction.view().balance, 90);
  assert.equal(settled.length, 1);
  auction.tick(1000);
  assert.equal(settled.length, 1);
});

test('every starter lot is affordable for a persistent new player', () => {
  const firstLots = new Set();
  for (let seed = 0; seed < 32; seed++) {
    const { auction, settled } = house({ seed });
    auction.open();
    firstLots.add(auction.view().lot.id);
    const result = compete(auction);
    assert.equal(result.won, true, `seed ${seed}`);
    assert.ok(result.price <= 90);
    assert.equal(settled.length, 1);
  }
  assert.deepEqual([...firstLots].sort(), ['egg', 'pill']);
});

test('only player wins with a dedicated rival contest can roll an ambush', () => {
  const results = new Set();
  for (let seed = 0; seed < 32; seed++) {
    const coveted = house({ seed, listLots: ['egg'] });
    coveted.auction.open();
    const result = compete(coveted.auction);
    assert.ok(coveted.auction.view().history.some(({ bidder }) => bidder.id === 'masked'));
    assert.equal(coveted.settled[0].ambush, result.ambush);
    results.add(result.ambush);
  }
  assert.deepEqual(results, new Set([false, true]));
  const { auction } = house({ listLots: ['pill'] });
  auction.open();
  assert.equal(compete(auction).ambush, false);
});

test('insufficient funds and passing let rivals buy across all three lots', () => {
  const { auction, settled } = house({ coins: 4 });
  auction.open();
  for (let index = 1; index <= 3; index++) {
    assert.equal(auction.view().index, index);
    assert.equal(auction.view().canBid, false);
    assert.equal(auction.bid(), false);
    assert.equal(auction.pass(), true);
    assert.equal(auction.pass(), false);
    auction.tick(30);
    const { result } = auction.view();
    assert.equal(result.won, false);
    assert.equal(result.ambush, false);
    assert.ok(result.winner);
    assert.equal(auction.next(), true);
  }
  assert.equal(auction.view().phase, 'closed');
  assert.equal(settled.length, 0);
  assert.equal(auction.open(), true);
  assert.equal(auction.view().index, 1);
});

test('settlement checks affordability again and preserves the last rival offer on refusal', () => {
  const { auction, settled, spend } = house({ listLots: ['egg'] });
  auction.open();
  while (auction.view().phase === 'bidding') {
    if (auction.view().canBid) auction.bid();
    if (auction.view().leader?.id === 'player' && auction.view().highBid >= 77) spend();
    auction.tick(.75);
  }
  assert.equal(auction.view().result.won, false);
  assert.ok(auction.view().result.winner);
  assert.equal(settled.length, 0);

  const declined = house({ listLots: ['egg'], fail: true });
  declined.auction.open();
  assert.equal(compete(declined.auction).won, false);
  assert.equal(declined.auction.view().balance, 90);
});
