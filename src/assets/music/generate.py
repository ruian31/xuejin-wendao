"""Render the original score for 雪烬问道. Requires Python 3 and FFmpeg.

The repeated D-A-G-E-D phrase survives four arrangements. Everything is
synthesized here. The score, instrument models and loop-tail mix use no samples.
"""

from array import array
from functools import lru_cache
from math import cos, exp, pi, sin, sqrt
from pathlib import Path
from random import Random
from subprocess import run
from tempfile import TemporaryDirectory
import sys
import wave


SAMPLE_RATE = 32000
TAU = 2 * pi
OUTPUT = Path(__file__).resolve().parent
SEMITONES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
LEITMOTIF = ('D4', 'A4', 'G4', 'E4', 'D4')


def frequency(note):
    pitch = SEMITONES[note[0]] + 12 * (int(note[-1]) + 1)
    if len(note) == 3:
        pitch += 1 if note[1] == '#' else -1
    return 440 * 2 ** ((pitch - 69) / 12)


def envelope(i, count, attack, release):
    return min(1, i / attack, (count - 1 - i) / release)


def plucked(instrument, hz, count, bend):
    bright = instrument == 'pipa'
    random = Random(round(hz * 100 + (148 if bright else 39)))
    ring = max(8, round(SAMPLE_RATE / hz))
    pick = [(random.uniform(-1, 1) * .61 + sin(i / ring * TAU) * .37) for i in range(ring + 4)]
    rail = ring * 2 + 8
    delay = [0.0] * rail
    delay[:len(pick)] = pick
    out = array('f')
    damping = .997 if bright else .9985
    previous = 0.0
    body = 0.0
    for i in range(count):
        age = i / SAMPLE_RATE
        cents = bend * exp(-age * 10.8) + sin(age * 22.62) * min(3.5, age * 4.3)
        behind = SAMPLE_RATE / (hz * 2 ** (cents / 1200)) - .45
        tap = (i + len(pick) - behind) % rail
        index = int(tap)
        sample = delay[index] + (delay[(index + 1) % rail] - delay[index]) * (tap - index)
        low = sample * (.82 if bright else .63) + previous * (.18 if bright else .37)
        delay[(i + len(pick)) % rail] = low * damping
        body += (sample - body) * (.14 if bright else .072)
        previous = sample
        contact = random.uniform(-1, 1) * .028 * exp(-age * (104 if bright else 66))
        timbre = (sample * .72 + body * .44) if bright else (sample * .44 + body * .82)
        out.append((timbre + contact) * envelope(i, count, 168 if bright else 290, 1900) * exp(-age * (2.0 if bright else 1.23)))
    return out


@lru_cache(maxsize=128)
def wave_table(instrument, note):
    if instrument == 'xiao':
        harmonics = [1, .126, .061, .035, .025, .012]
    elif instrument == 'reed':
        harmonics = [1, .45, .38, .23, .22, .12, .11, .05, .036]
    elif instrument == 'bow':
        harmonics = [1, .42, .2, .11, .047, .041, .021]
    else:
        hz = frequency(note)
        formants = ((537, 115), (1060, 160), (2490, 210)) if instrument == 'aah' else ((395, 96), (818, 131), (2430, 180))
        harmonics = []
        for count in range(1, min(28, int(6800 / hz))):
            at = hz * count
            ring = .91 * exp(-.5 * ((at - formants[0][0]) / formants[0][1]) ** 2)
            ring += .46 * exp(-.5 * ((at - formants[1][0]) / formants[1][1]) ** 2)
            ring += .15 * exp(-.5 * ((at - formants[2][0]) / formants[2][1]) ** 2)
            harmonics.append((ring + .18 / count) / count ** .57)
    table = [sum(gain * sin(TAU * i * order / 1024) for order, gain in enumerate(harmonics, 1)) for i in range(1024)]
    peak = max(abs(sample) for sample in table)
    return array('f', (sample / peak for sample in table))


