import { Button, Icon, Text } from '@mukeshbuwade1/game-ui';
import { type RefObject, useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ensureFullScreenAdsLoaded, showRewarded, useRewardedStatus } from '@/ads';
import { logEvent } from '@/analytics';
import { buyRefillAndAnnounce, RefillOffer } from '@/components/hearts/refill-offer';
import { LIVES_NEEDED_TO_PLAY } from '@/constants/economy';
import {
  FREE_HEART_ACCESSIBILITY_LABEL,
  FREE_HEART_ANNOUNCEMENT,
  FREE_HEART_LABEL,
  type RewardedOffer,
} from '@/game-ui/ad-offers';
import {
  getRefillState,
  HEARTS_READY_ANNOUNCEMENT,
  heartsReadyAccessibilityLabel,
  nextHeartAccessibilityLabel,
  type RefillState,
} from '@/game-ui/hearts-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useLivesStatus } from '@/hooks/use-lives-status';
import { useCoins } from '@/hooks/use-player';
import { addLife } from '@/player/actions';
import { formatCountdown } from '@/utils/format';

/** The title of the popup this content fills, on Home and on the game screen. */
export const OUT_OF_HEARTS_TITLE = 'Out of hearts';

type ContinueLabel = 'Play' | 'Try again';

type OutOfHeartsContentProps = {
  /** Play on Home, Try again on the game screen. */
  continueLabel: ContinueLabel;
  /** What the player was blocked on: start the current level (Home) or restart this one. */
  onContinue: () => void;
};

const HEART_SIZE = 72;
const MS_PER_SECOND = 1000;

const CONTINUE_ICON = { Play: 'play', 'Try again': 'restart' } as const;

/**
 * Announces once that a heart is back, when the count rises from none while the content is open.
 * A REFILL purchase announces itself instead, so it is skipped then.
 */
function useHeartsReadyAnnouncement(hasLife: boolean, refilledRef: RefObject<boolean>) {
  const sawNoHeartsRef = useRef(false);

  useEffect(() => {
    if (!hasLife) {
      sawNoHeartsRef.current = true;
      return;
    }
    if (sawNoHeartsRef.current && !refilledRef.current) {
      sawNoHeartsRef.current = false;
      AccessibilityInfo.announceForAccessibility(HEARTS_READY_ANNOUNCEMENT);
    }
  }, [hasLife, refilledRef]);
}

/**
 * Logs `out_of_hearts` once per mount. A Modal does not render its hidden children, so this content
 * mounts, and logs, each time an OUT OF HEARTS panel opens.
 */
function useOutOfHeartsEvent() {
  const hasLoggedRef = useRef(false);

  useEffect(() => {
    if (hasLoggedRef.current) {
      return;
    }
    hasLoggedRef.current = true;
    logEvent('out_of_hearts');
  }, []);
}

type FreeHeartInput = {
  /** Set before the heart is added, so the regeneration announcement is skipped. */
  refilledRef: RefObject<boolean>;
  actOnce: (action: () => boolean | void) => void;
  onContinue: () => void;
};

/**
 * FREE HEART: loads the full-screen ads on mount, and offers the rewarded ad while one is loaded
 * (disabled while it is on screen). Only the ad's reward adds the heart. Once the ad closes with
 * the reward, it announces the heart and continues as after a REFILL, through the content's
 * act-once guard, if the content is still mounted. The button itself is not guarded: a close
 * without the reward leaves REFILL and FREE HEART usable.
 */
