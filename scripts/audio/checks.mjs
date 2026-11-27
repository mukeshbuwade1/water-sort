/**
 * Checks every rendered clip before it is converted. Each check throws an Error naming the clip, so
 * a bad render stops the script before it writes anything.
 */
import { peakOf, SAMPLE_RATE } from './synth.mjs';

/** About -1 dBFS: no clip may peak above this. */
export const MAX_PEAK = 0.89;

/** An effect must reach `ONSET_LEVEL` within its first 10 ms: no leading silence. */
const ONSET_WINDOW = 441;
const ONSET_LEVEL = 0.05;
/** An effect's first and last samples must be this quiet, so it starts and ends without a click. */
const MAX_FIRST_SAMPLE = 0.01;
const MAX_LAST_SAMPLE = 0.001;

/** The loop's last sample must flow into its first. */
const MAX_LOOP_STEP = 0.02;
const MIN_MUSIC_SECONDS = 20;
const MAX_MUSIC_SECONDS = 30;

function fail(name, problem) {
  throw new Error(`Audio check failed for "${name}": ${problem}`);
}

function checkPeak(name, samples, peakLimit) {
  const peak = peakOf(samples);
  if (Number.isNaN(peak)) {
    fail(name, 'it contains NaN samples');
  }
  if (peak > Math.min(peakLimit, MAX_PEAK)) {
    fail(name, `its peak ${peak.toFixed(4)} is over ${Math.min(peakLimit, MAX_PEAK)}`);
  }
}

/** Peak, a prompt start, and silent first and last samples. */
export function checkEffect(name, samples, { peakLimit }) {
  checkPeak(name, samples, peakLimit);
  const onset = samples.subarray(0, ONSET_WINDOW).some((sample) => Math.abs(sample) >= ONSET_LEVEL);
  if (!onset) {
    fail(name, `no sample reaches ${ONSET_LEVEL} in the first ${ONSET_WINDOW} samples`);
  }
  if (Math.abs(samples[0]) > MAX_FIRST_SAMPLE) {
    fail(name, `its first sample ${samples[0].toFixed(4)} is over ${MAX_FIRST_SAMPLE}`);
  }
  const last = samples[samples.length - 1];
  if (Math.abs(last) > MAX_LAST_SAMPLE) {
    fail(name, `its last sample ${last.toFixed(4)} is over ${MAX_LAST_SAMPLE}`);
  }
}

/** Peak, a whole-bar length of 20 to 30 seconds, and a seamless loop point. */
export function checkMusic(name, samples, { peakLimit, expectedLength }) {
  checkPeak(name, samples, peakLimit);
  if (!Number.isInteger(expectedLength) || samples.length !== expectedLength) {
    fail(name, `its length ${samples.length} is not the whole-bar length ${expectedLength}`);
  }
  const seconds = samples.length / SAMPLE_RATE;
  if (seconds < MIN_MUSIC_SECONDS || seconds > MAX_MUSIC_SECONDS) {
    fail(name, `its length ${seconds} s is outside ${MIN_MUSIC_SECONDS} to ${MAX_MUSIC_SECONDS} s`);
  }
  const loopStep = Math.abs(samples[samples.length - 1] - samples[0]);
  if (loopStep > MAX_LOOP_STEP) {
    fail(name, `its loop point jumps by ${loopStep.toFixed(4)}, over ${MAX_LOOP_STEP}`);
  }
}