def sustained(instrument, note, hz, count, bend):
    table = wave_table(instrument, note)
    random = Random(round(hz * 130 + count))
    choir = instrument in ('aah', 'ooh')
    breath = .064 if instrument == 'xiao' else .028 if instrument == 'reed' else .015
    attack = SAMPLE_RATE * (.23 if choir else .15 if instrument == 'bow' else .069)
    release = SAMPLE_RATE * (.39 if choir else .22 if instrument == 'bow' else .14)
    rate = 5.3 if choir else 4.64 if instrument == 'xiao' else 5.64
    wander = 17.5 if choir else 13.3 if instrument == 'reed' else 10.1
    offset = 0.0
    detune = 326.0
    turbulence = 0.0
    out = array('f')
    for i in range(count):
        age = i / SAMPLE_RATE
        life = envelope(i, count, attack, release)
        cents = bend * exp(-age * 8.9) + sin(age * TAU * rate) * wander * min(age * 2.7, 1)
        step = 1024 * hz / SAMPLE_RATE * 2 ** (cents / 1200)
        offset = (offset + step) % 1024
        sample = table[int(offset)]
        if choir or instrument == 'bow':
            detune = (detune + step * 1.0054) % 1024
            sample = (sample + table[int(detune)] * .67) / 1.67
        stir = random.uniform(-1, 1)
        turbulence += (stir - turbulence) * .15
        rasp = (stir - turbulence) * breath * (1.2 - life * .55)
        air = .89 + .11 * sin(age * TAU * 2.2 + .8)
        out.append((sample * air + rasp) * life ** 1.36)
    return out


def percussion(instrument, hz, count):
    out = array('f')
    random = Random(round(hz * 23 + count))
    low = 0.0
    for i in range(count):
        age = i / SAMPLE_RATE
        if instrument == 'drum':
            strike = sin(TAU * (hz * age + 6.1 * (1 - exp(-age * 18))))
            body = strike * exp(-age * 9.7) + .18 * sin(TAU * hz * age * 1.52) * exp(-age * 17)
            white = random.uniform(-1, 1)
            low += (white - low) * .18
            value = body * .87 + (white - low) * exp(-age * 87) * .21
        elif instrument == 'block':
            value = sin(TAU * 671 * age) * exp(-age * 54) + sin(TAU * 1271 * age) * exp(-age * 85) * .54
        else:
            bell = ((1, .91, 1.46), (1.52, .48, 2.55), (2.08, .34, 3.55), (2.89, .16, 5.71), (4.16, .081, 8.57))
            value = sum(sin(TAU * hz * ratio * age) * level * exp(-age * decay) for ratio, level, decay in bell) * .68
        out.append(value * envelope(i, count, 106 if instrument == 'drum' else 71, 1000))
    return out


@lru_cache(maxsize=220)
def voice(instrument, note, count, bend):
    hz = frequency(note)
    if instrument in ('qin', 'pipa'):
        return plucked(instrument, hz, count, bend)
    if instrument in ('drum', 'block', 'bell'):
        return percussion(instrument, hz, count)
    return sustained(instrument, note, hz, count, bend)


class Loop:
    def __init__(self, bpm, bars):
        self.beat = 60 / bpm
        self.size = round(self.beat * bars * 4 * SAMPLE_RATE)
        self.left = array('f', [0]) * self.size
        self.right = array('f', [0]) * self.size

    def add(self, instrument, note, beat, length, gain, pan=0, bend=0):
        start = round(beat * self.beat * SAMPLE_RATE)
        span = max(1600, round(length * self.beat * SAMPLE_RATE / 256) * 256)
        signal = voice(instrument, note, span, bend)
        left = gain * sqrt((1 - pan) * .5)
        right = gain * sqrt((1 + pan) * .5)
        for index, sample in enumerate(signal):
            frame = (start + index) % self.size
            self.left[frame] += sample * left
            self.right[frame] += sample * right

    def phrase(self, instrument, start, notes, gain, pan, bend=-25):
        for i, (beat, note, length) in enumerate(notes):
            self.add(instrument, note, start + beat, length, gain * (1 - i % 3 * .09), pan, bend if i % 3 == 0 else 0)

    def write(self, destination, reverb):
        # Circular crossfeed keeps the decay from the last note through the bar line.
        dry_left, dry_right = self.left[:], self.right[:]
        delays = ((.021, .12), (.049, .094), (.087, .058), (.159, .055), (.241, .035), (.343, .021))
        for seconds, gain in delays:
            offset = round(seconds * SAMPLE_RATE)
            level = gain * reverb
            for i in range(self.size):
                self.left[i] += dry_right[i - offset] * level
                self.right[i] += dry_left[i - offset] * level
        peak = max(max(abs(sample) for sample in self.left), max(abs(sample) for sample in self.right))
        volume = .79 / max(.4, peak)
        pcm = array('h')
        for left, right in zip(self.left, self.right):
            pcm.append(round(left * volume * 32767))
            pcm.append(round(right * volume * 32767))
        if sys.byteorder == 'big':
            pcm.byteswap()
        with wave.open(str(destination), 'wb') as stream:
            stream.setnchannels(2)
            stream.setsampwidth(2)
            stream.setframerate(SAMPLE_RATE)
            stream.writeframes(pcm.tobytes())


