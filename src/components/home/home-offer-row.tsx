import { StyleSheet, View } from 'react-native';

import { DailyRewardButton } from '@/components/daily-reward/daily-reward-button';
import { PlayerStreakCounter } from '@/components/streak/streak-counter';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { Spacing } from '@/constants/theme';

type HomeOfferRowProps = {
  /** Today's daily reward can be claimed (the calendar button's dot). */
  canClaimDaily: boolean;
  onDaily: () => void;
  /** NO ADS shows only in builds with ads, until No Ads is owned. */
  showNoAds: boolean;
  onNoAds: () => void;
};

/**
 * The row under Home's header: the calendar button on the left, always, and at the right end the
 * win streak counter (while there is a streak) followed by NO ADS (which leads to the Shop) when it
 * is offered.
 */
export function HomeOfferRow({ canClaimDaily, onDaily, showNoAds, onNoAds }: HomeOfferRowProps) {
  return (
    <View style={styles.row}>
      <DailyRewardButton canClaim={canClaimDaily} onPress={onDaily} />
      <View style={styles.end}>
        <PlayerStreakCounter />
        {showNoAds ? (
          <RoundIconButton
            size="lg"
            variant="pink"
            icon="advertisements-off"
            badge="NO ADS"
            accessibilityLabel="No ads"
            onPress={onNoAds}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  end: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
});
