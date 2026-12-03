import explore from '../assets/music/explore.ogg?url';
import combat from '../assets/music/combat.ogg?url';
import boss from '../assets/music/boss.ogg?url';
import ascendant from '../assets/music/ascendant.ogg?url';
import exploreFallback from '../assets/music/explore.mp3?url';
import combatFallback from '../assets/music/combat.mp3?url';
import bossFallback from '../assets/music/boss.mp3?url';
import ascendantFallback from '../assets/music/ascendant.mp3?url';

const tracks = {
  explore: [explore, exploreFallback],
  combat: [combat, combatFallback],
  boss: [boss, bossFallback],
  ascendant: [ascendant, ascendantFallback],
};
const level = .25;
const crossfade = .64;

export function createMusic() {
  let context;
  let output;
  let current;
  let outgoing;
  let loading;
  let suspendTimer;
  let vorbis;
  let explorationOffset = 0;
  let desired = 'explore';
  let paused = false;
  let muted = false;
  const buffers = new Map();

  function cancelLoad() {
    loading?.controller.abort();
    loading = undefined;
  }

  async function decode(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Could not load the score (${response.status})`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function load(mode, signal) {
    const [preferred, fallback] = tracks[mode];
    if (vorbis) {
      try { return await decode(preferred, signal); }
      catch (error) { if (signal.aborted) throw error; }
    }
    return decode(fallback, signal);
  }

  function start(mode, buffer) {
    const now = context.currentTime;
    const previous = current;
    if (outgoing) outgoing.source.stop(now);
    outgoing = previous;
    if (previous) {
      if (previous.mode === 'explore') explorationOffset = (previous.offset + now - previous.started) % previous.source.buffer.duration;
      previous.gain.gain.cancelScheduledValues(now);
      previous.gain.gain.setTargetAtTime(0, now, crossfade / 4);
      previous.source.stop(now + crossfade);
    }

    const source = context.createBufferSource();
    const gain = context.createGain();
    const offset = mode === 'explore' ? explorationOffset % buffer.duration : 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(output);
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(1, now, previous ? crossfade / 4 : .07);
    const voice = { mode, source, gain, offset, started: now };
    current = voice;
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (outgoing === voice) outgoing = undefined;
    };
    source.start(now, offset);
  }

  function select() {
    if (!context || paused || muted) return;
    if (loading?.mode === desired) return;
    if (loading) cancelLoad();
    if (current?.mode === desired) return;
    if (buffers.has(desired)) {
      const buffer = buffers.get(desired);
      buffers.delete(desired);
      buffers.set(desired, buffer);
      start(desired, buffer);
      return;
    }
    const request = { mode: desired, controller: new AbortController() };
    loading = request;
    load(request.mode, request.controller.signal).then(buffer => {
      if (loading !== request) return;
      loading = undefined;
      buffers.set(request.mode, buffer);
      while (buffers.size > 2) buffers.delete(buffers.keys().next().value);
      if (!paused && !muted) start(request.mode, buffer);
    }).catch(() => {
      if (loading === request) loading = undefined;
    });
  }

  function updateOutput() {
    if (!context) return;
    clearTimeout(suspendTimer);
    const active = !paused && !muted;
    output.gain.setTargetAtTime(active ? level : 0, context.currentTime, .055);
    if (!active) {
      cancelLoad();
      suspendTimer = setTimeout(() => {
        if (paused || muted) context.suspend().catch(() => {});
      }, 190);
      return;
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    select();
  }

  return {
    unlock() {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        try { context = new Audio(); } catch { return; }
        vorbis = Boolean(document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'));
        output = context.createGain();
        output.gain.value = 0;
        output.connect(context.destination);
      }
      if (context.state !== 'running' || !current) updateOutput();
    },
    setMode(mode) {
      if (!Object.hasOwn(tracks, mode) || mode === desired) return;
      desired = mode;
      select();
    },
    setMuted(value) {
      if (muted === value) return;
      muted = value;
      updateOutput();
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      updateOutput();
    },
  };
}
