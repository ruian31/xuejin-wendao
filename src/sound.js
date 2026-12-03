export function createAudio() {
  let context;
  let master;
  let field;
  let shore;
  let mountain;
  let coast = false;
  let ambience;
  let effectBus;
  let noise;
  let paused = false;
  let muted = false;
  const voices = new Set();
  const recentReaction = new Map();
  const pitch = { frost: 523.25, fire: 329.63, thunder: 392 };
  try { muted = localStorage.getItem('xuejin-muted') === 'true'; } catch {}

  function unlock() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context = new Audio();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.43;
    master.connect(context.destination);
    field = context.createGain();
    field.gain.value = paused ? 0.02 : 0.13;
    field.connect(master);
    effectBus = context.createGain();
    effectBus.gain.value = 0.82;
    effectBus.connect(master);
    noise = context.createBuffer(1, Math.floor(context.sampleRate * 1.7), context.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 1039;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
    ambience = context.createBufferSource();
    ambience.buffer = noise;
    ambience.loop = true;
    const wind = context.createBiquadFilter();
    wind.type = 'lowpass';
    wind.frequency.value = 215;
    wind.Q.value = 0.86;
    mountain = context.createGain();
    mountain.gain.value = coast ? .32 : 1;
    ambience.connect(wind).connect(mountain).connect(field);

    shore = context.createGain();
    shore.gain.value = coast ? .88 : 0;
    const surf = context.createBiquadFilter();
    surf.type = 'bandpass';
    surf.frequency.value = 640;
    surf.Q.value = .39;
    ambience.connect(surf).connect(shore).connect(field);
    const swell = context.createOscillator();
    const variance = context.createGain();
    swell.frequency.value = .135;
    variance.gain.value = 155;
    swell.connect(variance).connect(surf.frequency);
    swell.start();
    const tremolo = context.createOscillator();
    const swing = context.createGain();
    tremolo.frequency.value = 0.29;
    swing.gain.value = 0.048;
    tremolo.connect(swing).connect(field.gain);
    ambience.start();
    tremolo.start();
    for (const [frequency, amplitude] of [[55.0, 0.035], [82.4, 0.025], [110.25, 0.016]]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.value = amplitude;
      oscillator.connect(gain).connect(field);
      oscillator.start();
    }
    context.resume().catch(() => {});
  }

  function register(source, ...nodes) {
    voices.add(source);
    source.onended = () => {
      source.disconnect();
      nodes.forEach(node => node.disconnect());
      voices.delete(source);
    };
  }

  function tone(frequency, duration, level, { type = 'sine', delay = 0, to = frequency, attack = 0.015 } = {}) {
    if (!context) return;
    const now = context.currentTime + delay;
    const source = context.createOscillator();
    const gain = context.createGain();
    source.type = type;
    source.frequency.setValueAtTime(frequency, now);
    source.frequency.exponentialRampToValueAtTime(Math.max(10, to), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(gain).connect(effectBus);
    register(source, gain);
    source.start(now);
    source.stop(now + duration + 0.025);
  }

  function sweep(from, to, duration, volume, type = 'bandpass', delay = 0) {
    if (!context) return;
    const now = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = type;
    filter.Q.value = 0.75;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(duration / 3, 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(effectBus);
    register(source, filter, gain);
    source.start(now, 0.019);
    source.stop(now + duration + 0.025);
  }

  function chime(root, level, delay = 0) {
    tone(root, 0.82, level, { delay });
    tone(root * 2.02, 0.61, level * 0.47, { delay });
    tone(root * 3.86, 0.25, level * 0.18, { delay });
  }

  function play(kind, variant) {
    if (!context || muted) return;
    if (kind.startsWith('reaction-')) {
      const previous = recentReaction.get(kind) ?? -Infinity;
      if (context.currentTime - previous < .074) return;
      recentReaction.set(kind, context.currentTime);
    }
    switch (kind) {
      case 'swing':
        sweep(variant === 3 ? 690 : 1080, variant === 3 ? 2980 : 2140, 0.18, 0.16);
        tone(140 + variant * 18, 0.12, 0.044, { to: 83, type: 'triangle' });
        break;
      case 'wave':
        if (variant === 'frost') {
          sweep(4680, 1100, 0.34, 0.16);
          [826, 1130, 1684].forEach((note, i) => tone(note, .23 - i*.025, .038, { delay: .07 + i*.04, to: note*.68 }));
          tone(122, .24, .09, { to: 92, type: 'triangle' });
        } else if (variant === 'fire') {
          sweep(290, 1730, .39, .21);
          sweep(160, 72, .52, .14, 'lowpass');
          tone(91, .40, .12, { to: 44, type: 'triangle' });
        } else {
          sweep(4780, 670, .23, .22);
          sweep(3300, 510, .2, .10, 'bandpass', .13);
          tone(91, .46, .17, { to: 31, type: 'triangle' });
        }
        break;
      case 'hit':
      case 'break':
        tone(kind === 'break' ? 109 : 151, 0.18, 0.18, { to: 54, type: 'triangle' });
        sweep(1240, 630, 0.09, 0.13, 'lowpass');
        if (kind === 'break') tone(835, 0.36, 0.05, { to: 450 });
        break;
      case 'claw':
      case 'slam':
        tone(88, kind === 'slam' ? 0.43 : 0.21, 0.19, { to: 32, type: 'triangle' });
        sweep(1350, 140, kind === 'slam' ? 0.48 : 0.22, 0.27, 'lowpass');
        break;
      case 'hurt':
        tone(173, 0.24, 0.19, { to: 68, type: 'triangle', attack: 0.006 });
        tone(96, 0.28, 0.15, { to: 42, type: 'sine', attack: 0.008 });
        sweep(1180, 290, 0.2, 0.21, 'lowpass');
        break;
      case 'dash':
        sweep(536, 2400, 0.22, 0.21);
        break;
      case 'perfect':
        tone(812, .31, .11, { to: 1536, type: 'sine' });
        tone(1218, .29, .055, { delay: .07, to: 971 });
        sweep(760, 2150, .24, .07);
        break;
      case 'counter':
        sweep(870, 4370, .22, .20);
        tone(210, .21, .10, { to: 77, type: 'triangle' });
        break;
      case 'reaction-steam':
        tone(128, .37, .30, { to: 39, type: 'triangle', attack: .006 });
        sweep(1130, 170, .52, .23, 'lowpass');
        sweep(5650, 890, .79, .27, 'bandpass', .023);
        sweep(1620, 5140, .39, .081, 'bandpass', .17);
        break;
      case 'reaction-shatter':
        tone(152, .19, .18, { to: 64, type: 'triangle', attack: .006 });
        sweep(6100, 890, .16, .24, 'bandpass');
        [1327, 2311, 2949, 1845].forEach((note, i) => tone(note, .17 + i * .025, .064 - i * .009,
          { attack: .003, to: note * .86, delay: i * .018 }));
        break;
      case 'reaction-judgment':
        tone(113, .28, .20, { to: 39, type: 'triangle', attack: .004 });
        sweep(3750, 420, .25, .26, 'bandpass');
        sweep(320, 93, .41, .21, 'lowpass', .028);
        tone(331, .17, .07, { to: 114, type: 'sawtooth', delay: .032, attack: .006 });
        break;
      case 'reaction-parry':
        // Inharmonic bell modes follow a sharp metal-on-metal contact.
        tone(228, .13, .18, { to: 84, type: 'triangle', attack: .004 });
        sweep(5810, 1230, .11, .16, 'bandpass');
        [[698, .71, .18], [1104, .48, .112], [1488, .32, .08], [2133, .21, .062], [3337, .12, .035]]
          .forEach(([note, length, level], i) => tone(note, length, level, { attack: .004 + i * .0008, to: note * .981 }));
        break;
      case 'reaction-execution':
        tone(181, .6, .25, { to: 38, type: 'triangle', delay: .057, attack: .008 });
        sweep(1180, 5220, .19, .24);
        sweep(2920, 105, .49, .28, 'lowpass', .074);
        chime(523, .09, .096);
        chime(784, .06, .26);
        break;
      case 'reaction-shadow':
        sweep(3120, 800, .18, .17);
        tone(938, .24, .081, { to: 553, type: 'triangle', attack: .006 });
        tone(1255, .21, .047, { to: 731, delay: .06, attack: .006 });
        break;
      case 'reaction-swords':
        [419, 628, 837].forEach((note, i) => {
          sweep(1380 + i * 421, 3800, .21, .096, 'bandpass', i * .095);
          tone(note, .28, .074, { to: note * 1.13, attack: .01, delay: i * .095 });
        });
        tone(144, .22, .16, { to: 61, type: 'triangle', delay: .591, attack: .008 });
        chime(837, .089, .617);
        break;
      case 'frost':
      case 'fire':
      case 'thunder':
        tone(pitch[kind], 0.30, 0.09, { to: pitch[kind] * 1.47, type: 'triangle', attack: 0.04 });
        sweep(580, kind === 'frost' ? 2800 : 1270, 0.31, 0.13);
        break;
      case 'element':
        chime(pitch[variant] || 440, 0.056);
        break;
      case 'warning':
        tone(68, 0.78, 0.10, { to: 105, type: 'triangle', attack: 0.09 });
        break;
      case 'interact':
        chime(493, 0.075);
        chime(739, 0.039, 0.13);
        break;
      case 'relic':
        chime(440, 0.17);
        chime(659, 0.07, 0.12);
        sweep(723, 125, 0.62, 0.12);
        break;
      case 'warden-warning':
        tone(72, 0.82, 0.12, { to: 116, type: 'triangle', attack: 0.11 });
        chime(227, .052, .11);
        chime(201, .038, .36);
        break;
      case 'pass':
        chime(293.7, .085);
        chime(440, .062, .24);
        chime(587.3, .05, .43);
        sweep(820, 247, 0.73, .073);
        break;
      case 'tide-drain':
        sweep(1120, 178, .87, .16);
        tone(101, .46, .11, { to: 61, type: 'triangle' });
        break;
      case 'tide-bell':
        chime(352, .145);
        chime(527, .067, .17);
        chime(704, .037, .37);
        break;
      case 'tide-gust':
        sweep(530, 2100, .48, .15);
        break;
      case 'tide-hit':
      case 'tide-return': {
        const backward = kind === 'tide-return';
        sweep(backward ? 1620 : 675, backward ? 382 : 2960, .31, .165);
        tone(backward ? 103 : 73, .43, .14, { to: 38, type: 'triangle' });
        break;
      }
      case 'tide-foe':
        chime(244, .095);
        sweep(209, 1050, .65, .09, 'lowpass');
        break;
      case 'tide-mirror':
        [349, 523, 698].forEach((note, index) => chime(note, .095 - index * .016, index * .19));
        break;
      case 'heavenly-warn':
        tone(64, 0.72, 0.12, { to: 112, type: 'triangle', attack: 0.08 });
        chime(330, 0.048, 0.08);
        break;
      case 'heavenly-strike':
        tone(124, 0.34, 0.26, { to: 34, type: 'triangle', attack: 0.004 });
        sweep(4900, 360, 0.28, 0.29, 'bandpass');
        sweep(280, 68, 0.48, 0.22, 'lowpass', 0.03);
        break;
      case 'breakthrough':
        [293.7, 329.6, 440, 587.3, 659.3, 880].forEach((note, i) => chime(note, 0.12 - i * 0.012, i * 0.11));
        tone(146.8, 1.1, 0.14, { to: 293.7, type: 'triangle', attack: 0.04 });
        sweep(420, 2600, 0.72, 0.14, 'bandpass', 0.12);
        break;
      case 'victory':
        [293.7, 440, 587.3, 880].forEach((note, i) => chime(note, 0.13 - i * 0.016, i * 0.17));
        break;
      case 'defeat':
        tone(152, 0.85, 0.18, { to: 45, type: 'triangle' });
        break;
    }
  }

  return {
    unlock,
    play,
    get muted() { return muted; },
    setMuted(value) {
      muted = value;
      try { localStorage.setItem('xuejin-muted', String(value)); } catch {}
      if (context) master.gain.setTargetAtTime(value ? 0 : 0.43, context.currentTime, 0.045);
    },
    setCoast(value) {
      coast = value;
      if (context) {
        mountain.gain.setTargetAtTime(value ? .32 : 1, context.currentTime, .22);
        shore.gain.setTargetAtTime(value ? .88 : 0, context.currentTime, .22);
      }
    },
    setPaused(value) {
      paused = value;
      if (context) field.gain.setTargetAtTime(value ? 0.02 : 0.13, context.currentTime, 0.15);
    },
    stopTransient() {
      recentReaction.clear();
      for (const source of voices) {
        try { source.stop(); } catch {}
      }
    },
  };
}
