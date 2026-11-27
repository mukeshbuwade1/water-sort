import { type AudioMode } from 'expo-audio';

/**
 * Player volume of the background music (0 to 1). The file itself peaks at 0.7 or lower, so the
 * music sits well under the effects.
 */
export const MUSIC_VOLUME = 0.35;

/** Player volume of every effect; their relative levels are balanced in the files. */
export const EFFECT_VOLUME = 1;

/**
 * The app's audio session, set once per session. On iOS this selects the `.ambient` category: the
 * silent switch mutes the game, and its audio mixes with other apps' instead of stopping them. On
 * Android, silent or vibrate ringer mode suppresses playback and no audio focus is requested. No
 * audio plays in the background.
 */
export const AUDIO_MODE = {
  playsInSilentMode: false,
  interruptionMode: 'mixWithOthers',
  shouldPlayInBackground: false,
} as const satisfies Partial<AudioMode>;
