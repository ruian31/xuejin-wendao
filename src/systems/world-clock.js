const minute = 60_000;
const fadeMs = 30_000;
export const worldCycleMs = 36 * minute;

const phases = [
  { phase: 'dawn', label: '破晓', start: 0, light: .92, fogTint: 0x6e7184, moon: 0, snowfall: .32 },
  { phase: 'day', label: '晴昼', start: 4 * minute, light: 1.18, fogTint: 0x8badc9, moon: 0, snowfall: .055 },
  { phase: 'dusk', label: '暮雪', start: 18 * minute, light: .83, fogTint: 0x716480, moon: 0, snowfall: .57 },
  { phase: 'night', label: '深夜', start: 22 * minute, light: .60, fogTint: 0x344661, moon: .24, snowfall: .78 },
  { phase: 'bloodMoon', label: '子夜血月', start: 33 * minute, light: .73, fogTint: 0x71354c, moon: 1, snowfall: .87 },
];

const mix = (from, to, portion) => portion <= 0 ? from : portion >= 1 ? to : from + (to - from) * portion;

function mixHex(from, to, portion) {
  if (portion <= 0) return from;
  if (portion >= 1) return to;
  const red = Math.round(mix((from >> 16) & 255, (to >> 16) & 255, portion));
  const green = Math.round(mix((from >> 8) & 255, (to >> 8) & 255, portion));
  const blue = Math.round(mix(from & 255, to & 255, portion));
  return (red << 16) | (green << 8) | blue;
}

export function worldSky(nowMs = Date.now()) {
  const at = Number.isFinite(nowMs) ? Math.max(0, Math.floor(nowMs)) : 0;
  const window = Math.floor(at / worldCycleMs);
  const relativeMs = at % worldCycleMs;
  const index = phases.findLastIndex(({ start }) => start <= relativeMs);
  const current = phases[index];
  const previous = phases.at(index - 1);
  const next = phases[index + 1] ?? phases[0];
  const phaseEnd = next.start || worldCycleMs;
  const phaseElapsedMs = relativeMs - current.start;
  const remainingMs = phaseEnd - relativeMs;
  const delta = Math.min(1, phaseElapsedMs / fadeMs);
  const fade = delta * delta * (3 - 2 * delta);
  const marketNight = current.phase === 'bloodMoon';

  return {
    phase: current.phase,
    label: current.label,
    window,
    phaseWindow: `${window}:${current.phase}`,
    relativeMs,
    phaseElapsedMs,
    phaseProgress: phaseElapsedMs / (phaseEnd - current.start),
    remainingMs,
    nextPhase: next.phase,
    nextAt: at + remainingMs,
    light: mix(previous.light, current.light, fade),
    fogTint: mixHex(previous.fogTint, current.fogTint, fade),
    moon: mix(previous.moon, current.moon, fade),
    snowfall: mix(previous.snowfall, current.snowfall, fade),
    marketNight,
    patrolHealthScale: marketNight ? 1.3 : 1,
    patrolDamageScale: marketNight ? 1.3 : 1,
    lootScale: marketNight ? 2 : 1,
  };
}
