/**
 * The background music loop: 12 bars of 4/4 at 120 BPM (exactly 24 s) in C major, three passes
 * of I–V–vi–IV. A marimba-like lead plays a pentatonic melody that changes on the third pass, over
 * a warm bass, a soft pad, a sine kick and a seeded-noise shaker.
 *
 * Every note is mixed circularly: any tail that runs past the end is added back into the start, so
 * the last sample flows into the first and the file loops with no gap, click or fade.
 */
import {
  addNoise,
  addVoice,
  createRandom,
  noteFrequency as note,
  normalize,
  SAMPLE_RATE,
} from './synth.mjs';

export const MUSIC_TEMPO = { bpm: 120, beatsPerBar: 4, bars: 12 };

/** Highest sample value in the file; the app plays it at a low player volume on top of that. */
const MUSIC_PEAK = 0.65;

const BEAT = 60 / MUSIC_TEMPO.bpm;
const BAR = BEAT * MUSIC_TEMPO.beatsPerBar;
/** The melody and shaker move in eighth notes. */
const STEP = BEAT / 2;

/** I–V–vi–IV: the bass's root and fifth, and the pad's close voicing. */
const PROGRESSION = [
  { bass: ['C2', 'G2'], pad: ['C4', 'E4', 'G4'] },
  { bass: ['G2', 'D3'], pad: ['B3', 'D4', 'G4'] },
  { bass: ['A2', 'E3'], pad: ['C4', 'E4', 'A4'] },
  { bass: ['F2', 'C3'], pad: ['C4', 'F4', 'A4'] },
];

/** One bar of melody per chord, as `[eighth-note step, note, length in steps]`. */
const MELODY_MAIN = [
  [
    [0, 'E5', 2],
    [2, 'G5', 2],
    [4, 'A5', 1],
    [5, 'G5', 1],
    [6, 'E5', 2],
  ],
  [
    [0, 'D5', 2],
    [2, 'G5', 2],
    [4, 'D5', 1],
    [5, 'E5', 1],
    [6, 'D5', 2],
  ],
  [
    [0, 'C5', 2],
    [2, 'E5', 2],
    [4, 'A5', 2],
    [6, 'G5', 2],
  ],
  [
    [0, 'A5', 2],
    [2, 'G5', 1],
    [3, 'E5', 1],
    [4, 'C5', 4],
  ],
];

/** The third pass: livelier at first, then settling, with a rest before the loop point. */
const MELODY_VARIATION = [
  [
    [0, 'G5', 1],
    [1, 'A5', 1],
    [2, 'C6', 2],
    [4, 'A5', 1],
    [5, 'G5', 1],
    [6, 'E5', 2],
  ],
  [
    [0, 'D5', 1],
    [1, 'E5', 1],
    [2, 'G5', 2],
    [4, 'A5', 2],
    [6, 'G5', 2],
  ],
  [
    [0, 'E5', 2],
    [2, 'C5', 1],
    [3, 'D5', 1],
    [4, 'E5', 2],
    [6, 'A4', 2],
  ],
  [
    [0, 'C5', 2],
    [2, 'D5', 2],
    [4, 'C5', 2],
  ],
];

const MARIMBA = [
  [1, 1],
  [3.9, 0.12],
  [9.8, 0.02],
];
const WARM = [
  [1, 1],
  [2, 0.35],
  [3, 0.12],
];
const PAD = [
  [1, 1],
  [2, 0.08],
];

/** The loop's length in samples: bars × beatsPerBar × 60 / bpm × 44100. */
export function musicLength({ bpm, beatsPerBar, bars }) {
  return (bars * beatsPerBar * 60 * SAMPLE_RATE) / bpm;
}

function addBar(out, { bar, chord, melody, random }) {
  const barStart = bar * BAR;
  chord.bass.forEach((name, half) => {
    addVoice(out, {
      start: barStart + half * 2 * BEAT,
      duration: 1.9 * BEAT,
      freq: note(name),
      amp: 0.45,
      attack: 0.012,
      decay: 0.5,
      release: 0.12,
      partials: WARM,
      wrap: true,
    });
  });
  for (const name of chord.pad) {
    for (const [detune, amp] of [
      [1, 0.07],
      [1.003, 0.04],
    ]) {
      const pad = { attack: 0.25, release: 0.4, partials: PAD, wrap: true };
      addVoice(out, {
        ...pad,
        start: barStart,
        duration: BAR + 0.3,
        freq: note(name) * detune,
        amp,
      });
    }
  }
  for (const [step, name, length] of melody) {
    addVoice(out, {
      start: barStart + step * STEP,
      duration: length * STEP + 0.35,
      freq: note(name),
      amp: 0.28,
      attack: 0.004,
      decay: 0.28,
      release: 0.1,
      partials: MARIMBA,
      wrap: true,
    });
  }
  addPercussion(out, { barStart, random });
}

/** A soft sine kick on beats 1 and 3, and a shaker on every eighth note, louder off the beat. */
function addPercussion(out, { barStart, random }) {
  for (let beat = 0; beat < MUSIC_TEMPO.beatsPerBar; beat += 2) {
    addVoice(out, {
      start: barStart + beat * BEAT,
      duration: 0.2,
      freq: 110,
      freqEnd: 45,
      amp: 0.5,
      attack: 0.003,
      decay: 0.07,
      release: 0.03,
      wrap: true,
    });
  }
  for (let step = 0; step < 2 * MUSIC_TEMPO.beatsPerBar; step += 1) {
    addNoise(out, {
      start: barStart + step * STEP,
      duration: 0.06,
      amp: step % 2 === 1 ? 0.12 : 0.06,
      attack: 0.004,
      decay: 0.018,
      release: 0.02,
      highpass: 5000,
      wrap: true,
      random,
    });
  }
}

/** Renders the whole loop, circularly, normalised to `MUSIC_PEAK`. */
export function renderMusic() {
  const out = new Float32Array(musicLength(MUSIC_TEMPO));
  const random = createRandom(0x0c0ffee5);
  for (let bar = 0; bar < MUSIC_TEMPO.bars; bar += 1) {
    const chordIndex = bar % PROGRESSION.length;
    const isThirdPass = bar >= 2 * PROGRESSION.length;
    const melody = (isThirdPass ? MELODY_VARIATION : MELODY_MAIN)[chordIndex];
    addBar(out, { bar, chord: PROGRESSION[chordIndex], melody, random });
  }
  return normalize(out, MUSIC_PEAK);
}
