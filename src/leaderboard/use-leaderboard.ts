import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCurrentLevel, useDisplayName } from '@/hooks/use-player';
import { buildSeededLeaderboard } from '@/leaderboard/dummy-leaderboard';
import { type LeaderboardData } from '@/leaderboard/types';

/** A fresh board seed, an unsigned 32-bit integer. The draw is cosmetic, so `Math.random` is fine. */
function drawVisitSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

/**
 * The Leaderboard tab's data, the only place the screen gets it from. For now it is the dummy
 * board: the player at a random rank from 1st to 5th, drawn again for every visit.
 *
 * A visit is a focus of the tab. The first board is drawn when the tab mounts; each later one is
 * drawn when the tab loses focus, so it is already in place, scrolled to the top, before the tab
 * shows again, and the rank never changes during a visit. The name and level are read on every
 * render, so a rename or a new level shows with the same seed.
 */
export function useLeaderboard(): LeaderboardData {
  const playerName = useDisplayName();
  const playerLevel = useCurrentLevel();
  const [seed, setSeed] = useState(drawVisitSeed);

  useFocusEffect(useCallback(() => () => setSeed(drawVisitSeed()), []));

  const rows = buildSeededLeaderboard({ playerName, playerLevel, seed });
  return {
    rows,
    playerRow: rows.find((row) => row.isPlayer) ?? null,
    boardKey: String(seed),
  };
}
