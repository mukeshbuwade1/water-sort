import { useCallback, useState } from 'react';

import { type AccountPlacement } from '@/account';
import { openPlayStoreListing } from '@/prompts';

/**
 * Opens the game's Play Store listing, and says whether the last try failed, so the screen can
 * show `PLAY_STORE_FAILED_TEXT`. Each new try clears the failure first.
 */
export function useRateUs(placement: Exclude<AccountPlacement, 'prompt'>): {
  rate: () => void;
  hasFailed: boolean;
} {
  const [hasFailed, setHasFailed] = useState(false);

  const rate = useCallback(() => {
    setHasFailed(false);
    // openPlayStoreListing never rejects; the catch only satisfies the promise rules.
    openPlayStoreListing(placement)
      .then((isOpened) => {
        setHasFailed(!isOpened);
        return undefined;
      })
      .catch(() => undefined);
  }, [placement]);

  return { rate, hasFailed };
}
