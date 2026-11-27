/**
 * The eight game sound effects, one render function each (see Table D of the game-audio spec).
 * Each returns a mono Float32Array at 44100 Hz that starts at once, fades in and out without a
 * click, and is normalised to its own peak so the effects sit at balanced levels.
 */
import {
  addNoise,
  addVoice,
  createBuffer,
  createRandom,
  fadeEdges,
  noteFrequency as note,
  normalize,
} from './synth.mjs';

/** Every effect fades in over 1 ms and out over its last 4 ms, so its edges are silent. */
const EDGE_FADE = { fadeIn: 0.001, fadeOut: 0.004 };

function finish(out, peak) {
  fadeEdges(out, EDGE_FADE);
  return normalize(out, peak);
}

/** A soft, short pop for button presses: a falling 1.7 kHz sine blip. */
export function renderTap() {
  const out = createBuffer(0.07);
  addVoice(out, {
    duration: 0.07,
    freq: 1700,
    freqEnd: 1200,
    attack: 0.002,
    decay: 0.014,
    release: 0.01,
    partials: [
      [1, 1],
      [2, 0.12],
    ],
  });
  return finish(out, 0.5);
}

/** A light rising "bloop" for lifting a bottle: a 500 to 900 Hz sweep. */
export function renderSelect() {
  const out = createBuffer(0.16);
  addVoice(out, {
    duration: 0.16,
    freq: 500,
    freqEnd: 900,
    attack: 0.004,
    decay: 0.07,
    release: 0.03,
    partials: [
      [1, 1],
      [2, 0.08],
    ],
  });
  return finish(out, 0.6);
}

/**
 * A liquid glug as long as the pour: five rising bubble chirps between 250 and 700 Hz, their timing
 * and pitch varied by a seeded PRNG, over a faint low-passed noise bed that fades out.
 */
export function renderPour() {
  const duration = 0.62;
  const random = createRandom(0x5eed_0b0b);
  const out = createBuffer(duration);
  addNoise(out, {
    duration,
    amp: 0.5,
    attack: 0.03,
    decay: 0.35,
    release: 0.14,
    lowpass: 500,
    random,
  });
  for (let bubble = 0; bubble < 5; bubble += 1) {
    // The first bubble lands at once, so the glug starts with the pour.
    const jitter = bubble === 0 ? 0 : random() * 0.03;
    const freq = 260 + bubble * 55 + random() * 50;
    addVoice(out, {
      start: 0.002 + bubble * 0.1 + jitter,
      duration: 0.07,
      freq,
      freqEnd: Math.min(freq * 1.6, 700),
      amp: 0.8 + random() * 0.2,
      attack: 0.003,
      decay: 0.025,
      release: 0.015,
    });
  }
  return finish(out, 0.7);
}

/** A soft, low buzz for a move that is not allowed: two close tones near 130 Hz, quieter than the rest. */
export function renderInvalid() {
  const duration = 0.25;
  const out = createBuffer(duration);
  const buzz = [
    [1, 1],
    [2, 0.5],
    [3, 0.32],
    [4, 0.18],
    [5, 0.1],
  ];
  for (const [freq, amp] of [
    [130, 1],
    [123.5, 0.6],
  ]) {
    addVoice(out, {
      duration,
      freq,
      amp,
      attack: 0.006,
      decay: 0.3,
      release: 0.08,
      partials: buzz,
    });
  }
  return finish(out, 0.45);
}

/** A bright chime for a completed bottle: a C6 E6 G6 bell arpeggio that rings out. */
export function renderComplete() {
  const duration = 0.6;
  const out = createBuffer(duration);
  const bell = [
    [1, 1],
    [2.76, 0.22],
    [5.4, 0.06],
  ];
  for (const [name, start] of [
    ['C6', 0],
    ['E6', 0.07],
    ['G6', 0.14],
  ]) {
    addVoice(out, {
      start,
      duration: duration - start,
      freq: note(name),
      amp: 0.8,
      attack: 0.002,
      decay: 0.16,
      release: 0.08,
      partials: bell,
    });
  }
  return finish(out, 0.7);
}

const BRASS = [
  [1, 1],
  [2, 0.45],
  [3, 0.28],
  [4, 0.14],
  [5, 0.08],
  [6, 0.04],
];

/** A short, cheerful fanfare for a win: a C5 E5 G5 C6 arpeggio, then a held C major chord. */
export function renderWin() {
  const duration = 1.6;
  const chordStart = 0.42;
  const out = createBuffer(duration);
  ['C5', 'E5', 'G5', 'C6'].forEach((name, step) => {
    addVoice(out, {
      start: step * 0.1,
      duration: 0.16,
      freq: note(name),
      attack: 0.004,
      decay: 0.2,
      release: 0.05,
      partials: BRASS,
    });
  });
  for (const name of ['C5', 'E5', 'G5', 'C6']) {
    addVoice(out, {
      start: chordStart,
      duration: duration - chordStart,
      freq: note(name),
      amp: 0.5,
      attack: 0.02,
      decay: 0.9,
      release: 0.35,
      partials: BRASS,
    });
  }
  return finish(out, 0.8);
}

/** A gentle falling phrase for a failed level: G4 F4 E4, then a long C4 that sags a little. */
export function renderFail() {
  const duration = 1.2;
  const out = createBuffer(duration);
  const soft = [
    [1, 1],
    [2, 0.15],
    [3, 0.08],
  ];
  for (const [name, start] of [
    ['G4', 0],
    ['F4', 0.22],
    ['E4', 0.44],
  ]) {
    addVoice(out, {
      start,
      duration: 0.26,
      freq: note(name),
      attack: 0.01,
      decay: 0.25,
      release: 0.06,
      partials: soft,
    });
  }
  const lastStart = 0.66;
  addVoice(out, {
    start: lastStart,
    duration: duration - lastStart,
    freq: note('C4'),
    freqEnd: note('C4') * 0.985,
    attack: 0.01,
    decay: 0.35,
    release: 0.2,
    partials: soft,
  });
  return finish(out, 0.6);
}

/** A classic coin pickup: a quick B5, then a ringing E6. */
export function renderCoin() {
  const duration = 0.35;
  const out = createBuffer(duration);
  const square = [
    [1, 1],
    [3, 0.28],
    [5, 0.12],
  ];
  addVoice(out, {
    duration: 0.075,
    freq: note('B5'),
    amp: 0.8,
    attack: 0.002,
    release: 0.01,
    partials: square,
  });
  addVoice(out, {
    start: 0.07,
    duration: duration - 0.07,
    freq: note('E6'),
    attack: 0.002,
    decay: 0.11,
    release: 0.06,
    partials: square,
  });
  return finish(out, 0.7);
}
