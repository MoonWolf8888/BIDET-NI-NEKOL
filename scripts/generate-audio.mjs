/**
 * Generates the bundled audio assets as plain WAV files (no external tools needed).
 *
 *   node scripts/generate-audio.mjs
 *
 * Outputs:
 *   public/assets/music/background.wav        gentle 3/4 waltz loop
 *   public/assets/music/birthday-finale.wav   "Happy Birthday" celebration loop
 *   public/assets/sounds/paper-unfold.wav     soft paper rustle
 *   public/assets/sounds/magical-chime.wav    ascending bell arpeggio
 *   public/assets/sounds/fireworks.wav        whoosh + crackle
 *   public/assets/sounds/sparkle.wav          tiny bell shimmer
 *
 * Swap in your own recordings at the same paths if you prefer (any format the
 * browser can decode works — just keep the file names, or update the paths in
 * src/audio/AudioEngine.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 22050; // mono, 16-bit PCM — small files, universally supported
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const N = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760.0,
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const buf = (seconds) => new Float32Array(Math.ceil(seconds * SR));

/**
 * Add one voice. `partials` is a list of [harmonicRatio, amplitude, decaySeconds].
 * decaySeconds <= 0 means "hold until release".
 */
function voice(out, { freq, start, dur, gain = 0.2, attack = 0.008, release = 0.25, partials = [[1, 1, 0]], detune = 0, vibrato = 0 }) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(dur * SR);
  const relStart = Math.max(0, dur - release);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= out.length) break;
    const t = i / SR;
    let env = t < attack ? t / attack : 1;
    if (t > relStart) env *= Math.max(0, (dur - t) / release);
    if (env <= 0) continue;
    const phase = 2 * Math.PI * freq * (t + (vibrato ? (vibrato / (2 * Math.PI * freq)) * Math.sin(2 * Math.PI * 5.2 * t) : 0));
    let v = 0;
    for (const [ratio, amp, dec] of partials) {
      const e = dec > 0 ? Math.exp(-t / dec) : 1;
      if (e < 0.0005) continue;
      v += amp * e * Math.sin(phase * ratio + detune * ratio);
    }
    out[idx] += v * env * gain;
  }
}

const BELL = [[1, 1, 1.5], [2.01, 0.42, 0.9], [3.02, 0.2, 0.55], [4.1, 0.09, 0.35]];
const BOX = [[1, 1, 1.1], [2, 0.3, 0.6], [3.01, 0.14, 0.4], [5.02, 0.05, 0.25]];
const PAD = [[1, 1, 0], [2, 0.22, 0], [3, 0.08, 0]];
const BASS = [[1, 1, 0], [2, 0.12, 0]];

function reverb(out, { decay = 0.32, mix = 0.22 } = {}) {
  const delays = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => Math.floor(d * SR));
  const wet = new Float32Array(out.length);
  for (const D of delays) {
    const comb = new Float32Array(out.length);
    for (let i = 0; i < out.length; i++) {
      const d = i - D;
      comb[i] = out[i] + (d >= 0 ? comb[d] * decay : 0);
    }
    for (let i = 0; i < out.length; i++) wet[i] += comb[i];
  }
  const k = mix / delays.length;
  for (let i = 0; i < out.length; i++) out[i] = out[i] * (1 - mix) + wet[i] * k;
}

function normalize(out, peak = 0.82) {
  let max = 0;
  for (let i = 0; i < out.length; i++) max = Math.max(max, Math.abs(out[i]));
  if (max < 1e-6) return;
  const k = peak / max;
  for (let i = 0; i < out.length; i++) out[i] *= k;
}

function fadeEdges(out, seconds = 0.06) {
  const n = Math.floor(seconds * SR);
  for (let i = 0; i < n && i < out.length; i++) {
    out[i] *= i / n;
    out[out.length - 1 - i] *= i / n;
  }
}

function writeWav(file, samples) {
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write('WAVE', 8);
  data.write('fmt ', 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); // PCM
  data.writeUInt16LE(1, 22); // mono
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.log(`  ${path.relative(ROOT, file)}  ${(data.length / 1024).toFixed(0)} KB`);
}

