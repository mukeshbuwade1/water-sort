import { setAudioModeAsync } from 'expo-audio';

import { AUDIO_MODE } from '@/audio/constants';
import { warnOnce } from '@/audio/warn-once';

let isAudioReady = false;
let configuring: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** True once the audio mode call has settled, whether it worked or not. */
export function getIsAudioReady(): boolean {
  return isAudioReady;
}

export function subscribeAudioReady(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function markAudioReady(): void {
  isAudioReady = true;
  for (const listener of [...listeners]) {
    listener();
  }
}

async function applyAudioMode(): Promise<void> {
  try {
    await setAudioModeAsync(AUDIO_MODE);
  } catch (error: unknown) {
    warnOnce(
      'audioMode',
      'Could not set the audio mode; game audio may ignore the silent switch',
      error,
    );
  } finally {
    markAudioReady();
  }
}

/**
 * Sets the app's audio mode the first time it is called, and only then; later calls return the
 * same promise. It never rejects, and marks audio ready once the call has settled.
 */
export function configureAudioMode(): Promise<void> {
  configuring ??= applyAudioMode();
  return configuring;
}
