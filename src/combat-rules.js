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

export const bellTiming = { window: .24, pulseAt: .28, rearm: 1.0, executionWindow: 2.9, executionRange: 6.25 };

export const elementalMarks = { frost: '挂霜', fire: '留烬', thunder: '引雷' };

const reactions = {
  'fire+frost': { kind: 'steam', name: '雪烬爆破', color: 0xffb782, damage: 39, radius: 5.1 },
  'frost+thunder': { kind: 'shatter', name: '寒雷碎甲', color: 0x9cd9ff, damage: 28, poise: 56, radius: 2.8 },
  'fire+thunder': { kind: 'judgment', name: '业火天劫', color: 0xffa783, damage: 17, pulses: 3, radius: 2.25 },
};

export function elementContact(mark, element, time, allowReaction = true) {
  const active = mark && mark.until > time;
  if (active && mark.element !== element && allowReaction) {
    const key = mark.element < element ? `${mark.element}+${element}` : `${element}+${mark.element}`;
    const reaction = reactions[key];
    if (reaction) return { mark: null, reaction };
  }
  return { mark: { element, until: time + 7.2 }, reaction: null };
}

export function isPreciseBell(age, hit) {
  return Boolean(hit && age >= 0 && age <= bellTiming.window);
}
