import { useEffect, useState } from 'react';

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
 * full, the clock ticks once a second so the countdown and regenerated lives stay current; at full
 * it stops. Seconds round up, so the countdown never shows 0 before a life arrives.
 */
export function useLivesStatus(): { lives: number; nextLifeInSeconds: number | null } {
  const lives = usePlayer(selectLives);
  const livesUpdatedAt = usePlayer(selectLivesUpdatedAt);
  const [now, setNow] = useState(() => Date.now());
  const { lives: currentLives, nextLifeInMs } = getLivesStatus({ lives, livesUpdatedAt }, now);
  const isFull = nextLifeInMs === null;

  useEffect(() => {
    if (isFull) {
      return undefined;
    }
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, [isFull]);

  return {
    lives: currentLives,
    nextLifeInSeconds: nextLifeInMs === null ? null : Math.ceil(nextLifeInMs / MS_PER_SECOND),
  };
}
