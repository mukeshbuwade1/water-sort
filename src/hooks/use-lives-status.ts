import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { useIsAppActive } from '@/hooks/use-is-app-active';
import { usePlayer } from '@/hooks/use-player';
import { getLivesStatus } from '@/player/lives';
import { type PlayerData } from '@/player/types';

const TICK_MS = 1000;
const MS_PER_SECOND = 1000;

function selectLives(data: PlayerData): number {
  return data.lives;
}

function selectLivesUpdatedAt(data: PlayerData): number {
  return data.livesUpdatedAt;
}

/**
 * Lives right now and the whole seconds until the next life (null at full). While lives are below
 * full, the clock ticks once a second so the countdown and regenerated lives stay current; at full,
 * while the screen is not focused, and while the app is in the background, it stops. Seconds round
 * up, so the countdown never shows 0 before a life arrives.
 */
export function useLivesStatus(): { lives: number; nextLifeInSeconds: number | null } {
  const lives = usePlayer(selectLives);
  const livesUpdatedAt = usePlayer(selectLivesUpdatedAt);
  const [now, setNow] = useState(() => Date.now());
  const { lives: currentLives, nextLifeInMs } = getLivesStatus({ lives, livesUpdatedAt }, now);
  const isFull = nextLifeInMs === null;
  const isFocused = useIsFocused();
  const isAppActive = useIsAppActive();
  // Home stays mounted under the game, so it ticks only while its screen shows and the app is up.
  const isTicking = !isFull && isFocused && isAppActive;

  useEffect(() => {
    if (!isTicking) {
      return undefined;
    }
    const tick = () => setNow(Date.now());
    // The clock stood still while paused, so catch up at once rather than a second later.
    const catchUp = setTimeout(tick, 0);
    const interval = setInterval(tick, TICK_MS);
    return () => {
      clearTimeout(catchUp);
      clearInterval(interval);
    };
  }, [isTicking]);

  return {
    lives: currentLives,
    nextLifeInSeconds: nextLifeInMs === null ? null : Math.ceil(nextLifeInMs / MS_PER_SECOND),
  };
}
