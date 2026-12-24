import { useRef, useState } from 'react';

import { helperKindParam, logEvent } from '@/analytics';
import { MAX_ADDED_BOTTLES_PER_ATTEMPT } from '@/constants/economy';
import { type Move } from '@/game';
import { logHelperUse } from '@/game-ui/helper-analytics';
import {
  addBottleAccessibilityLabel,
  addBottleCorner,
  type CoinHelper,
  type HelperButtonModel,
  isUndoViaAd,
  type PaidHelper,
  payForHelper,
  RESET_ACCESSIBILITY_LABEL,
  undoAccessibilityLabel,
  undoCorner,
} from '@/game-ui/helper-bar-model';
import { type GameSession } from '@/game-ui/use-game-session';
import { type HelperAdPlacement, useHelperAd } from '@/game-ui/use-helper-ad';
import { useHintHelper } from '@/game-ui/use-hint-helper';
import { useCoins, useFreeUndosUsed } from '@/hooks/use-player';
import { spendCoins, spendFreeUndo } from '@/player/actions';
import { getRemoteSettings } from '@/remote-settings';

export { type HelperButtonModel } from '@/game-ui/helper-bar-model';

/** The dashed Add Bottle slot on the board, ready to render. */
export type AddBottleSlotModel = {
  visible: boolean;
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

/** NEED COINS, RESET LEVEL, the note that no ad is ready yet, or that no hint was found. */
export type HelperPanel = 'coins' | 'reset' | 'noAd' | 'noHint';

export type GameHelpers = {
  undo: HelperButtonModel;
  reset: HelperButtonModel;
  addBottle: HelperButtonModel;
  hint: HelperButtonModel;
  /** The move a bought hint points at, until the board changes; null for none. */
  shownHint: Move | null;
  slot: AddBottleSlotModel;
  /** True while a rewarded ad pays for the next undo (the player is short of coins). */
  isUndoViaAd: boolean;
  /** Free undos this player has used, across every level (the player document's count). */
  freeUndosUsed: number;
  openPanel: HelperPanel | null;
  /** The helper the NEED COINS panel names; kept while the panel fades out. */
  coinsHelper: CoinHelper;
  requestUndo: () => void;
  requestAddBottle: () => void;
  requestReset: () => void;
  /** Closes the RESET LEVEL panel and resets. */
  confirmReset: () => void;
  closePanel: () => void;
};

/** What each helper a rewarded ad can pay for checks and does when the reward arrives. */
const HELPER_ADS: Record<
  Exclude<PaidHelper, 'hint'>,
  {
    placement: HelperAdPlacement;
    canApply: (latest: GameSession) => boolean;
    run: (latest: GameSession) => void;
  }
> = {
  undo: { placement: 'undo', canApply: (s) => s.canUndo, run: (s) => s.undo() },
  addBottle: {
    placement: 'add_bottle',
    canApply: (s) => s.canAddBottle,
    run: (s) => s.addBottle(),
  },
};

type HelperButtonsInput = {
  session: GameSession;
  freeUndosUsed: number;
  undoViaAd: boolean;
  isAdShowing: boolean;
};

type Unpressed<T> = Omit<T, 'onPress'>;

/** The helper bar's buttons and the board's Add Bottle slot, without their press handlers. */
function helperButtons({ session, freeUndosUsed, undoViaAd, isAdShowing }: HelperButtonsInput): {
  undo: Unpressed<HelperButtonModel>;
  reset: Unpressed<HelperButtonModel>;
  addBottle: Unpressed<HelperButtonModel>;
  slot: Unpressed<AddBottleSlotModel>;
} {
  const addBottleLabel = addBottleAccessibilityLabel(session.bottlesAdded);
  const isAddBottleBlocked = !session.canAddBottle || isAdShowing;
  return {
    undo: {
      corner: undoCorner(freeUndosUsed, undoViaAd),
      accessibilityLabel: undoAccessibilityLabel(freeUndosUsed, undoViaAd),
      // Not dimmed while a pour animates: the 600 ms lock would flash the bar on every pour.
      disabled: session.history.length === 0 || session.status === 'won' || isAdShowing,
    },
    reset: {
      corner: null,
      accessibilityLabel: RESET_ACCESSIBILITY_LABEL,
      disabled: !session.canReset,
    },
    addBottle: {
      corner: addBottleCorner(session.bottlesAdded),
      accessibilityLabel: addBottleLabel,
      disabled: isAddBottleBlocked,
    },
    slot: {
      visible: session.bottlesAdded < MAX_ADDED_BOTTLES_PER_ATTEMPT,
      disabled: isAddBottleBlocked,
      accessibilityLabel: addBottleLabel,
    },
  };
}

/**
 * The Undo, Reset and Add Bottle helpers for a session: which panel is open, and paying for each
 * helper. Coins are spent only through `spendCoins`, and only after the same check the reducer
 * makes has passed on the rendered session, so every charge matches exactly one applied action.
 * As a second guard, a session snapshot that has already applied a helper accepts no other: a
 * repeated press delivered before React re-renders can never charge twice.
 *
 * Each player gets a few free undos in total, across every level and attempt (a reset or a new
 * level never gives them back); after them every undo costs coins, and a player short of coins
 * watches a rewarded ad instead when one is loaded (NEED COINS otherwise). Add Bottle is always
 * paid for by watching a rewarded ad, every time; with none loaded yet the press starts loading
 * one and says so. Hint (`useHintHelper`) costs coins, or an ad when short. A helper bought with an
 * ad applies only on the ad's reward, once. Each helper that applies is logged to analytics.
 */
export function useGameHelpers(session: GameSession): GameHelpers {
  const [openPanel, setOpenPanel] = useState<HelperPanel | null>(null);
  const [coinsHelper, setCoinsHelper] = useState<CoinHelper>('undo');
  const appliedOnRef = useRef<GameSession | null>(null);
  const coins = useCoins();
  const freeUndosUsed = useFreeUndosUsed();
  const ad = useHelperAd(session);
  const { rewarded, watch } = ad;
  const isAdShowing = rewarded === 'showing';
  const undoViaAd = isUndoViaAd({ freeUndosUsed, coins, rewarded });
  const buttons = helperButtons({ session, freeUndosUsed, undoViaAd, isAdShowing });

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

  function openCoinsPanel(helper: CoinHelper) {
    setCoinsHelper(helper);
    setOpenPanel('coins');
  }

  function buy(helper: CoinHelper, cost: number, action: () => void) {
    if (payForHelper(cost, spendCoins)) {
      apply(action);
      logHelperUse(helper, cost);
    } else {
      openCoinsPanel(helper);
    }
  }

  /** The helper applies on the ad's reward; with no ad after all, `onNoAd` explains why not. */
  function watchAdFor(helper: Exclude<PaidHelper, 'hint'>, onNoAd: () => void) {
    const { placement, canApply, run } = HELPER_ADS[helper];
    const isShown = watch({
      placement,
      canApply,
      onEarned(latest) {
        appliedOnRef.current = latest;
        run(latest);
        logHelperUse(helper, 0);
      },
    });
    if (!isShown) {
      onNoAd();
    }
  }

  function requestUndo() {
    if (!session.canUndo || !isFresh()) {
      return;
    }
    if (undoViaAd) {
      // With no ad after all, NEED COINS explains the price.
      watchAdFor('undo', () => openCoinsPanel('undo'));
    } else if (spendFreeUndo()) {
      // One of the player's free undos: counted in the player document, so it never comes back.
      apply(session.undo);
      logHelperUse('undo', 0);
    } else {
      buy('undo', getRemoteSettings().undoCostCoins, session.undo);
    }
  }

  function requestAddBottle() {
    if (!session.canAddBottle || !isFresh()) {
      return;
    }
    // Always an ad, never coins. With no ad loaded yet, the player is told to try again.
    watchAdFor('addBottle', () => setOpenPanel('noAd'));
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

  const hint = useHintHelper({
    session,
    coins,
    ad,
    onNeedCoins: () => openCoinsPanel('hint'),
    onNoHint: () => setOpenPanel('noHint'),
  });

  return {
    undo: { ...buttons.undo, onPress: requestUndo },
    reset: { ...buttons.reset, onPress: requestReset },
    addBottle: { ...buttons.addBottle, onPress: requestAddBottle },
    hint: hint.button,
    shownHint: hint.hint,
    slot: { ...buttons.slot, onPress: requestAddBottle },
    isUndoViaAd: undoViaAd,
    freeUndosUsed,
    openPanel,
    coinsHelper,
    requestUndo,
    requestAddBottle,
    requestReset,
    confirmReset,
    closePanel,
  };
}