/* ------------------------------------------------------------------ */
/* 1. Background waltz — 8 bars of 3/4 at 84 BPM                        */
/* ------------------------------------------------------------------ */
function makeBackground() {
  const beat = 60 / 84;
  const bar = beat * 3;
  const bars = 8;
  const total = bar * bars + 1.2;
  const out = buf(total);

  const chords = [
    { root: 'C3', notes: ['C4', 'E4', 'G4'] },
    { root: 'A2', notes: ['A3', 'C4', 'E4'] },
    { root: 'F2', notes: ['F3', 'A3', 'C4'] },
    { root: 'G2', notes: ['G3', 'B3', 'D4'] },
    { root: 'C3', notes: ['C4', 'E4', 'G4'] },
    { root: 'A2', notes: ['A3', 'C4', 'E4'] },
    { root: 'D3', notes: ['D4', 'F4', 'A4'] },
    { root: 'G2', notes: ['G3', 'B3', 'D4'] },
  ];
  // A simple singable music-box line, one phrase per bar (3 beats each)
  const melody = [
    [['E5', 0.75], ['G5', 0.75], ['C6', 1.5]],
    [['B4', 0.75], ['E5', 0.75], ['A5', 1.5]],
    [['A4', 0.75], ['C5', 0.75], ['F5', 1.5]],
    [['B4', 0.75], ['D5', 0.75], ['G5', 1.5]],
    [['C5', 0.75], ['E5', 0.75], ['G5', 1.5]],
    [['E5', 0.75], ['A5', 0.75], ['E6', 1.5]],
    [['D5', 0.75], ['F5', 0.75], ['A5', 1.5]],
    [['D5', 0.75], ['G5', 0.75], ['B5', 1.5]],
  ];

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const ch = chords[b];
    // Bass on beat 1
    voice(out, { freq: N[ch.root], start: t0, dur: beat * 1.6, gain: 0.16, attack: 0.02, release: 0.5, partials: BASS });
    // Waltz chord on beats 2 and 3
    for (const off of [1, 2]) {
      ch.notes.forEach((n, i) => {
        voice(out, { freq: N[n], start: t0 + off * beat, dur: beat * 0.95, gain: 0.045, attack: 0.05, release: 0.3, partials: PAD, detune: i * 0.4 });
      });
    }
    // Soft pad underneath the whole bar
    ch.notes.forEach((n) => {
      voice(out, { freq: N[n] / 2, start: t0, dur: bar, gain: 0.028, attack: 0.5, release: 0.7, partials: PAD, vibrato: 0.6 });
    });
    // Music-box melody
    let mt = t0;
    for (const [note, beats] of melody[b]) {
      const d = beats * beat;
      voice(out, { freq: N[note], start: mt, dur: d * 1.9, gain: 0.15, attack: 0.004, release: 0.5, partials: BOX });
      voice(out, { freq: N[note] / 2, start: mt, dur: d * 1.5, gain: 0.035, attack: 0.01, release: 0.5, partials: BOX });
      mt += d;
    }
  }
  reverb(out, { decay: 0.34, mix: 0.26 });
  normalize(out, 0.78);
  fadeEdges(out, 0.08);
  return out;
}

