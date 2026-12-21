import { Button, Icon, Text } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { buyRefillAndAnnounce, RefillOffer } from '@/components/hearts/refill-offer';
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
const HEART_SIZE = 32;
/** Heart slots 1 to MAX_LIVES; a slot is filled when the player has at least that many hearts. */
const HEART_SLOTS = Array.from({ length: MAX_LIVES }, (_, index) => index + 1);

/**
 * The body of Home's Hearts popup when it opens with at least one heart. Below full it shows the
 * hearts, the countdowns to the next heart and to all of them (both tick each second) and Refill;
 * a successful Refill keeps the popup open and turns it into the full view. At full it says so and
 * offers OK. Refill buys at most once while the content is shown.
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
        <Text tone="muted" align="center">
          {heartsCountText(lives)}
        </Text>
        <View style={styles.timers}>
          <Countdown caption="Next heart in" seconds={nextLifeInSeconds} />
          <Countdown
            caption="All full in"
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
        <Text tone="muted" align="center">
          {ALL_HEARTS_FULL_TEXT}
        </Text>
      </View>
      <Button label="OK" onPress={onClose} />
    </>
  );
}

/** One heart per slot: filled for each heart the player has, outlined for each missing one. */
function HeartRow({ lives }: { lives: number }) {
  return (
    <View style={styles.heartRow}>
      {HEART_SLOTS.map((slot) => (
        <Icon key={slot} name="heart" size={HEART_SIZE} color="danger" filled={slot <= lives} />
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
      <Text variant="label" tone="muted" align="center">
        {caption}
      </Text>
      <Text variant="title" align="center" numberOfLines={1}>
        {formatCountdown(seconds)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 12,
  },
  heartRow: {
    flexDirection: 'row',
    gap: 4,
  },
  timers: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 12,
  },
  timer: {
    flex: 1,
    alignItems: 'center',
  },
});
