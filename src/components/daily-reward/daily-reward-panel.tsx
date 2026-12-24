import { Button, CoinPill, Text } from '@mukeshbuwade1/game-ui';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { logEvent } from '@/analytics';
import { DailyRewardTrack } from '@/components/daily-reward/daily-reward-track';
import { DAILY_REWARD_TITLE, getDailyRewardView } from '@/game-ui/daily-reward-model';
import { markDailyRewardShownOn } from '@/game-ui/daily-reward-session';
import { useDailyRewardClaim } from '@/game-ui/use-daily-reward-claim';
import { useMountValue } from '@/hooks/use-mount-value';
import { useCoins, useRewards } from '@/hooks/use-player';
import { KitPopup } from '@/kit/kit-popup';
import { getRemoteSettings } from '@/remote-settings';
import { toLocalDateString } from '@/utils/local-date';

type DailyRewardPanelProps = {
  visible: boolean;
  /** The close button, Android back, Escape, OK, and the close after a claim. */
  onClose: () => void;
};

function readToday(): string {
  return toLocalDateString(Date.now());
}

/**
 * Records the open in the session (so the panel does not open by itself again today) and, when
 * today's reward was claimable at mount, logs `daily_reward_shown` with that day, once per mount.
 * A Modal does not render its hidden children, so this runs each time the panel opens.
 */
function useDailyRewardShown(today: string, claimableDay: number | null) {
  const hasLoggedRef = useRef(false);

  useEffect(() => {
    markDailyRewardShownOn(today);
    if (hasLoggedRef.current || claimableDay === null) {
      return;
    }
    hasLoggedRef.current = true;
    logEvent('daily_reward_shown', { day: claimableDay });
  }, [claimableDay, today]);
}

/**
 * The popup's body, mounted on each open: the message, the coins, the week and Claim (or OK). Its
 * date and the remote settings are read once, on mount; the reward progress follows the store, so a
 * claim ticks the day, counts the coins up and turns Claim into OK.
 */
function DailyRewardContent({ onClose }: { onClose: () => void }) {
  const today = useMountValue(readToday);
  const settings = useMountValue(getRemoteSettings);
  const rewards = useRewards();
  const coins = useCoins();
  const view = getDailyRewardView(rewards, today, settings);
  const claimableDay = useMountValue(() => (view.canClaim ? view.dayIndex + 1 : null));
  useDailyRewardShown(today, claimableDay);
  const { claim, claimedDayIndex } = useDailyRewardClaim(onClose);
  const { action } = view;

  return (
    <>
      <View style={styles.header}>
        <Text tone="muted" align="center">
          {view.message}
        </Text>
        <CoinPill amount={coins} />
      </View>
      <DailyRewardTrack tiles={view.tiles} poppingDayIndex={claimedDayIndex} />
      <Button
        label={action.label}
        icon={action.kind === 'claim' ? 'gift' : undefined}
        // The coin pill plays the coin sound as the claim lands.
        feedback={action.kind === 'claim' ? null : 'tap'}
        onPress={action.kind === 'claim' ? claim : onClose}
      />
    </>
  );
}

/**
 * The daily reward popup: the seven-day week over Home, opened by itself once a day or from Home's
 * daily reward card. Claim pays today's coins while the coins count up, then it closes by itself.
 */
export function DailyRewardPanel({ visible, onClose }: DailyRewardPanelProps) {
  return (
    <KitPopup visible={visible} title={DAILY_REWARD_TITLE} onClose={onClose}>
      <DailyRewardContent onClose={onClose} />
    </KitPopup>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: 8 },
});