def exploration():
    loop = Loop(72, 12)
    for start, bass, answer in ((0, 'D3', 'A3'), (8, 'C3', 'G3'), (16, 'G2', 'D3'), (24, 'D3', 'A3'), (32, 'A2', 'E3'), (40, 'D3', 'G3')):
        loop.add('qin', bass, start, 3.3, .51, -.32, -18)
        loop.add('qin', answer, start + 2.5, 2.9, .36, -.22)
        loop.add('qin', bass, start + 6.25, 2.45, .22, .14)
    phrase = tuple(zip((.65, 2, 3.15, 4.75, 6.02), LEITMOTIF, (1.38, 1, 1.26, 1.04, 2.21)))
    loop.phrase('qin', 0, phrase, .65, -.34, -85)
    loop.phrase('xiao', 8, ((.3, 'E5', 1.51), (2, 'G5', 1.3), (3.63, 'A5', 1), (5.0, 'G5', 2.6)), .255, .33, -70)
    loop.phrase('qin', 16, ((0.71, 'G4', .7), (1.57, 'A4', 1.2), (3.24, 'C5', 2.3), (5.75, 'G4', 1), (6.95, 'E4', 1.8)), .57, -.25)
    loop.phrase('xiao', 24, tuple((when, note[0] + '5', length) for when, note, length in phrase), .28, .36, -48)
    loop.phrase('qin', 32, ((.2, 'A4', 1.71), (2.6, 'G4', 1.05), (4.3, 'E4', 1.22), (6.2, 'D4', 2.12)), .52, -.31)
    loop.phrase('xiao', 40, ((0.3, 'G5', 1.12), (1.61, 'F5', .74), (2.67, 'E5', 1.8), (4.9, 'D5', 2.4)), .245, .26, -35)
    loop.add('bell', 'D4', 45.7, 4.2, .115, .13)
    return loop


def combat():
    loop = Loop(134, 16)
    bass_pattern = ('D3', 'D3', 'G2', 'A2', 'C3', 'G2', 'A2', 'D3')
    for bar in range(16):
        start = bar * 4
        base = bass_pattern[bar % len(bass_pattern)]
        for when, volume in ((0, .57), (1.5, .31), (2.5, .38), (3.25, .22)):
            loop.add('drum', 'D2' if when < 2 else 'A2', start + when, .86, volume, -.13 if when < 2 else .19)
        for when, volume in ((.5, .19), (1.0, .24), (2.25, .17), (3.58, .14)):
            loop.add('block', 'D4', start + when, .38, volume, .36)
        for index, when in enumerate((.01, .38, .78, 1.25, 1.73, 2, 2.77, 3.5)):
            note = base if index in (0, 3, 5) else 'A3' if bar % 4 < 2 else 'D4'
            loop.add('pipa', note, start + when, .66, .48 if index in (0, 5) else .29, -.20, -57 if index == 0 else 0)
    phrase = tuple(zip((.38, 1.28, 2.26, 2.85, 3.50), LEITMOTIF, (.74, .84, .51, .55, 1.63)))
    for start in (0, 16, 32, 48):
        loop.phrase('pipa', start, phrase, .56, -.18, -57)
        loop.phrase('reed', start + 5, ((.25, 'A4', 1.08), (1.6, 'C5', 1.06), (3, 'A4', 2.13), (5.98, 'G4', .98), (7.25, 'E4', 1.73)), .28, .31, -62)
    return loop


