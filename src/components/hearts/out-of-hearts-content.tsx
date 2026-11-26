import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type RefObject, useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { LIVES_NEEDED_TO_PLAY, REFILL_LIVES_COST_COINS } from '@/constants/economy';
import { GameColors } from '@/constants/theme';
import {
  getRefillState,
  HEARTS_READY_ANNOUNCEMENT,
  heartsReadyAccessibilityLabel,
  nextHeartAccessibilityLabel,
  REFILL_DONE_ANNOUNCEMENT,
  refillAccessibilityLabel,
  type RefillState,
} from '@/game-ui/hearts-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useLivesStatus } from '@/hooks/use-lives-status';
import { useCoins } from '@/hooks/use-player';
import { buyLivesRefill } from '@/player/actions';
import { formatCountdown, groupThousands } from '@/utils/format';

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
 * The body of the OUT OF HEARTS panel. With no hearts it shows the live countdown to the next one
 * and REFILL (always with its price; dimmed, with the balance under it, when the player is short).
 * Once a heart is back it offers PLAY or TRY AGAIN instead. A successful REFILL, or that button,
 * runs `onContinue`. Every button acts at most once while the content is shown.
 */
export function OutOfHeartsContent({ continueLabel, onContinue }: OutOfHeartsContentProps) {
  const { lives, nextLifeInSeconds } = useLivesStatus();
  const coins = useCoins();
  const actOnce = useActOnce();
  const refilledRef = useRef(false);
  const hasLife = lives >= LIVES_NEEDED_TO_PLAY;
  useHeartsReadyAnnouncement(hasLife, refilledRef);

  function refill() {
    actOnce(() => {
      refilledRef.current = true;
      if (!buyLivesRefill()) {
        refilledRef.current = false;
        return false;
      }
      AccessibilityInfo.announceForAccessibility(REFILL_DONE_ANNOUNCEMENT);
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
};

function NoHearts({ seconds, coins, refillState, onRefill }: NoHeartsProps) {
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
      <PillButton
        size="md"
        icon="heart-plus"
        label={`REFILL ${groupThousands(REFILL_LIVES_COST_COINS)}`}
        accessibilityLabel={refillAccessibilityLabel(refillState)}
        disabled={refillState !== 'affordable'}
        onPress={onRefill}
      />
      {refillState === 'short' ? (
        <GameText tone="dark" style={styles.centered}>
          You have {groupThousands(coins)} coins.
        </GameText>
      ) : null}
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
