import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { buyRefillAndAnnounce, RefillOffer } from '@/components/hearts/refill-offer';
import { COUNTER_ICON_SIZE } from '@/components/ui/counter-pill';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors, Spacing } from '@/constants/theme';
import {
  ALL_HEARTS_FULL_TEXT,
  getRefillState,
  heartsCountText,
  heartsStatusAccessibilityLabel,
  secondsUntilFull,
} from '@/game-ui/hearts-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useLivesStatus } from '@/hooks/use-lives-status';
import { useCoins } from '@/hooks/use-player';
import { MAX_LIVES } from '@/player/lives';
import { formatCountdown } from '@/utils/format';

type HeartsStatusContentProps = {
  /** OK on the full view. */
  onClose: () => void;
};

const MS_PER_SECOND = 1000;
/** Heart slots 1 to MAX_LIVES; a slot is filled when the player has at least that many hearts. */
const HEART_SLOTS = Array.from({ length: MAX_LIVES }, (_, index) => index + 1);

/**
 * The body of Home's HEARTS panel when it opens with at least one heart. Below full it shows the
 * hearts, the countdowns to the next heart and to all of them (both tick each second) and REFILL;
 * a successful REFILL keeps the panel open and turns it into the full view. At full it says so and
 * offers OK. REFILL buys at most once while the content is shown.
 */
export function HeartsStatusContent({ onClose }: HeartsStatusContentProps) {
  const { lives, nextLifeInSeconds } = useLivesStatus();
  const coins = useCoins();
  const actOnce = useActOnce();

  if (nextLifeInSeconds === null) {
    return <HeartsFull onClose={onClose} />;
  }

  const refillState = getRefillState(
    { lives, nextLifeInMs: nextLifeInSeconds * MS_PER_SECOND },
    coins,
  );

  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={heartsStatusAccessibilityLabel(lives, nextLifeInSeconds)}
        style={styles.status}>
        <HeartRow lives={lives} />
        <GameText tone="dark" style={styles.centered}>
          {heartsCountText(lives)}
        </GameText>
        <View style={styles.timers}>
          <Countdown caption="NEXT HEART IN" seconds={nextLifeInSeconds} />
          <Countdown
            caption="ALL FULL IN"
            seconds={secondsUntilFull(lives, nextLifeInSeconds) ?? nextLifeInSeconds}
          />
        </View>
      </View>
      <RefillOffer
        refillState={refillState}
        coins={coins}
        onRefill={() => actOnce(buyRefillAndAnnounce)}
      />
    </>
  );
}

function HeartsFull({ onClose }: HeartsStatusContentProps) {
  return (
    <>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={heartsStatusAccessibilityLabel(MAX_LIVES, null)}
        style={styles.status}>
        <HeartRow lives={MAX_LIVES} />
        <GameText tone="dark" style={styles.centered}>
          {ALL_HEARTS_FULL_TEXT}
        </GameText>
      </View>
      <PillButton size="md" label="OK" accessibilityLabel="OK" onPress={onClose} />
    </>
  );
}

/** One heart per slot: filled for each heart the player has, outlined for each missing one. */
function HeartRow({ lives }: { lives: number }) {
  return (
    <View style={styles.heartRow}>
      {HEART_SLOTS.map((slot) => (
        <MaterialCommunityIcons
          key={slot}
          name={slot <= lives ? 'heart' : 'heart-outline'}
          size={COUNTER_ICON_SIZE}
          color={GameColors.redBottom}
        />
      ))}
    </View>
  );
}

type CountdownProps = {
  caption: string;
  seconds: number;
};

/** A caption over an "MM:SS" countdown, in one of two equal columns. */
function Countdown({ caption, seconds }: CountdownProps) {
  return (
    <View style={styles.timer}>
      <GameText variant="label" tone="dark" style={styles.centered}>
        {caption}
      </GameText>
      <GameText variant="heading" tone="dark" numberOfLines={1} style={styles.centered}>
        {formatCountdown(seconds)}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.three,
  },
  heartRow: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  timers: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: Spacing.three,
  },
  timer: {
    flex: 1,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
});
