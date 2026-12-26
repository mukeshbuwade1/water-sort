import { type RefObject, useEffect, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';

import { addBottlePress, FREE_BOTTLE_ANNOUNCEMENT } from '@/game-ui/add-bottle-ad';
import { logHelperUse } from '@/game-ui/helper-analytics';
import { type AddBottleAdPanel, useAddBottleAdPanel } from '@/game-ui/use-add-bottle-ad-panel';
import { type GameSession } from '@/game-ui/use-game-session';
import { type HelperAd } from '@/game-ui/use-helper-ad';

type AddBottleHelperInput = {
  session: GameSession;
  ad: HelperAd;
  /** The helpers' shared guard: the session snapshot that last applied a helper. */
  appliedOnRef: RefObject<GameSession | null>;
};

export type AddBottleHelper = {
  /** The Add Bottle button and the board's slot. */
  request: () => void;
  /** The ad panel: loading an ad, the loaded ad, or why none can load. */
  panel: AddBottleAdPanel;
};

/**
 * Add Bottle: paid by watching a rewarded ad, every time, never with coins. With none loaded, the
 * ad panel asks the ad network for one (`useAddBottleAdPanel`). When the ad network has no ad (and
 * the phone is online), or the build has no rewarded ads, the bottle is free; when ads can't be
 * reached (offline, an ad blocker, a private DNS) there is no bottle. Like every helper, it
 * applies at most once per session snapshot (`appliedOnRef`), and is logged to analytics.
 */
export function useAddBottleHelper({
  session,
  ad,
  appliedOnRef,
}: AddBottleHelperInput): AddBottleHelper {
  const sessionRef = useRef(session);
  const panel = useAddBottleAdPanel({ onFree: addFree, onWatch: watchAd });

  useEffect(() => {
    sessionRef.current = session;
  });

  /** The bottle comes with the ad's reward; with no ad after all, the panel asks for one. */
  function watchAd() {
    const isShown = ad.watch({
      placement: 'add_bottle',
      canApply: (latest) => latest.canAddBottle,
      onEarned(latest) {
        appliedOnRef.current = latest;
        latest.addBottle();
        logHelperUse('addBottle', 0);
      },
    });
    if (!isShown) {
      panel.open();
    }
  }

  /** For the latest session: the panel may have waited for the ad network. */
  function addFree() {
    const latest = sessionRef.current;
    if (appliedOnRef.current === latest || !latest.canAddBottle) {
      return;
    }
    appliedOnRef.current = latest;
    latest.addBottle();
    logHelperUse('addBottle', 0);
    AccessibilityInfo.announceForAccessibility(FREE_BOTTLE_ANNOUNCEMENT);
  }

  function request() {
    if (!session.canAddBottle || appliedOnRef.current === session) {
      return;
    }
    const press = addBottlePress(panel.availability);
    if (press === 'watch') {
      watchAd();
    } else if (press === 'free') {
      addFree();
    } else if (press === 'ask') {
      panel.open();
    }
  }

  return { request, panel };
}
