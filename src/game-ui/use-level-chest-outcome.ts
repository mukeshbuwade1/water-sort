import { useCallback, useRef, useState } from 'react';

import { type LevelChest } from '@/rewards/level-chest';

export type LevelChestOutcome = {
  /** From the win effect, once, with `payLevelWin`'s chest: holds it until COMPLETED! shows. */
  recordChest: (chest: LevelChest | null) => void;
  /** From the COMPLETED! reveal timer: shows the chest the win paid, if any. */
  revealChest: () => void;
  /** The chest the win paid, once revealed; null for none. */
  chest: LevelChest | null;
};

/**
 * The level chest for one play area, mirroring the win streak bonus: the win effect records the
 * chest in a ref (an effect never sets state), and the COMPLETED! reveal timer copies it into
 * state, so the card and its chest appear in the same render.
 */
export function useLevelChestOutcome(): LevelChestOutcome {
  const [chest, setChest] = useState<LevelChest | null>(null);
  const pendingChestRef = useRef<LevelChest | null>(null);

  const recordChest = useCallback((next: LevelChest | null) => {
    pendingChestRef.current = next;
  }, []);

  const revealChest = useCallback(() => {
    setChest(pendingChestRef.current);
  }, []);

  return { recordChest, revealChest, chest };
}
