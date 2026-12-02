const training = {
  flow: { counterDamage: 42, dashRefund: 0.37, counterWindow: 1.5, bellCooldown: 10, bellGuard: 0 },
  guard: { counterDamage: 31, dashRefund: 0, counterWindow: 1.32, bellCooldown: 8.2, bellGuard: 1.45 },
};
const defaults = { counterDamage: 31, dashRefund: 0, counterWindow: 1.32, bellCooldown: 10, bellGuard: 0 };

export function isTraining(value) {
  return Object.hasOwn(training, value);
}

export function combatRules(value) {
  return isTraining(value) ? training[value] : defaults;
}

export function isPerfectEvade(age, origin, target, radius, hitCurrent = false) {
  if (age < 0 || age > 0.27) return false;
  const margin = radius + 0.28;
  return hitCurrent || (origin.x - target.x) ** 2 + (origin.z - target.z) ** 2 < margin ** 2;
}
