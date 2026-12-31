import { type SoundKind } from '@/audio/sources';
import { reportWarning } from '@/monitoring';

/** Where an audio failure came from: one effect, the music or the audio mode. */
type FailureSource = SoundKind | 'music' | 'audioMode';

const warned = new Set<FailureSource>();

/**
 * Logs an audio failure as a warning, at most once per source per app session. Audio failures are
 * never shown to the player: later failures from the same source stay silent.
 */
export function warnOnce(source: FailureSource, message: string, error: unknown): void {
  if (warned.has(source)) {
    return;
  }
  warned.add(source);
  reportWarning(message, error);
}
