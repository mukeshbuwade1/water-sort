import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import { getIsAudioReady } from '@/audio/audio-mode';
import { EFFECT_VOLUME } from '@/audio/constants';
import { canPlayEffect } from '@/audio/gate';
import { EFFECT_SOURCES, SOUND_KINDS, type SoundKind } from '@/audio/sources';
import { warnOnce } from '@/audio/warn-once';
import { getIsPlayerReady, getPlayerSnapshot } from '@/player/store';

/** One player per effect, created once per app session and never released. */
const players = new Map<SoundKind, AudioPlayer>();
let hasLoaded = false;

function loadEffect(kind: SoundKind): void {
  try {
    const player = createAudioPlayer(EFFECT_SOURCES[kind]);
    players.set(kind, player);
    player.volume = EFFECT_VOLUME;
  } catch (error: unknown) {
    warnOnce(kind, `Could not load the "${kind}" sound; it will stay silent`, error);
  }
}

/**
 * Creates the eight effect players, once per app session: later calls do nothing. A kind whose
 * player cannot be created stays silent; the others still load.
 */
export function loadSoundEffects(): void {
  if (hasLoaded) {
    return;
  }
  hasLoaded = true;
  for (const kind of SOUND_KINDS) {
    loadEffect(kind);
  }
}

/**
 * Rewinds the player, then plays it once the rewind has settled (even if it failed). On iOS the
 * native seek runs asynchronously, so a `play()` sent alongside it reaches a clip that has already
 * ended first, finishes at once, and every other repeat stays silent. The chain never rejects.
 */
function rewindAndPlay(kind: SoundKind, player: AudioPlayer): void {
  player
    .seekTo(0)
    .catch((error: unknown) => warnOnce(kind, `Could not rewind the "${kind}" sound`, error))
    .then(() => player.play())
    .catch((error: unknown) => warnOnce(kind, `Could not play the "${kind}" sound`, error));
}

/**
 * Plays one effect from its start, fire and forget, if the Sound setting (read now) allows it. A
 * sound asked for while it may not play is dropped, never queued. A replay of a kind that is still
 * playing restarts it. It returns at once, never throws and never rejects: failures are silent
 * apart from one warning per kind.
 *
 * It does not wait for `isLoaded`: on Android that turns false once a clip has ended, which would
 * silence every repeat.
 */
export function playSound(kind: SoundKind): void {
  const isAllowed = canPlayEffect({
    isPlayerReady: getIsPlayerReady(),
    sound: getPlayerSnapshot().settings.sound,
    isAudioReady: getIsAudioReady(),
  });
  const player = players.get(kind);
  if (!isAllowed || player === undefined) {
    return;
  }
  try {
    rewindAndPlay(kind, player);
  } catch (error: unknown) {
    warnOnce(kind, `Could not play the "${kind}" sound`, error);
  }
}
