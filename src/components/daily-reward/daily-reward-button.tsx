import { StyleSheet, View } from 'react-native';

import { RoundIconButton } from '@/components/ui/round-icon-button';
import { GameColors } from '@/constants/theme';
import { DAILY_REWARD_BUTTON_CAPTION, dailyRewardButtonLabel } from '@/game-ui/daily-reward-model';

type DailyRewardButtonProps = {
  /** Today's reward is waiting: shows the dot and says so to screen readers. */
  canClaim: boolean;
  onPress: () => void;
};

/** The `lg` RoundIconButton's disc. */
const DISC_SIZE = 64;
const DOT_SIZE = 16;
const DOT_BORDER = 2;

/**
 * Home's calendar button: opens DAILY REWARD in whatever state it is. While today's reward can be
 * claimed, a red dot sits on the disc's top-right, inside the button's bounds; it takes no touches
 * and is hidden from screen readers, because the label says it.
 */
export function DailyRewardButton({ canClaim, onPress }: DailyRewardButtonProps) {
  return (
    <View style={styles.wrapper}>
      <RoundIconButton
        size="lg"
        variant="mint"
        icon="calendar-star"
        badge={DAILY_REWARD_BUTTON_CAPTION}
        accessibilityLabel={dailyRewardButtonLabel(canClaim)}
        onPress={onPress}
      />
      {canClaim ? <View aria-hidden pointerEvents="none" style={styles.dot} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'flex-start',
  },
  dot: {
    position: 'absolute',
    top: 0,
    // The disc is centred in the button, so its right edge is half a disc right of the centre.
    left: '50%',
    marginLeft: DISC_SIZE / 2 - DOT_SIZE,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: DOT_BORDER,
    borderColor: GameColors.white,
    backgroundColor: GameColors.redTop,
  },
});