/* ------------------------------------------------------------------ */
/* 2. Finale — "Happy Birthday" (public domain) in C, 3/4 at 112 BPM     */
/* ------------------------------------------------------------------ */
function makeFinale() {
  const beat = 60 / 112;
  const phrases = [
    [['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2]],
    [['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2]],
    [['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2]],
    [['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2]],
  ];
  const totalBeats = phrases.reduce((a, p) => a + p.reduce((x, [, b]) => x + b, 0), 0);
  const total = totalBeats * beat + 1.6;
  const out = buf(total);

  const harmony = [
    ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'],
    ['F3', 'A3', 'C4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['G3', 'B3', 'D4'],
  ];
  const bassLine = ['C3', 'C3', 'C3', 'C3', 'F2', 'F2', 'G2', 'G2'];

  let t = 0;
  let barIndex = 0;
  for (const phrase of phrases) {
    for (const [note, beats] of phrase) {
      const d = beats * beat;
      voice(out, { freq: N[note], start: t, dur: d * 1.7, gain: 0.17, attack: 0.004, release: 0.45, partials: BELL });
      voice(out, { freq: N[note] * 2, start: t, dur: d * 1.1, gain: 0.03, attack: 0.004, release: 0.3, partials: BOX });
      t += d;
    }
  }
  // Accompaniment: one bar (3 beats) at a time
  const barLen = beat * 3;
  const bars = Math.ceil(total / barLen);
  for (let b = 0; b < bars; b++) {
    const t0 = b * barLen;
    const ch = harmony[b % harmony.length];
    const bass = bassLine[b % bassLine.length];
    voice(out, { freq: N[bass], start: t0, dur: beat * 1.5, gain: 0.14, attack: 0.02, release: 0.4, partials: BASS });
    for (const off of [1, 2]) {
      ch.forEach((n, i) => {
        voice(out, { freq: N[n], start: t0 + off * beat, dur: beat * 0.9, gain: 0.05, attack: 0.04, release: 0.28, partials: PAD, detune: i * 0.5 });
      });
    }
    ch.forEach((n) => {
      voice(out, { freq: N[n] / 2, start: t0, dur: barLen, gain: 0.026, attack: 0.4, release: 0.6, partials: PAD, vibrato: 0.7 });
    });
  }
  reverb(out, { decay: 0.36, mix: 0.28 });
  normalize(out, 0.8);
  fadeEdges(out, 0.08);
  return out;
}

/* ------------------------------------------------------------------ */
/* 3-6. Sound effects                                                   */
/* ------------------------------------------------------------------ */
function makePaperUnfold() {
  const dur = 1.15;
  const out = buf(dur);
  const rand = rng(7);
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const env = Math.sin(Math.min(1, t / dur) * Math.PI) ** 1.4;
    const n = rand() * 2 - 1;
    lp += (n - lp) * 0.16; // one-pole lowpass = soft rustle
    const sweep = 0.5 + 0.5 * Math.sin(t * 9);
    out[i] = lp * env * (0.55 + 0.45 * sweep);
  }
  normalize(out, 0.5);
  fadeEdges(out, 0.04);
  return out;
}

function makeMagicalChime() {
  const dur = 2.6;
  const out = buf(dur);
  const notes = ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'];
  notes.forEach((n, i) => {
    const t0 = i * 0.11;
    voice(out, { freq: N[n], start: t0, dur: dur - t0, gain: 0.16, attack: 0.003, release: 0.9, partials: BELL });
    voice(out, { freq: N[n] * 2, start: t0, dur: 0.9, gain: 0.03, attack: 0.003, release: 0.5, partials: BOX });
  });
  reverb(out, { decay: 0.4, mix: 0.3 });
  normalize(out, 0.62);
  fadeEdges(out, 0.03);
  return out;
}

function makeFireworks() {
  const dur = 2.2;
  const out = buf(dur);
  const rand = rng(21);
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    // rising whoosh then a soft crackle
    const whoosh = Math.sin(Math.min(1, t / 0.55) * Math.PI) * 0.5;
    const n = rand() * 2 - 1;
    lp += (n - lp) * 0.3;
    const crackle = t > 0.5 ? (rand() > 0.985 ? (rand() * 2 - 1) * 0.7 : 0) * Math.exp(-(t - 0.5) * 2.2) : 0;
    out[i] = lp * whoosh + crackle;
  }
  normalize(out, 0.55);
  fadeEdges(out, 0.03);
  return out;
}

function makeSparkle() {
  const dur = 1.3;
  const out = buf(dur);
  const rand = rng(33);
  const notes = ['C6', 'E6', 'G6', 'A6', 'C6'];
  notes.forEach((n, i) => {
    const t0 = i * 0.07 + rand() * 0.03;
    voice(out, { freq: N[n], start: t0, dur: dur - t0, gain: 0.11, attack: 0.002, release: 0.5, partials: BELL });
  });
  reverb(out, { decay: 0.3, mix: 0.22 });
  normalize(out, 0.5);
  fadeEdges(out, 0.02);
  return out;
}

/* ------------------------------------------------------------------ */
const jobs = [
  ['public/assets/music/background.wav', makeBackground],
  ['public/assets/music/birthday-finale.wav', makeFinale],
  ['public/assets/sounds/paper-unfold.wav', makePaperUnfold],
  ['public/assets/sounds/magical-chime.wav', makeMagicalChime],
  ['public/assets/sounds/fireworks.wav', makeFireworks],
  ['public/assets/sounds/sparkle.wav', makeSparkle],
];

console.log('Generating bundled audio (22050 Hz mono WAV):');
for (const [rel, fn] of jobs) {
  writeWav(path.join(ROOT, rel), fn());
}
console.log('Done.');
