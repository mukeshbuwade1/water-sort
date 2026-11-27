/** Game audio: sound effects, background music and the gates that decide when each plays. */
export { EFFECT_VOLUME, MUSIC_VOLUME } from '@/audio/constants';
export { playSound } from '@/audio/effects';
export { canPlayEffect, shouldPlayMusic } from '@/audio/gate';
export { SOUND_KINDS, type SoundKind } from '@/audio/sources';
export { useGameAudio } from '@/audio/use-game-audio';
