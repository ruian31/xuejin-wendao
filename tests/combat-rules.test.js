import assert from 'node:assert/strict';
import test from 'node:test';
import { bellTiming, combatRules, elementContact, isPerfectEvade, isPreciseBell, isTraining } from '../src/combat/combat-rules.js';

test('a perfect evade must be late and inside the attack or escape it from inside', () => {
  const target = { x: -1, z: 2 };
  assert.equal(isPerfectEvade(.26, { x: -.4, z: 2 }, target, 1.4), true);
  assert.equal(isPerfectEvade(.31, { x: -.4, z: 2 }, target, 1.4), false);
  assert.equal(isPerfectEvade(.17, { x: 3, z: 3 }, target, 1.4), false);
  assert.equal(isPerfectEvade(.17, { x: 3, z: 3 }, target, 1.4, true), true);
});

test('training choices affect different resource and combat decisions', () => {
  const flow = combatRules('flow');
  const guard = combatRules('guard');
  const base = combatRules(null);
  assert.ok(flow.counterDamage > base.counterDamage && flow.dashRefund > 0);
  assert.equal(flow.bellCooldown, base.bellCooldown);
  assert.ok(guard.bellCooldown < base.bellCooldown && guard.bellGuard > 1);
  assert.equal(guard.counterDamage, base.counterDamage);
  assert.equal(isTraining('__proto__'), false);
});

test('both orders of each element pair trigger the same reaction', () => {
  for (const [a, b, kind] of [['frost', 'fire', 'steam'], ['frost', 'thunder', 'shatter'], ['fire', 'thunder', 'judgment']]) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const mark = elementContact(null, from, 12).mark;
      const result = elementContact(mark, to, 14.25);
      assert.equal(result.mark, null);
      assert.equal(result.reaction.kind, kind);
    }
  }
});

test('expired and same-element marks do not react and each cast can react only when allowed', () => {
  const mark = elementContact(null, 'frost', 2).mark;
  assert.equal(elementContact(mark, 'frost', 4).reaction, null);
  assert.equal(elementContact(mark, 'fire', 11).reaction, null);
  assert.equal(elementContact(mark, 'fire', 4, false).mark.element, 'fire');
});

test('the precise bell must meet an incoming hit before its ordinary pulse', () => {
  assert.equal(isPreciseBell(.04, true), true);
  assert.equal(isPreciseBell(bellTiming.window, true), true);
  assert.equal(isPreciseBell(bellTiming.pulseAt, true), false);
  assert.equal(isPreciseBell(.04, false), false);
  assert.equal(isPreciseBell(-.01, true), false);
});
