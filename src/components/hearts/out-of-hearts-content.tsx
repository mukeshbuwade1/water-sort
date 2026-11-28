import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type RefObject, useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ensureFullScreenAdsLoaded, showRewarded, useRewardedStatus } from '@/ads';
import { logEvent } from '@/analytics';
import { buyRefillAndAnnounce, RefillOffer } from '@/components/hearts/refill-offer';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { LIVES_NEEDED_TO_PLAY } from '@/constants/economy';
import { GameColors } from '@/constants/theme';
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

/** The title of the panel this content fills, on Home and on the game screen. */
export const OUT_OF_HEARTS_TITLE = 'OUT OF HEARTS';

type ContinueLabel = 'PLAY' | 'TRY AGAIN';

type OutOfHeartsContentProps = {
  /** PLAY on Home, TRY AGAIN on the game screen. */
  continueLabel: ContinueLabel;
  /** What the player was blocked on: start the current level (Home) or restart this one. */
  onContinue: () => void;
};

const HEART_SIZE = 72;
const MS_PER_SECOND = 1000;

const CONTINUE_BUTTON = {
  PLAY: { icon: 'play', accessibilityLabel: 'Play' },
  'TRY AGAIN': { icon: 'restart', accessibilityLabel: 'Try again' },
} as const;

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

  function watchAd() {
    showRewarded({
      placement: 'free_heart',
      amount: 1,
      onEarned() {
        refilledRef.current = true;
        addLife();
      },
      onClosed(earned) {
        if (!earned) {
          return;
        }
        AccessibilityInfo.announceForAccessibility(FREE_HEART_ANNOUNCEMENT);
        if (isMountedRef.current) {
          actOnce(onContinue);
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
 * The body of the OUT OF HEARTS panel. With no hearts it shows the live countdown to the next one
 * and REFILL (always with its price; dimmed, with the balance under it, when the player is short),
 * then FREE HEART while a rewarded ad is loaded. Once a heart is back it offers PLAY or TRY AGAIN
 * instead. A successful REFILL, a rewarded FREE HEART, or that button, runs `onContinue`. Every
 * button but FREE HEART acts at most once while the content is shown.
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
      <MaterialCommunityIcons name="heart" size={HEART_SIZE} color={GameColors.redBottom} />
      <View style={styles.count}>
        <GameText variant="heading" numberOfLines={1}>
          {count}
        </GameText>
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
        <GameText tone="dark" style={styles.centered}>
          NEXT HEART IN
        </GameText>
        <GameText variant="heading" tone="dark" style={styles.centered}>
          {formatCountdown(seconds)}
        </GameText>
      </View>
      <RefillOffer refillState={refillState} coins={coins} onRefill={onRefill} />
      {freeHeart === null ? null : (
        <PillButton
          size="md"
          variant="violet"
          icon="movie-open-play"
          label={freeHeart.label}
          accessibilityLabel={freeHeart.accessibilityLabel}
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
  const button = CONTINUE_BUTTON[continueLabel];

  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={heartsReadyAccessibilityLabel(lives)}
        style={styles.status}>
        <HeartCount count={lives} />
        <GameText tone="dark" style={styles.centered}>
          You can play again!
        </GameText>
      </View>
      <PillButton
        size="md"
        icon={button.icon}
        label={continueLabel}
        accessibilityLabel={button.accessibilityLabel}
        onPress={onContinue}
      />
    </>
  );
}

const styles = StyleSheet.create({
  status: {
    alignItems: 'center',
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
  centered: {
    textAlign: 'center',
  },
});
