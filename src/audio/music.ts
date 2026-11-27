import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import { MUSIC_VOLUME } from '@/audio/constants';
import { MUSIC_SOURCE } from '@/audio/sources';
import { warnOnce } from '@/audio/warn-once';

/** The one music player, created the first time music should play and never released. */
let musicPlayer: AudioPlayer | null = null;
/** Creation is tried once per app session; a failure keeps music off for the session. */
let hasTriedCreating = false;

function createMusicPlayer(): AudioPlayer | null {
  try {
    const player = createAudioPlayer(MUSIC_SOURCE);
    try {
      player.loop = true;
      player.volume = MUSIC_VOLUME;
    } catch (error: unknown) {
      warnOnce('music', 'Could not set up the music player', error);
    }
    return player;
  } catch (error: unknown) {
    warnOnce('music', 'Could not load the music; it will stay off', error);
    return null;
  }
}

function getMusicPlayer(): AudioPlayer | null {
  if (!hasTriedCreating) {
    hasTriedCreating = true;
    musicPlayer = createMusicPlayer();
  }
  return musicPlayer;
}

/**
 * Plays or pauses the looping background music. The player is created on the first `true`; a
 * pause before that does nothing. Playing again resumes from where it paused. It never throws.
 */
export function setMusicPlaying(shouldPlay: boolean): void {
  const player = shouldPlay ? getMusicPlayer() : musicPlayer;
  if (player === null) {
    return;
  }
  try {
    if (shouldPlay) {
      player.play();
    } else {
      player.pause();
    }
  } catch (error: unknown) {
    warnOnce('music', `Could not ${shouldPlay ? 'play' : 'pause'} the music`, error);
  }
}
