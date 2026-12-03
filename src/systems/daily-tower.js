const storageKey = 'xuejin-daily';
const maxDays = 30;

export const challengeModes = {
  standard: { id: 'standard', name: '常规问剑', summary: '按当前境界与修行经脉入塔，层间恢复气血与灵力。' },
  mortal: { id: 'mortal', name: '化凡一命', summary: '气血锁为 1 且层间不回血，专攻无伤与极限操作。' },
};

export function isChallengeMode(value) {
  return Object.hasOwn(challengeModes, value);
}

export function dailyDateKey(date = new Date()) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const target = date instanceof Date ? date : new Date(date);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dailySeedForDate(date = new Date()) {
  const key = dailyDateKey(date);
  return `daily:${key}`;
}

const safeInt = (value, max = 99999) => Number.isSafeInteger(value) ? Math.min(max, Math.max(0, value)) : 0;

function sanitizeDay(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const bestFloor = safeInt(raw.bestFloor, 999);
  const bestSeconds = bestFloor > 0 ? safeInt(raw.bestSeconds, 86400) : 0;
  return {
    bestFloor,
    bestSeconds,
    noHit: Boolean(raw.noHit && bestFloor > 0),
    mortalBestFloor: safeInt(raw.mortalBestFloor, 999),
    attempts: safeInt(raw.attempts, 99999),
  };
}

function readLedger(getStorage) {
  const days = {};
  try {
    const data = JSON.parse(getStorage().getItem(storageKey));
    if (data?.version === 1 && data.days && typeof data.days === 'object') {
      for (const [key, entry] of Object.entries(data.days)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
        const clean = sanitizeDay(entry);
        if (clean) days[key] = clean;
      }
    }
  } catch {
    // Ignore corrupt or blocked storage.
  }
  return days;
}

export function createDailyLedger(getStorage = () => globalThis.localStorage) {
  let days = readLedger(getStorage);
  let failedToSave = false;

  function prune() {
    const keys = Object.keys(days).sort();
    while (keys.length > maxDays) delete days[keys.shift()];
  }

  function save() {
    prune();
    try {
      getStorage().setItem(storageKey, JSON.stringify({ version: 1, days }));
      failedToSave = false;
    } catch {
      failedToSave = true;
    }
  }

  return {
    reload() {
      days = readLedger(getStorage);
    },
    today(date = new Date()) {
      const dateKey = dailyDateKey(date);
      const record = days[dateKey] ?? { bestFloor: 0, bestSeconds: 0, noHit: false, mortalBestFloor: 0, attempts: 0 };
      return { dateKey, seed: dailySeedForDate(dateKey), record: { ...record } };
    },
    recordRun(date, { cleared = 0, elapsed = 0, noHit = false, mode = 'standard' } = {}) {
      const dateKey = dailyDateKey(date);
      const floors = safeInt(cleared, 999);
      const seconds = Math.max(1, Math.min(86400, Math.ceil(elapsed || 1)));
      const cleanNoHit = Boolean(noHit && floors > 0);
      const prev = days[dateKey] ?? { bestFloor: 0, bestSeconds: 0, noHit: false, mortalBestFloor: 0, attempts: 0 };
      const betterFloor = floors > prev.bestFloor;
      const sameFloorBetter = floors > 0 && floors === prev.bestFloor
        && ((cleanNoHit && !prev.noHit) || (cleanNoHit === prev.noHit && (!prev.bestSeconds || seconds < prev.bestSeconds)));
      const recordSet = betterFloor || sameFloorBetter;
      const next = {
        bestFloor: recordSet ? floors : prev.bestFloor,
        bestSeconds: recordSet ? seconds : prev.bestSeconds,
        noHit: prev.noHit || cleanNoHit,
        mortalBestFloor: mode === 'mortal' ? Math.max(prev.mortalBestFloor, floors) : prev.mortalBestFloor,
        attempts: Math.min(99999, prev.attempts + 1),
      };
      days[dateKey] = next;
      save();
      return { dateKey, recordSet, record: { ...next }, saved: !failedToSave };
    },
  };
}
