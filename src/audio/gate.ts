type EffectGateInput = {
  /** The stored player document has loaded. */
  isPlayerReady: boolean;
  /** The Sound setting. */
  sound: boolean;
  /** The audio mode has been set (or failed to be). */
  isAudioReady: boolean;
};

type MusicGateInput = {
  isPlayerReady: boolean;
  /** The Music setting. */
  music: boolean;
  /** The app is in the foreground. */
  isAppActive: boolean;
  isAudioReady: boolean;
};

/** An effect may play only once settings have loaded, Sound is on and the audio mode is set. */
export function canPlayEffect({ isPlayerReady, sound, isAudioReady }: EffectGateInput): boolean {
  return isPlayerReady && sound && isAudioReady;
}

/**
 * Music plays only once settings have loaded, while Music is on, the app is in the foreground and
 * the audio mode is set.
 */
export function shouldPlayMusic({
  isPlayerReady,
  music,
  isAppActive,
  isAudioReady,
}: MusicGateInput): boolean {
  return isPlayerReady && music && isAppActive && isAudioReady;
}
