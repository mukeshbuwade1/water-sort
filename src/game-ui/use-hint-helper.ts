import { useState } from 'react';

import { type Bottles, type Move } from '@/game';
import { logHelperUse } from '@/game-ui/helper-analytics';
import {
  getHintCost,
  type HelperButtonModel,
  hintAccessibilityLabel,
  hintCorner,
  isHintViaAd,
  payForHelper,
} from '@/game-ui/helper-bar-model';
import { findHintMove } from '@/game-ui/hint';
import { type GameSession } from '@/game-ui/use-game-session';
import { type HelperAd } from '@/game-ui/use-helper-ad';
import { spendCoins } from '@/player/actions';

type HintHelperInput = {
  session: GameSession;
  coins: number;
  ad: HelperAd;
  /** NEED COINS, for a player short of coins with no ad to watch. */
  onNeedCoins: () => void;
  /** No winning move from here: nothing is charged. */
  onNoHint: () => void;
};

export type HintHelper = {
  button: HelperButtonModel;
  /** The move to show on the board, or null. */
  hint: Move | null;
  /** True while a rewarded ad pays for the next hint (the player is short of coins). */
  isViaAd: boolean;
  /** Pays for a hint with the loaded rewarded ad (NEED COINS' Watch ad). */
  watchAd: () => void;
};

/** A shown hint and the board it was found for. */
type ShownHint = { move: Move; bottles: Bottles };

/**
 * The Hint helper: the next pour of a solution, shown on the board until the board changes (a
 * pour, undo, added bottle or reset), so it never points at a stale move. The move is found
 * before anything is charged: with no winning move from here, the player is told and pays
 * nothing. A hint costs coins; a player short of coins watches a rewarded ad instead when one is
 * loaded, and the hint is found and shown on the ad's reward for the board at that moment.
 */
export function useHintHelper({
  session,
  coins,
  ad,
  onNeedCoins,
  onNoHint,
}: HintHelperInput): HintHelper {
  const [shown, setShown] = useState<ShownHint | null>(null);
  const isViaAd = isHintViaAd({ coins, rewarded: ad.rewarded });
  const isPlaying = session.status === 'playing';
  const hint = shown !== null && shown.bottles === session.bottles ? shown.move : null;

  function watchAdForHint() {
    const isShown = ad.watch({
      placement: 'hint',
      canApply: (latest) => latest.status === 'playing',
      onEarned(latest) {
        const move = findHintMove(latest.bottles, latest.capacity);
        if (move !== null) {
          setShown({ move, bottles: latest.bottles });
          logHelperUse('hint', 0);
        }
      },
    });
    if (!isShown) {
      onNeedCoins();
    }
  }

  function requestHint() {
    if (!isPlaying || session.isInputLocked || hint !== null) {
      return;
    }
    const move = findHintMove(session.bottles, session.capacity);
    if (move === null) {
      onNoHint();
      return;
    }
    if (isViaAd) {
      watchAdForHint();
      return;
    }
    const cost = getHintCost();
    if (payForHelper(cost, spendCoins)) {
      setShown({ move, bottles: session.bottles });
      logHelperUse('hint', cost);
    } else {
      onNeedCoins();
    }
  }

  return {
    button: {
      corner: hintCorner(isViaAd),
      accessibilityLabel: hintAccessibilityLabel(isViaAd),
      disabled: !isPlaying || ad.rewarded === 'showing',
      onPress: requestHint,
    },
    hint,
    isViaAd,
    watchAd() {
      if (isPlaying && hint === null) {
        watchAdForHint();
      }
    },
  };
}
