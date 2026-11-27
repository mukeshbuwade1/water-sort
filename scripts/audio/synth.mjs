/**
 * Synthesis building blocks for `scripts/generate-audio.mjs`: pure maths on mono Float32Array
 * sample buffers at 44100 Hz. Nothing here reads the clock, the environment or Math.random; noise
 * comes from the seeded PRNG below, so the same code always renders the same samples.
 */

export const SAMPLE_RATE = 44100;

const TWO_PI = 2 * Math.PI;

/** Semitones from A in the same octave, for `noteFrequency`. */
const NOTE_OFFSETS = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
const ACCIDENTALS = { '': 0, '#': 1, b: -1 };

/**
 * A small seeded PRNG (mulberry32). It returns a function that gives the same sequence of numbers
 * in [0, 1) for the same seed, every run.
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A silent buffer this many seconds long. */
export function createBuffer(seconds) {
  return new Float32Array(Math.round(seconds * SAMPLE_RATE));
}

/** A note name such as `C5`, `F#4` or `Bb3` as a frequency in Hz, with A4 at 440 Hz. */
export function noteFrequency(name) {
  const match = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (match === null) {
    throw new Error(`Unknown note name: ${name}`);
  }
  const [, letter, accidental = '', octave] = match;
  const semitones = NOTE_OFFSETS[letter] + ACCIDENTALS[accidental] + 12 * (Number(octave) - 4);
  return 440 * 2 ** (semitones / 12);
}

/** 0 at x = 0 rising smoothly to 1 at x = 1. */
function raisedCosine(x) {
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

/**
 * The gain at sample `i` of a sound `length` samples long: a linear attack, an exponential decay
 * (time constant `decay` seconds; Infinity holds) and a linear release to silence at the end.
 */
function envelopeAt(i, length, { attack, decay, release }) {
  const t = i / SAMPLE_RATE;
  const remaining = (length - i) / SAMPLE_RATE;
  const attackGain = t < attack ? t / attack : 1;
  const releaseGain = remaining < release ? remaining / release : 1;
  return attackGain * Math.exp(-t / decay) * releaseGain;
}

/**
 * Where sample `index` lands in a buffer `length` long. A circular sound wraps past the end back to
 * the start; any other sound stops there (-1).
 */
function targetIndex(index, length, wrap) {
  if (wrap) {
    return index % length;
  }
  return index < length ? index : -1;
}

function partialSum(phase, partials) {
  let value = 0;
  for (const [ratio, gain] of partials) {
    value += gain * Math.sin(phase * ratio);
  }
  return value;
}

const VOICE_DEFAULTS = {
  /** Seconds from the start of the buffer. */
  start: 0,
  /** Seconds, release included. */
  duration: 0.1,
  /** Hz at the start. */
  freq: 440,
  /** Hz at the end, reached by an exponential sweep; null holds the pitch. */
  freqEnd: null,
  amp: 1,
  attack: 0.002,
  decay: Infinity,
  release: 0.01,
  /** `[frequency ratio, gain]` pairs added on one phase, so a sweep moves them together. */
  partials: [[1, 1]],
  /** Mix any part past the end back into the start (for a seamless loop). */
  wrap: false,
};

/** Mixes one pitched note (sines with partials, a pitch sweep and an envelope) into `out`. */
export function addVoice(out, options) {
  const voice = { ...VOICE_DEFAULTS, ...options };
  const first = Math.round(voice.start * SAMPLE_RATE);
  const length = Math.round(voice.duration * SAMPLE_RATE);
  const sweep = voice.freqEnd === null ? 1 : voice.freqEnd / voice.freq;
  let phase = 0;
  for (let i = 0; i < length; i += 1) {
    const index = targetIndex(first + i, out.length, voice.wrap);
    if (index === -1) {
      return;
    }
    out[index] += voice.amp * envelopeAt(i, length, voice) * partialSum(phase, voice.partials);
    phase += (TWO_PI * voice.freq * sweep ** (i / length)) / SAMPLE_RATE;
  }
}

/** The one-pole filter coefficient for a cutoff in Hz. */
function onePoleAlpha(cutoff) {
  return 1 - Math.exp((-TWO_PI * cutoff) / SAMPLE_RATE);
}

const NOISE_DEFAULTS = {
  start: 0,
  duration: 0.1,
  amp: 1,
  attack: 0.002,
  decay: Infinity,
  release: 0.01,
  /** One-pole low-pass cutoff in Hz; null passes everything. */
  lowpass: null,
  /** One-pole high-pass cutoff in Hz; null passes everything. */
  highpass: null,
  wrap: false,
  /** A `createRandom` generator; required. */
  random: null,
};

/** Mixes a burst of filtered seeded noise, with an envelope, into `out`. */
export function addNoise(out, options) {
  const noise = { ...NOISE_DEFAULTS, ...options };
  const first = Math.round(noise.start * SAMPLE_RATE);
  const length = Math.round(noise.duration * SAMPLE_RATE);
  const lowAlpha = noise.lowpass === null ? 1 : onePoleAlpha(noise.lowpass);
  const highAlpha = noise.highpass === null ? 0 : onePoleAlpha(noise.highpass);
  let low = 0;
  let slow = 0;
  for (let i = 0; i < length; i += 1) {
    const index = targetIndex(first + i, out.length, noise.wrap);
    if (index === -1) {
      return;
    }
    low += lowAlpha * (noise.random() * 2 - 1 - low);
    slow += highAlpha * (low - slow);
    out[index] += noise.amp * envelopeAt(i, length, noise) * (low - slow);
  }
}

/** Fades the first `fadeIn` and last `fadeOut` seconds, so the first and last samples are 0. */
export function fadeEdges(out, { fadeIn, fadeOut }) {
  const inLength = Math.min(out.length, Math.max(1, Math.round(fadeIn * SAMPLE_RATE)));
  const outLength = Math.min(out.length, Math.max(1, Math.round(fadeOut * SAMPLE_RATE)));
  for (let i = 0; i < inLength; i += 1) {
    out[i] *= raisedCosine(i / inLength);
  }
  for (let i = 0; i < outLength; i += 1) {
    out[out.length - 1 - i] *= raisedCosine(i / outLength);
  }
}

/** The largest absolute sample value; NaN if any sample is NaN. */
export function peakOf(samples) {
  let peak = 0;
  for (const sample of samples) {
    if (Number.isNaN(sample)) {
      return NaN;
    }
    peak = Math.max(peak, Math.abs(sample));
  }
  return peak;
}

/** Scales `out` in place so its peak is exactly `peak`, and returns it. */
export function normalize(out, peak) {
  const current = peakOf(out);
  if (current > 0) {
    const scale = peak / current;
    for (let i = 0; i < out.length; i += 1) {
      out[i] *= scale;
    }
  }
  return out;
}
