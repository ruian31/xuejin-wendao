import assert from 'node:assert/strict';
import test from 'node:test';
import { combatRules, isPerfectEvade, isTraining } from '../src/combat-rules.js';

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
