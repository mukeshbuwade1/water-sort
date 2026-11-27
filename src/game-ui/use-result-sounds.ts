import { useEffect, useRef } from 'react';

import { playSound } from '@/audio';
import { REWARD_REVEAL_DELAY_MS } from '@/game-ui/constants';
import { type OutcomeContent } from '@/game-ui/use-level-outcome';

type ResultSoundsInput = {
  /** The outcome layer's content. */
  content: OutcomeContent | null;
  /** The content has appeared (a win waits for its pour and sparkles). */
  isRevealed: boolean;
  /** Coins the win paid; 0 for a replay or a failure. */
  coins: number;
};

/**
 * Plays the win fanfare as COMPLETED! appears, and the coin sound `REWARD_REVEAL_DELAY_MS` later
 * if the win paid coins, in step with the reward rising in. Plays the fail phrase as FAILED!
 * appears. Each plays at most once per play area: FAILED! coming back after OUT OF HEARTS stays
 * quiet, and a retry mounts a new play area. Unmounting first (CONTINUE within the delay) cancels
 * the coin sound. The effect depends only on primitives, so a re-render never cancels or repeats it.
 */
export function useResultSounds({ content, isRevealed, coins }: ResultSoundsInput): void {
  const playedRef = useRef({ result: false, coin: false });
  const shown = isRevealed && (content === 'completed' || content === 'failed') ? content : null;

  useEffect(() => {
    if (shown === null) {
      return undefined;
    }
    const played = playedRef.current;
    if (!played.result) {
      played.result = true;
      playSound(shown === 'completed' ? 'win' : 'fail');
    }
    if (shown !== 'completed' || coins <= 0 || played.coin) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      played.coin = true;
      playSound('coin');
    }, REWARD_REVEAL_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [shown, coins]);
}
