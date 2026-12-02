import { clues } from './story.js';
import { isTraining } from './combat-rules.js';

const key = 'xuejin-journey';
const version = 1;
const knownClues = Object.keys(clues);
const positions = {
  gate: { chapter: 2, phase: 'crossing', x: 0, z: -27, name: '山门' },
};
const scrollNames = new Set(knownClues);

function decode(raw) {
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== version || !Object.hasOwn(positions, data.checkpoint)) return null;
    const ids = Array.isArray(data.clues) ? data.clues.filter((id) => scrollNames.has(id)) : [];
    return { version, checkpoint: data.checkpoint, clues: [...new Set(ids)], training: isTraining(data.training) ? data.training : null };
  } catch {
    return null;
  }
}

function journeyFrom(record) {
  if (!record) return null;
  return {
    ...positions[record.checkpoint],
    id: record.checkpoint,
    training: record.training,
    journal: record.clues.map((id) => clues[id]),
  };
}

export function createCampaign(getStorage = () => globalThis.localStorage) {
  let record = null;
  let status = '';
  try {
    const storage = getStorage();
    if (storage) {
      record = decode(storage.getItem(key));
      if (record) status = 'saved';
    }
  } catch {
    status = 'unavailable';
  }

  function persist() {
    try {
      const storage = getStorage();
      if (!storage) throw new Error('Storage unavailable');
      if (record) storage.setItem(key, JSON.stringify(record));
      else storage.removeItem(key);
      status = record ? 'saved' : '';
    } catch {
      status = 'unavailable';
    }
  }

  return {
    read: () => journeyFrom(record),
    get status() { return status; },
    reach(checkpoint, journal, training = null) {
      if (!Object.hasOwn(positions, checkpoint)) throw new Error(`Unknown checkpoint ${checkpoint}`);
      const ids = knownClues.filter((id) => journal.includes(clues[id]));
      record = { version, checkpoint, clues: ids, training: isTraining(training) ? training : null };
      persist();
      return journeyFrom(record);
    },
    chooseTraining(training) {
      if (!record || !isTraining(training)) return;
      record = { ...record, training };
      persist();
    },
    clear() {
      record = null;
      persist();
    },
  };
}
