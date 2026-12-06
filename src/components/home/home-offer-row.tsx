import { StyleSheet, View } from 'react-native';

import { DailyRewardButton } from '@/components/daily-reward/daily-reward-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';

type HomeOfferRowProps = {
  /** Today's daily reward can be claimed (the calendar button's dot). */
  canClaimDaily: boolean;
  onDaily: () => void;
  /** NO ADS shows only in builds with ads, until No Ads is owned. */
  showNoAds: boolean;
  onNoAds: () => void;
};

/**
 * The row under Home's header: the calendar button on the left, always, and NO ADS (which leads to
 * the Shop) at the right end when it is offered.
 */
export function HomeOfferRow({ canClaimDaily, onDaily, showNoAds, onNoAds }: HomeOfferRowProps) {
  return (
    <View style={styles.row}>
      <DailyRewardButton canClaim={canClaimDaily} onPress={onDaily} />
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
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
});
