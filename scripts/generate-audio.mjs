#!/usr/bin/env node

/**
 * Generates the game's audio files in `assets/audio/`:
 *
 *   tap.m4a       a soft pop when a game button (PillButton or RoundIconButton) is pressed
 *   select.m4a    a rising "bloop" when a bottle lifts, and on a level reset
 *   pour.m4a      a liquid glug as long as a pour, also played on Undo and Add Bottle
 *   invalid.m4a   a soft low buzz when a bottle cannot take the pour
 *   complete.m4a  a bright chime when a pour fills a bottle with one colour
 *   win.m4a       a short fanfare when COMPLETED! appears
 *   fail.m4a      a gentle falling phrase when FAILED! appears
 *   coin.m4a      a coin pickup when a win's coin reward shows
 *   music.m4a     a calm 24-second background loop (12 bars at 120 BPM) that repeats seamlessly
 *
 * Every sound is original: synthesized from scratch by this script and its helpers in
 * `scripts/audio/`, with no downloaded, sampled or third-party audio. The files are therefore free
 * to use in this project.
 *
 * To regenerate, run `node scripts/generate-audio.mjs` from the repo root on macOS. It needs
 * `/usr/bin/afconvert`, which ships with macOS, to encode AAC. It uses only Node built-ins, reads
 * no input and makes no network requests; noise comes from a seeded PRNG, so each run renders the
 * same samples.
 *
 * The output overwrites `assets/audio/*.m4a`. Commit the new files together with any change to
 * this script or its helpers.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { checkEffect, checkMusic, MAX_PEAK } from './audio/checks.mjs';
import {
  renderCoin,
  renderComplete,
  renderFail,
  renderInvalid,
  renderPour,
  renderSelect,
  renderTap,
  renderWin,
} from './audio/effects.mjs';
import { musicLength, MUSIC_TEMPO, renderMusic } from './audio/music.mjs';
import { SAMPLE_RATE } from './audio/synth.mjs';
import { encodeWav } from './audio/wav.mjs';

const AFCONVERT = '/usr/bin/afconvert';
const OUTPUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'assets',
  'audio',
);

/** All nine files together may take at most this many bytes. */
const SIZE_BUDGET_BYTES = 1_500_000;
const EFFECT_BITRATE = 96000;
const MUSIC_BITRATE = 128000;

const EFFECT_CLIPS = [
  { name: 'tap', render: renderTap, peakLimit: MAX_PEAK },
  { name: 'select', render: renderSelect, peakLimit: MAX_PEAK },
  { name: 'pour', render: renderPour, peakLimit: MAX_PEAK },
  { name: 'invalid', render: renderInvalid, peakLimit: 0.5 },
  { name: 'complete', render: renderComplete, peakLimit: MAX_PEAK },
  { name: 'win', render: renderWin, peakLimit: MAX_PEAK },
  { name: 'fail', render: renderFail, peakLimit: MAX_PEAK },
  { name: 'coin', render: renderCoin, peakLimit: MAX_PEAK },
];

/** Stops at once, before anything is written, unless macOS's afconvert is available. */
function assertCanConvert() {
  if (process.platform !== 'darwin' || !fs.existsSync(AFCONVERT)) {
    console.error(`generate-audio needs macOS's ${AFCONVERT} to encode AAC; run it on a Mac.`);
    process.exit(1);
  }
}

/** Renders and checks every clip in memory; throws, naming the clip, if any check fails. */
function renderClips() {
  const effects = EFFECT_CLIPS.map(({ name, render, peakLimit }) => {
    const samples = render();
    checkEffect(name, samples, { peakLimit });
    return { name, samples, bitrate: EFFECT_BITRATE };
  });
  const music = renderMusic();
  checkMusic('music', music, { peakLimit: 0.7, expectedLength: musicLength(MUSIC_TEMPO) });
  return [...effects, { name: 'music', samples: music, bitrate: MUSIC_BITRATE }];
}

/** Writes each clip as a WAV in a fresh temporary folder and encodes it to `assets/audio`. */
function convertClips(clips) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'water-sort-audio-'));
  try {
    for (const { name, samples, bitrate } of clips) {
      const wav = path.join(tempDir, `${name}.wav`);
      const m4a = path.join(OUTPUT_DIR, `${name}.m4a`);
      fs.writeFileSync(wav, encodeWav(samples, SAMPLE_RATE));
      execFileSync(AFCONVERT, ['-f', 'm4af', '-d', 'aac', '-b', String(bitrate), wav, m4a]);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

/** Prints each file's size and the total; returns false if the total is over budget. */
function reportSizes(clips) {
  let total = 0;
  for (const { name } of clips) {
    const { size } = fs.statSync(path.join(OUTPUT_DIR, `${name}.m4a`));
    total += size;
    console.log(`${`${name}.m4a`.padEnd(14)} ${size.toLocaleString('en-US').padStart(9)} bytes`);
  }
  console.log(`${'total'.padEnd(14)} ${total.toLocaleString('en-US').padStart(9)} bytes`);
  if (total > SIZE_BUDGET_BYTES) {
    console.error(
      `The audio files are over the ${SIZE_BUDGET_BYTES.toLocaleString('en-US')}-byte budget.`,
    );
    return false;
  }
  return true;
}

function main() {
  assertCanConvert();
  const clips = renderClips();
  convertClips(clips);
  if (!reportSizes(clips)) {
    process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
