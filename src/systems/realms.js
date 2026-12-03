const realmNames = ['炼气', '筑基', '金丹', '元婴', '化神'];
const requirements = [0, 20, 55, 100, 158];
const storageKey = 'xuejin-realms';
const maximumInsight = 999999;
const trialDuration = 20;

function validKey(key) {
  return typeof key === 'string' && key.trim().length > 0 && key.length <= 96;
}

function recoverProfile(getStorage) {
  const initial = { rank: 0, insight: 0, claimed: new Set() };
  try {
    const data = JSON.parse(getStorage().getItem(storageKey));
    if (data?.version !== 1) return initial;
    const insight = Number.isSafeInteger(data.insight) ? Math.min(maximumInsight, Math.max(0, data.insight)) : 0;
    const rank = Number.isSafeInteger(data.rank) && requirements[data.rank] <= insight ? data.rank : 0;
    const claimed = new Set(Array.isArray(data.claimed) ? data.claimed.filter(validKey) : []);
    return { rank, insight, claimed };
  } catch {
    return initial;
  }
}

export function createRealmJourney(getStorage = () => globalThis.localStorage) {
  const profile = recoverProfile(getStorage);
  let pending = null;

  function persist() {
    try {
      const { rank, insight, claimed } = profile;
      getStorage().setItem(storageKey, JSON.stringify({ version: 1, rank, insight, claimed: [...claimed] }));
    } catch {
      // Keep the journey playable when storage is disabled.
    }
  }

  function nextRank() {
    const next = profile.rank + 1;
    return pending === null && profile.insight >= requirements[next] ? next : null;
  }

  return {
    view() {
      const { rank, insight } = profile;
      return {
        rank, name: realmNames[rank], insight, requirement: requirements[rank + 1] ?? 0,
        nextName: realmNames[rank + 1] ?? null, available: nextRank() !== null,
      };
    },
    merit(amount, uniqueKey) {
      if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
      if (uniqueKey !== undefined && (!validKey(uniqueKey) || profile.claimed.has(uniqueKey))) return 0;
      const granted = Math.min(amount, maximumInsight - profile.insight);
      if (granted === 0) return 0;
      profile.insight += granted;
      if (uniqueKey !== undefined) profile.claimed.add(uniqueKey);
      persist();
      return granted;
    },
    begin() {
      if (pending !== null) return null;
      pending = nextRank();
      return pending;
    },
    finish(success) {
      if (pending === null) return false;
      const next = pending;
      pending = null;
      if (success !== true) return false;
      profile.rank = next;
      persist();
      return true;
    },
  };
}

const chase = { kind: 'chase', x: 0, z: 0, lag: 0 };
const northFork = { kind: 'echo', x: 0, z: -3.15, lag: .36 };
const southFork = { kind: 'echo', x: 0, z: 3.15, lag: .36 };
const westFork = { kind: 'echo', x: -3.25, z: 0, lag: .40 };
const eastFork = { kind: 'echo', x: 3.25, z: 0, lag: .40 };
const westRidge = { kind: 'fixed', x: -4.7, z: -4.4, lag: 0 };
const eastRidge = { kind: 'fixed', x: 4.7, z: -4.4, lag: 0 };
const centerRidge = { kind: 'fixed', x: 0, z: -4.2, lag: 0 };

const patterns = [
  {
    name: '引雷筑基', lead: 1.23, radius: 1.8, damage: 22,
    waves: [[1.2], [3.65], [6.1], [8.55], [11], [13.45], [15.9], [18.35]],
  },
  {
    name: '两仪丹劫', lead: 1.14, radius: 1.94, damage: 23,
    waves: [[1.1], [3.45, westRidge], [5.75, eastRidge], [8.05, northFork], [10.32, westRidge], [12.55, southFork], [14.86, eastRidge], [17.66, centerRidge]],
  },
  {
    name: '回锋婴劫', lead: 1.06, radius: 2.03, damage: 25,
    waves: [[1.05, northFork], [3.25, westRidge], [5.45, eastFork], [7.7, southFork], [9.9, eastRidge], [12.1, westFork], [14.45, eastFork], [16.72, westRidge, eastRidge], [18.1, northFork]],
  },
  {
    name: '照神天劫', lead: 1.02, radius: 2.12, damage: 27,
    waves: [[1, northFork], [3.15, eastFork, westRidge], [5.3, westFork, eastRidge], [7.4, southFork], [9.5, eastFork, centerRidge], [11.6, westFork, northFork], [13.75, southFork, westRidge], [15.85, eastFork, eastRidge], [18.22, northFork, westFork]],
  },
];

function clampCoordinate(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function createHeavenlyTrial(rank, hooks) {
  const pattern = patterns[rank - 1];
  if (!Number.isInteger(rank) || !pattern) throw new RangeError('Unknown realm trial');
  const plan = pattern.waves
    .flatMap(([time, ...extra]) => [chase, ...extra].map((shape) => ({ ...shape, warningAt: time + shape.lag })))
    .sort((left, right) => left.warningAt - right.warningAt);
  const run = { id: 'breakthrough', rank, elapsed: 0, duration: trialDuration, stage: 'ready', complete: false, defeated: false };
  const entry = { name: pattern.name };
  let nextWarning = 0;
  const pending = [];

  function warn({ x, z, kind }, id) {
    const position = kind === 'fixed' ? { x: 0, z: 0 } : hooks.position();
    const impact = {
      id, kind,
      x: clampCoordinate(position.x + x, -8.6, 8.6),
      z: clampCoordinate(position.z + z, -15.45, 8.35),
      radius: pattern.radius * (kind === 'echo' ? .84 : 1),
      lead: pattern.lead,
      damage: pattern.damage - (kind === 'echo' ? 3 : 0),
    };
    pending.push({ at: run.elapsed + pattern.lead, impact });
    hooks.warn(impact);
  }

  function settle(success, reason) {
    if (run.stage !== 'thunder') return false;
    run.stage = 'closed';
    run.complete = success;
    run.defeated = !success;
    pending.length = 0;
    hooks.finish(success, reason);
    return true;
  }

  return {
    run, entry,
    begin() {
      if (run.stage !== 'ready') return;
      run.stage = 'thunder';
      hooks.signal(`天雷将落 · 撑过二十秒，破境至${realmNames[rank]}`);
    },
    tick(dt) {
      if (run.stage !== 'thunder' || !Number.isFinite(dt) || dt <= 0) return;
      const until = Math.min(trialDuration, run.elapsed + dt);
      while (run.stage === 'thunder') {
        const next = plan[nextWarning];
        const strike = pending[0];
        if (next?.warningAt <= until && (!strike || next.warningAt <= strike.at)) {
          run.elapsed = next.warningAt;
          warn(next, nextWarning++);
        } else if (strike?.at <= until) {
          run.elapsed = strike.at;
          pending.shift();
          hooks.strike(strike.impact);
        } else break;
      }
      if (run.stage !== 'thunder') return;
      run.elapsed = until;
      if (until >= trialDuration) settle(true, `渡劫已成 · 跃入${realmNames[rank]}境。`);
    },
    objective() {
      return [`${pattern.name} · 余 ${Math.ceil(trialDuration - run.elapsed)} 秒`, '离开雷印，再回到空隙。冲刺可用于险处。'];
    },
    landmark: () => null,
    prompt: () => null,
    interact() {},
    fail() { return settle(false, '劫云未散，境界尚未稳固。可再次入阵。'); },
    retire() { return settle(false, '已离开劫阵，境界仍待突破。'); },
  };
}
