import { useEffect, useEffectEvent, useState } from 'react';

import { PANEL_SWAP_DELAY_MS } from '@/game-ui/constants';
import { type GameHelpers } from '@/game-ui/use-game-helpers';
import { type GameSession } from '@/game-ui/use-game-session';

type SettingsReplayInput = {
  session: GameSession;
  helpers: GameHelpers;
  isSettingsOpen: boolean;
  /** The outcome layer is open. */
  isOutcomeOpen: boolean;
};

type SettingsReplay = {
  /** The Settings panel's REPLAY, called in the same press that closes the panel. */
  replay: () => void;
  /** RESET LEVEL is waiting for the Settings panel to finish closing: the countdown holds. */
  isReplayPending: boolean;
};

/**
 * REPLAY from the Settings panel, through the Reset helper's own `requestReset` (same checks, event,
 * feedback and announcement). With nothing to lose the level resets at once. With progress to lose,
 * RESET LEVEL opens `PANEL_SWAP_DELAY_MS` later, once the Settings Modal has closed, so two Modals
 * never show at once; the request is dropped if a panel or the outcome layer has opened by then.
 * The timer starts in an effect and changes state only in its callback.
 */
export function useSettingsReplay({
  session,
  helpers,
  isSettingsOpen,
  isOutcomeOpen,
}: SettingsReplayInput): SettingsReplay {
  const [isReplayPending, setIsReplayPending] = useState(false);

  const openResetConfirmation = useEffectEvent(() => {
    setIsReplayPending(false);
    if (!isSettingsOpen && helpers.openPanel === null && !isOutcomeOpen) {
      helpers.requestReset();
    }
  });

  useEffect(() => {
    if (!isReplayPending) {
      return undefined;
    }
    const timeout = setTimeout(() => openResetConfirmation(), PANEL_SWAP_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [isReplayPending]);

  function replay() {
    if (session.needsResetConfirmation) {
      setIsReplayPending(true);
    } else {
      helpers.requestReset();
    }
  }

  return { replay, isReplayPending };
}