def boss():
    loop = Loop(90, 12)
    for bar in range(12):
        start = bar * 4
        note = ('D2', 'D2', 'C3', 'G2', 'D2', 'Eb2', 'G2', 'A2', 'D2', 'D2', 'C3', 'A2')[bar]
        loop.add('bow', note, start, 4.37, .46, -.23, -25)
        loop.add('bow', 'A2', start + .95, 3.32, .17, .42, -17)
        loop.add('drum', 'D2', start, .91, .57, -.21)
        loop.add('drum', 'G2', start + 2.5, .58, .36, .19)
        loop.add('qin', note, start + 1.26, 2.11, .50, .28, -83)
        if bar % 4 in (1, 3):
            loop.add('bell', 'D4' if bar % 4 == 1 else 'A3', start + 2.9, 4.26, .29, .4)
    phrase = tuple(zip((0, 2.55, 3.81, 4.8, 6.26), LEITMOTIF, (1.72, 1.05, .8, 1.04, 2)))
    loop.phrase('reed', 0, phrase, .33, .18, -88)
    loop.phrase('xiao', 8, ((.28, 'F5', 1.5), (2.13, 'E5', 1), (3.57, 'D5', 1.46), (6.42, 'C5', 1)), .26, -.38, -75)
    loop.phrase('reed', 16, phrase, .38, .26, -117)
    loop.phrase('qin', 24, ((.5, 'C4', 1.0), (1.8, 'Eb4', 1.2), (3.25, 'A4', 2.6), (5.8, 'C5', 1.0), (7.0, 'G4', 1.6)), .51, -.25, -73)
    loop.phrase('reed', 32, phrase, .41, .19, -101)
    loop.phrase('xiao', 40, ((.04, 'A4', 1.6), (2.11, 'G4', 1.46), (4, 'Eb4', 1.3), (5.7, 'D4', 2.3)), .29, -.31, -53)
    return loop


def ascendant():
    loop = Loop(109, 16)
    chord = [('D3', 'A3'), ('C3', 'G3'), ('G2', 'D3'), ('A2', 'E3')]
    for bar in range(16):
        start = bar * 4
        base, fifth = chord[bar // 2 % 4]
        loop.add('bow', base, start, 4.06, .29, .1)
        loop.add('ooh', fifth, start + .06, 4.36, .19, -.37, -13)
        for when, volume in ((0, .52), (1.5, .4), (3, .33), (3.63, .19)):
            loop.add('drum', 'D2', start + when, .78, volume, -.20 if when < 3 else .19)
        for when, note in ((.5, base), (1.75, fifth), (2.25, 'D4'), (3.75, 'A4')):
            loop.add('pipa', note, start + when, 1.04, .31, -.34, -17)
        if bar % 2 == 0:
            loop.add('bell', ('D4', 'G4', 'A4', 'D5')[bar // 2 % 4], start, 4.6, .34, .31)
    phrase = tuple(zip((.05, 1.72, 2.88, 4.25, 5.65), LEITMOTIF, (1.63, 1.35, 1.3, 1.24, 2.42)))
    response = ((.03, 'C5', 1.85), (2.18, 'A4', 1.43), (3.61, 'G4', 1.23), (4.97, 'E4', 1.25), (6.24, 'D4', 1.86))
    for start in (0, 16, 32, 48):
        loop.phrase('aah', start, phrase, .53, .20, -25)
        loop.phrase('aah', start + 8, response, .48, .13, -34)
        loop.phrase('xiao', start + 6.31, ((.17, 'A5', 1.06), (1.44, 'G5', 1), (2.6, 'E5', 1.55)), .196, .47, -53)
    return loop


def main():
    tracks = (
        ('explore', '寒灯引', exploration, 1.3),
        ('combat', '雪火叩阵', combat, .62),
        ('boss', '不归之名', boss, .93),
        ('ascendant', '万声还灯', ascendant, 1.16),
    )
    with TemporaryDirectory() as temporary:
        for key, title, compose, reverb in tracks:
            loop = compose()
            pcm = Path(temporary) / (key + '.wav')
            loop.write(pcm, reverb)
            print(f'{title}: {loop.size / SAMPLE_RATE:.3f}s', flush=True)
            common = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(pcm), '-metadata', f'title={title}', '-metadata', 'artist=雪烬问道']
            run([*common, '-c:a', 'libvorbis', '-q:a', '2', str(OUTPUT / (key + '.ogg'))], check=True)
            run([*common, '-c:a', 'libmp3lame', '-b:a', '64k', str(OUTPUT / (key + '.mp3'))], check=True)
            voice.cache_clear()


if __name__ == '__main__':
    main()
