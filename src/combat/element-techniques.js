import { elementContact, elementalMarks } from './combat-rules.js';

// One reaction per cast keeps area spells from multiplying through a crowded arena.
// Marks are still tracked individually, so switching target can set up a different chain.
export function createElementTechniques({ enemies, player, hit, push, fracture, cue, effects, level }) {
  const pending = [];
  let intent = 0;
  let last = '';
  let reactions = 0;
  let techniques = 0;

  const ready = (enemy) => enemy.hp > 0 && enemy.delay <= 0;
  const positionOf = (enemy) => enemy.actor.object.position;

  function around(center, radius, apply) {
    for (const enemy of enemies) {
      if (ready(enemy) && positionOf(enemy).distanceToSquared(center) <= radius * radius) apply(enemy);
    }
  }

  function nearest(center, radius) {
    let target;
    let reach = radius * radius;
    for (const enemy of enemies) {
      if (!ready(enemy)) continue;
      const distance = positionOf(enemy).distanceToSquared(center);
      if (distance > reach) continue;
      target = enemy;
      reach = distance;
    }
    return target;
  }

  function raised(kind, message, point, radius) {
    effects(kind, point, radius);
    last = kind;
    if (['steam', 'shatter', 'judgment'].includes(kind)) reactions++;
    else techniques++;
    if (message) cue(message, point);
  }

  function react(target, reaction, center) {
    const { kind, name, color, damage } = reaction;
    let radius = reaction.radius;
    if (kind === 'steam') {
      const ranks = level('steam');
      radius += ranks * 2.0;
      raised(kind, name, center, radius);
      around(center, radius, (enemy) => {
        hit(enemy, damage * (1 + ranks * .35), color);
        if (!enemy.large && ready(enemy)) push(enemy, center, 1.45 + ranks * .34);
      });
    } else if (kind === 'shatter') {
      raised(kind, name, center, radius);
      around(center, radius, (enemy) => {
        fracture(enemy, reaction.poise * (1 + level('shatter') * .3));
        hit(enemy, damage, color);
      });
    } else {
      raised(kind, name, center, radius);
      pending.push({ kind, center, target, radius, pulses: reaction.pulses + level('cinder'), wait: .20, damage, color });
    }
  }

  return {
    contact(target, cast, time, direct) {
      const result = elementContact(target.mark, cast.element, time, !cast.reacted);
      target.mark = result.mark;
      if (!result.reaction) {
        if (!cast.markNoted) {
          cast.markNoted = true;
          cue(elementalMarks[cast.element], positionOf(target), false);
        }
        direct();
        return;
      }
      const center = positionOf(target).clone();
      cast.reacted = true;
      direct();
      react(target, result.reaction, center);
    },
    blade(strikes) {
      const ranks = level('swords');
      if (!ranks || !strikes) return;
      intent += strikes;
      const threshold = 7 - ranks;
      if (intent < threshold) return;
      intent -= threshold;
      const center = player.clone();
      raised('swords', '万剑归宗', center, 2.7);
      pending.push({ kind: 'swords', center, radius: 2.4, pulses: 2 + ranks, wait: .16, damage: 21 + 4 * ranks, color: 0xf6dea7 });
    },
    evade(origin) {
      const ranks = level('shadow');
      if (!ranks) return 0;
      const center = origin.clone();
      const radius = 2.7 + ranks * .35;
      raised('shadow', '雷影瞬步', center, radius);
      pending.push({ kind: 'shadow', center, radius, pulses: 1, wait: .22, damage: 20 + ranks * 10, color: 0xb8cfff });
      return ranks * .22;
    },
    update(dt) {
      for (let index = pending.length - 1; index >= 0; index--) {
        const move = pending[index];
        move.wait -= dt;
        if (move.wait > 0) continue;
        if (move.kind === 'shadow') {
          effects('judgment', move.center, move.radius);
          around(move.center, move.radius, (enemy) => hit(enemy, move.damage, move.color));
        } else {
          const target = move.target && ready(move.target) ? move.target : nearest(move.center, 10.8);
          if (target) {
            const center = positionOf(target).clone();
            move.center.copy(center);
            effects(move.kind, center, move.radius);
            if (move.kind === 'swords') hit(target, move.damage, move.color);
            else around(center, move.radius, (enemy) => hit(enemy, move.damage, move.color));
          }
        }
        move.pulses -= 1;
        if (!move.pulses) pending.splice(index, 1);
        else move.wait += move.kind === 'swords' ? .16 : .46;
      }
    },
    status: () => ({ last, reactions, techniques, intent }),
    clear(reset = false) {
      pending.length = 0;
      if (reset) {
        intent = 0;
        last = '';
        reactions = techniques = 0;
      }
    },
  };
}
