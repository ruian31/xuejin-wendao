import { clues } from './story.js';
import { isTraining } from '../combat/combat-rules.js';
import { tideLandmarks } from './tide-story.js';

const key = 'xuejin-journey';
const version = 1;
const knownClues = Object.keys(clues);
const positions = {
  'sect-outbound': { chapter: 1, phase: 'approach', region: 'sect', guide: 'outbound', name: '问剑广场' },
  'sect-report': { chapter: 1, phase: 'sect-report', region: 'sect', guide: 'report', name: '问剑广场' },
  'sect-north': { chapter: 2, phase: 'crossing', region: 'sect', guide: 'north', name: '问剑广场' },
  gate: { chapter: 2, phase: 'crossing', x: 0, z: -27, name: '山门' },
  epilogue: { chapter: 2, phase: 'win', screen: 'chapter-end', x: 0, z: -55.3, name: '封雪台' },
  tide: { chapter: 3, phase: 'tide-arrival', x: tideLandmarks.entry.x, z: tideLandmarks.entry.z, name: '潮生观入口' },
  court: { chapter: 3, phase: 'tide-trial', x: 0, z: -92.2, name: '听潮洞门' },
  complete: { chapter: 3, phase: 'complete', screen: 'win', x: 0, z: -100, name: '澄潮镜' },
};
const scrollNames = new Set(knownClues);

function validate(data) {
  if (!data || data.version !== version || !Object.hasOwn(positions, data.checkpoint)) return null;
  const { checkpoint } = data;
  const ending = data.ending === 'rest' || data.ending === 'carry' ? data.ending : null;
  const route = data.route === 'west' || data.route === 'east' ? data.route : null;
  if (['epilogue', 'tide', 'court', 'complete'].includes(checkpoint) && !ending) return null;
  if (['court', 'complete'].includes(checkpoint) && !route) return null;
  const ids = Array.isArray(data.clues) ? data.clues.filter((id) => scrollNames.has(id)) : [];
  const tideReward = data.tideReward === true;
  return {
    version, checkpoint, clues: [...new Set(ids)], ending, route,
    training: isTraining(data.training) ? data.training : null,
    tideLow: route === 'west' || data.tideLow === true,
    tideLetter: tideReward || data.tideLetter === true,
    tideReward, tideWard: tideReward && data.tideWard === true,
  };
}

function decode(raw) {
  try { return validate(JSON.parse(raw)); }
  catch { return null; }
}

function journeyFrom(record) {
  if (!record) return null;
  const { checkpoint, clues: ids, ...progress } = record;
  return { ...positions[checkpoint], ...progress, id: checkpoint, journal: ids.map((id) => clues[id]) };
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
    reach(checkpoint, journal, training = null, progress = {}) {
      const ids = knownClues.filter((id) => journal.includes(clues[id]));
      const next = validate({ ...progress, version, checkpoint, clues: ids, training });
      if (!next) throw new Error(`Invalid checkpoint ${checkpoint}`);
      record = next;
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
