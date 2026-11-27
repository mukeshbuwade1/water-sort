import { useRef, useState } from 'react';

import { helperKindParam, logEvent } from '@/analytics';
import { MAX_ADDED_BOTTLES_PER_ATTEMPT } from '@/constants/economy';
import {
  addBottleAccessibilityLabel,
  addBottleBadge,
  type HelperBadge,
  type PaidHelper,
  payForHelper,
  RESET_ACCESSIBILITY_LABEL,
  RESET_BADGE,
  undoAccessibilityLabel,
  undoBadge,
} from '@/game-ui/helper-bar-model';
import { getUndoCost } from '@/game-ui/session';
import { type GameSession } from '@/game-ui/use-game-session';
import { spendCoins } from '@/player/actions';
import { getRemoteSettings } from '@/remote-settings';

/** A helper bar button, ready to render. */
export type HelperButtonModel = {
  badge: HelperBadge;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
};

/** The dashed Add Bottle slot on the board, ready to render. */
export type AddBottleSlotModel = {
  visible: boolean;
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

export type HelperPanel = 'coins' | 'reset';

export type GameHelpers = {
  undo: HelperButtonModel;
  reset: HelperButtonModel;
  addBottle: HelperButtonModel;
  slot: AddBottleSlotModel;
  openPanel: HelperPanel | null;
  /** The helper the NEED COINS panel names; kept while the panel fades out. */
  coinsHelper: PaidHelper;
  requestUndo: () => void;
  requestAddBottle: () => void;
  requestReset: () => void;
  /** Closes the RESET LEVEL panel and resets. */
  confirmReset: () => void;
  closePanel: () => void;
};

/** Logs a helper that applied, and the coins it cost when it cost any. */
function logHelperUse(helper: PaidHelper, cost: number) {
  const kind = helperKindParam(helper);
  logEvent('helper_used', { kind, cost });
  if (cost > 0) {
    logEvent('coin_spend', { item: kind, amount: cost });
  }
}

/**
 * The Undo, Reset and Add Bottle helpers for a session: which panel is open, and paying for each
 * helper. Coins are spent only through `spendCoins`, and only after the same check the reducer
 * makes has passed on the rendered session, so every charge matches exactly one applied action.
 * As a second guard, a session snapshot that has already applied a helper accepts no other: a
 * repeated press delivered before React re-renders can never charge twice. Each helper that
 * applies is logged to analytics.
 */
export function useGameHelpers(session: GameSession): GameHelpers {
  const [openPanel, setOpenPanel] = useState<HelperPanel | null>(null);
  const [coinsHelper, setCoinsHelper] = useState<PaidHelper>('undo');
  const appliedOnRef = useRef<GameSession | null>(null);

  /** False when this snapshot already applied a helper, so its state is about to change. */
  function isFresh(): boolean {
    return appliedOnRef.current !== session;
  }

  function apply(action: () => void) {
    appliedOnRef.current = session;
    action();
  }

  function applyReset() {
    apply(session.reset);
    logEvent('helper_used', { kind: helperKindParam('reset'), cost: 0 });
  }

  function openCoinsPanel(helper: PaidHelper) {
    setCoinsHelper(helper);
    setOpenPanel('coins');
  }

  function buy(helper: PaidHelper, cost: number, action: () => void) {
    if (payForHelper(cost, spendCoins)) {
      apply(action);
      logHelperUse(helper, cost);
    } else {
      openCoinsPanel(helper);
    }
  }

  function requestUndo() {
    if (session.canUndo && isFresh()) {
      buy('undo', getUndoCost(session.undosUsed), session.undo);
    }
  }

  function requestAddBottle() {
    if (session.canAddBottle && isFresh()) {
      buy('addBottle', getRemoteSettings().addBottleCostCoins, session.addBottle);
    }
  }

  function requestReset() {
    if (!session.canReset || !isFresh()) {
      return;
    }
    if (session.needsResetConfirmation) {
      setOpenPanel('reset');
    } else {
      applyReset();
    }
  }

  function confirmReset() {
    setOpenPanel(null);
    if (session.canReset && isFresh()) {
      applyReset();
    }
  }

  function closePanel() {
    setOpenPanel(null);
  }

  const isWon = session.status === 'won';

  return {
    undo: {
      badge: undoBadge(session.undosUsed),
      accessibilityLabel: undoAccessibilityLabel(session.undosUsed),
      // Not dimmed while a pour animates: the 600 ms lock would flash the bar on every pour.
      disabled: session.history.length === 0 || isWon,
      onPress: requestUndo,
    },
    reset: {
      badge: RESET_BADGE,
      accessibilityLabel: RESET_ACCESSIBILITY_LABEL,
      disabled: !session.canReset,
      onPress: requestReset,
    },
    addBottle: {
      badge: addBottleBadge(session.bottlesAdded),
      accessibilityLabel: addBottleAccessibilityLabel(session.bottlesAdded),
      disabled: !session.canAddBottle,
      onPress: requestAddBottle,
    },
    slot: {
      visible: session.bottlesAdded < MAX_ADDED_BOTTLES_PER_ATTEMPT,
      disabled: !session.canAddBottle,
      accessibilityLabel: addBottleAccessibilityLabel(session.bottlesAdded),
      onPress: requestAddBottle,
    },
    openPanel,
    coinsHelper,
    requestUndo,
    requestAddBottle,
    requestReset,
    confirmReset,
    closePanel,
  };
}
