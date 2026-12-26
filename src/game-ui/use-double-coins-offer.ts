import { useRef, useState } from 'react';

import { showRewarded, useRewardedStatus } from '@/ads';
import { playSound } from '@/audio';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import {
  doubleCoinsAccessibilityLabel,
  doubleCoinsAnnouncement,
  doubleCoinsExtra,
  doubleCoinsLabel,
  type RewardedOffer,
} from '@/game-ui/ad-offers';
import { useMountValue } from '@/hooks/use-mount-value';
import { addCoins } from '@/player/actions';
import { getRemoteSettings } from '@/remote-settings';

/**
 * COMPLETED!'s x2 COINS offer for a win that paid `winCoins`. The multiplier is read once, on
 * mount. The offer shows while a rewarded ad is loaded (disabled while one is on screen) and the
 * extra is above 0 and not earned yet. The extra coins are granted only on the ad's reward, once;
 * the coin sound and the announcement wait for the ad to close. `shownCoins` is the reward text's
 * total: the win's coins, plus the extra once earned.
 */
export function useDoubleCoinsOffer(winCoins: number): {
  shownCoins: number;
  offer: RewardedOffer | null;
} {
  const multiplier = useMountValue(() => getRemoteSettings().rewardedCoinMultiplier);
  const status = useRewardedStatus();
  const [isEarned, setIsEarned] = useState(false);
  const hasGrantedRef = useRef(false);
  const extra = doubleCoinsExtra(winCoins, multiplier);
  const isOffered = extra > 0 && !isEarned && (status === 'ready' || status === 'showing');

  function confirm() {
    playSound('coin');
    announceAfterCurrentSpeech(doubleCoinsAnnouncement(extra));
  }

  function watchAd() {
    showRewarded({
      placement: 'double_coins',
      amount: extra,
      onEarned(isLate) {
        if (hasGrantedRef.current) {
          return;
        }
        hasGrantedRef.current = true;
        addCoins(extra);
        setIsEarned(true);
        if (isLate) {
          confirm();
        }
      },
      onClosed(earned) {
        if (earned) {
          confirm();
        }
      },
    });
  }

  return {
    shownCoins: isEarned ? winCoins + extra : winCoins,
    offer: isOffered
      ? {
          label: doubleCoinsLabel(multiplier, winCoins),
          accessibilityLabel: doubleCoinsAccessibilityLabel(extra),
          disabled: status === 'showing',
          onPress: watchAd,
        }
      : null,
  };
}
