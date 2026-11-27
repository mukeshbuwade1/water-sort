import { useEffect, useRef } from 'react';

import { failReasonParam, logEvent } from '@/analytics';
import { type Level } from '@/game';
import { type GameSession } from '@/game-ui/use-game-session';
import { type LevelOutcome } from '@/game-ui/use-level-outcome';
import { useMountValue } from '@/hooks/use-mount-value';

type LevelAnalyticsInput = {
  level: Level;
  session: GameSession;
  outcome: LevelOutcome;
};

const MS_PER_SECOND = 1000;

/** Whole seconds since `startedAt`, never negative. */
function secondsSince(startedAt: number): number {
  return Math.max(0, Math.floor((Date.now() - startedAt) / MS_PER_SECOND));
}

/**
 * Logs one play area's analytics: `level_start` once on mount (a first entry, TRY AGAIN or the
 * next level; a reset is not a new start), then `level_complete` once when the level is won, or
 * `level_fail` once when it fails. `seconds` is wall-clock time from the mount to the win, pauses
 * included. Refs make each event fire at most once, whatever re-renders happen.
 */
export function useLevelAnalytics({ level, session, outcome }: LevelAnalyticsInput): void {
  const startedAt = useMountValue(() => Date.now());
  const hasLoggedStartRef = useRef(false);
  const hasLoggedWinRef = useRef(false);
  const hasLoggedFailRef = useRef(false);
  const stars = outcome.won?.stars ?? null;
  const coins = outcome.won?.coins ?? 0;
  const { failReason } = outcome;
  const { helperUses } = session;

  useEffect(() => {
    if (hasLoggedStartRef.current) {
      return;
    }
    hasLoggedStartRef.current = true;
    logEvent('level_start', { level: level.level, tier: level.tier });
  }, [level]);

  useEffect(() => {
    if (stars === null || hasLoggedWinRef.current) {
      return;
    }
    hasLoggedWinRef.current = true;
    logEvent('level_complete', {
      level: level.level,
      stars,
      coins,
      helper_uses: helperUses,
      seconds: secondsSince(startedAt),
    });
  }, [coins, helperUses, level, stars, startedAt]);

  useEffect(() => {
    if (failReason === null || hasLoggedFailRef.current) {
      return;
    }
    hasLoggedFailRef.current = true;
    logEvent('level_fail', { level: level.level, reason: failReasonParam(failReason) });
  }, [failReason, level]);
}