function useFreeHeartOffer({ refilledRef, actOnce, onContinue }: FreeHeartInput) {
  const status = useRewardedStatus();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    ensureFullScreenAdsLoaded();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  function confirm() {
    AccessibilityInfo.announceForAccessibility(FREE_HEART_ANNOUNCEMENT);
    if (isMountedRef.current) {
      actOnce(onContinue);
    }
  }

  function watchAd() {
    showRewarded({
      placement: 'free_heart',
      amount: 1,
      onEarned(isLate) {
        refilledRef.current = true;
        addLife();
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

  const offer: RewardedOffer | null =
    status === 'ready' || status === 'showing'
      ? {
          label: FREE_HEART_LABEL,
          accessibilityLabel: FREE_HEART_ACCESSIBILITY_LABEL,
          disabled: status === 'showing',
          onPress: watchAd,
        }
      : null;
  return offer;
}

/**
 * The body of the Out of hearts popup. With no hearts it shows the live countdown to the next one
 * and Refill (always with its price; dimmed, with the balance under it, when the player is short),
 * then Free heart while a rewarded ad is loaded. Once a heart is back it offers Play or Try again
 * instead. A successful Refill, a rewarded Free heart, or that button, runs `onContinue`. Every
 * button but Free heart acts at most once while the content is shown.
 */
export function OutOfHeartsContent({ continueLabel, onContinue }: OutOfHeartsContentProps) {
  const { lives, nextLifeInSeconds } = useLivesStatus();
  const coins = useCoins();
  const actOnce = useActOnce();
  const refilledRef = useRef(false);
  const hasLife = lives >= LIVES_NEEDED_TO_PLAY;
  useHeartsReadyAnnouncement(hasLife, refilledRef);
  useOutOfHeartsEvent();
  const freeHeart = useFreeHeartOffer({ refilledRef, actOnce, onContinue });

  function refill() {
    actOnce(() => {
      refilledRef.current = true;
      if (!buyRefillAndAnnounce()) {
        refilledRef.current = false;
        return false;
      }
      onContinue();
      return true;
    });
  }

  if (hasLife) {
    return (
      <HeartsReady
        lives={lives}
        continueLabel={continueLabel}
        onContinue={() => actOnce(onContinue)}
      />
    );
  }

  const nextLifeInMs = nextLifeInSeconds === null ? null : nextLifeInSeconds * MS_PER_SECOND;
  return (
    <NoHearts
      seconds={nextLifeInSeconds ?? 0}
      coins={coins}
      refillState={getRefillState({ lives, nextLifeInMs }, coins)}
      onRefill={refill}
      freeHeart={freeHeart}
    />
  );
}

function HeartCount({ count }: { count: number }) {
  return (
    <View style={styles.heart}>
      <Icon name="heart" size={HEART_SIZE} color="danger" filled />
      <View style={styles.count}>
        <Text variant="title" tone="onAccent" numberOfLines={1}>
          {String(count)}
        </Text>
      </View>
    </View>
  );
}

type NoHeartsProps = {
  seconds: number;
  coins: number;
  refillState: RefillState;
  onRefill: () => void;
  freeHeart: RewardedOffer | null;
};

function NoHearts({ seconds, coins, refillState, onRefill, freeHeart }: NoHeartsProps) {
  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={nextHeartAccessibilityLabel(seconds)}
        style={styles.status}>
        <HeartCount count={0} />
        <Text tone="muted" align="center">
          Next heart in
        </Text>
        <Text variant="title" align="center">
          {formatCountdown(seconds)}
        </Text>
      </View>
      <RefillOffer refillState={refillState} coins={coins} onRefill={onRefill} />
      {freeHeart === null ? null : (
        <Button
          variant="secondary"
          icon="video"
          label={freeHeart.label}
          accessibilityHint={freeHeart.accessibilityLabel}
          disabled={freeHeart.disabled}
          onPress={freeHeart.onPress}
        />
      )}
    </>
  );
}

type HeartsReadyProps = {
  lives: number;
  continueLabel: ContinueLabel;
  onContinue: () => void;
};

function HeartsReady({ lives, continueLabel, onContinue }: HeartsReadyProps) {
  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={heartsReadyAccessibilityLabel(lives)}
        style={styles.status}>
        <HeartCount count={lives} />
        <Text tone="muted" align="center">
          You can play again!
        </Text>
      </View>
      <Button label={continueLabel} icon={CONTINUE_ICON[continueLabel]} onPress={onContinue} />
    </>
  );
}

const styles = StyleSheet.create({
  status: {
    alignItems: 'center',
    gap: 4,
  },
  heart: {
    width: HEART_SIZE,
    height: HEART_SIZE,
  },
  count: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
