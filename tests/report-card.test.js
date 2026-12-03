import test from 'node:test';
import assert from 'node:assert/strict';
import { computeReportRank, formatShareText } from '../src/story/report-card.js';

test('report ranks reward high tower clears, no-hit runs, mortal mode, and chapter completion', () => {
  assert.equal(computeReportRank({ kind: 'tower', cleared: 0 }).seal, '丙');
  assert.equal(computeReportRank({ kind: 'tower', cleared: 2 }).seal, '乙');
  assert.equal(computeReportRank({ kind: 'tower', cleared: 3 }).seal, '甲');
  assert.equal(computeReportRank({ kind: 'tower', cleared: 5 }).seal, '绝');
  assert.equal(computeReportRank({ kind: 'daily', cleared: 5, noHit: true }).seal, '问道');
  assert.equal(computeReportRank({ kind: 'tower', cleared: 5, mode: 'mortal' }).seal, '问道');
  assert.equal(computeReportRank({ kind: 'story', chapter: 2 }).seal, '甲');
  assert.equal(computeReportRank({ kind: 'story', chapter: 3 }).seal, '绝');
  assert.equal(computeReportRank({ kind: 'story', chapter: 3, preciseBells: 2 }).seal, '问道');
});

test('share text includes realm, build, badges, ending choice, and direct url', () => {
  const text = formatShareText({
    kind: 'daily',
    headline: '每日同种雪塔 · 清至 5 层',
    realmName: '金丹',
    cleared: 5,
    elapsed: 125,
    noHit: true,
    mode: 'mortal',
    dailyDate: '2026-12-03',
    build: [{ name: '雪烬融爆', rank: 2 }, { name: '万剑归宗', rank: 1 }],
    url: 'https://ruian31.github.io/xuejin-wendao/',
  });
  assert.match(text, /问道评/);
  assert.match(text, /金丹境/);
  assert.match(text, /2分05秒/);
  assert.match(text, /雪烬融爆×2/);
  assert.match(text, /每日同种 2026-12-03/);
  assert.match(text, /化凡一命/);
  assert.match(text, /无伤/);
  assert.match(text, /https:\/\/ruian31\.github\.io\/xuejin-wendao\//);
});
