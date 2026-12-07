import { useEffect, useRef } from 'react';

import { playSound } from '@/audio';
import { REWARD_REVEAL_DELAY_MS, STREAK_BONUS_DELAY_MS } from '@/game-ui/constants';
import { chestTimeline } from '@/game-ui/level-chest-model';
import { type OutcomeContent } from '@/game-ui/use-level-outcome';

type ResultSoundsInput = {
  /** The outcome layer's content. */
  content: OutcomeContent | null;
  /** The content has appeared (a win waits for its pour and sparkles). */
  isRevealed: boolean;
  /** Coins the win paid; 0 for a replay or a failure. */
  coins: number;
  /** The win streak bonus the win paid on top; 0 for none. */
  streakBonusCoins: number;
  /** The level chest's coins the win paid on top; 0 for none. */
  chestCoins: number;
};

type PlayedSounds = { result: boolean; coin: boolean; streakCoin: boolean; chestCoin: boolean };

type CoinSoundKey = 'coin' | 'streakCoin' | 'chestCoin';

/**
 * Plays the coin sound for `key` after `delayMs`, unless it already played; returns the timer, or
 * null when there is nothing to schedule.
 */
function scheduleCoinSound(
  played: PlayedSounds,
  key: CoinSoundKey,
  delayMs: number,
): ReturnType<typeof setTimeout> | null {
  if (played[key]) {
    return null;
  }
  return setTimeout(() => {
    played[key] = true;
    playSound('coin');
  }, delayMs);
}

/**
 * Plays the win fanfare as COMPLETED! appears, and the coin sound `REWARD_REVEAL_DELAY_MS` later
 * if the win paid coins, in step with the reward rising in. A win that paid a streak bonus plays
 * the coin sound again `STREAK_BONUS_DELAY_MS` after COMPLETED! appears, as the streak line rises
 * in, and a win that paid a level chest plays it once more as the chest opens
 * (`chestTimeline(...).openAtMs`). Plays the fail phrase as FAILED! appears. Each plays at most
 * once per play area: FAILED! coming back after OUT OF HEARTS or the Shop stays quiet, and a retry
 * mounts a new play area. Unmounting first (CONTINUE within the delay) cancels the coin sounds.
 * The effect depends only on primitives, so a re-render never cancels or repeats it.
 */
export function useResultSounds({
  content,
  isRevealed,
  coins,
  streakBonusCoins,
  chestCoins,
}: ResultSoundsInput): void {
  const playedRef = useRef<PlayedSounds>({
    result: false,
    coin: false,
    streakCoin: false,
    chestCoin: false,
  });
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
    if (shown !== 'completed') {
      return undefined;
    }
    const hasStreakBonus = streakBonusCoins > 0;
    const timeouts = [
      coins > 0 ? scheduleCoinSound(played, 'coin', REWARD_REVEAL_DELAY_MS) : null,
      hasStreakBonus ? scheduleCoinSound(played, 'streakCoin', STREAK_BONUS_DELAY_MS) : null,
      chestCoins > 0
        ? scheduleCoinSound(played, 'chestCoin', chestTimeline(hasStreakBonus).openAtMs)
        : null,
    ];
    return () => {
      for (const timeout of timeouts) {
        if (timeout !== null) {
          clearTimeout(timeout);
        }
      }
    };
  }, [shown, coins, streakBonusCoins, chestCoins]);
}
