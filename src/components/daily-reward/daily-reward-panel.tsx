import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { logEvent } from '@/analytics';
import { DailyRewardTrack } from '@/components/daily-reward/daily-reward-track';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing } from '@/constants/theme';
import { DAILY_REWARD_TITLE, getDailyRewardView } from '@/game-ui/daily-reward-model';
import { markDailyRewardShownOn } from '@/game-ui/daily-reward-session';
import { useDailyRewardClaim } from '@/game-ui/use-daily-reward-claim';
import { useMountValue } from '@/hooks/use-mount-value';
import { useRewards } from '@/hooks/use-player';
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
 * The panel's body, mounted on each open: the message, the coin counter, the week and CLAIM (or
 * OK). Its date and the remote settings are read once, on mount; the reward progress follows the
 * store, so a claim ticks the day and turns CLAIM into OK.
 */
function DailyRewardContent({ onClose }: { onClose: () => void }) {
  const today = useMountValue(readToday);
  const settings = useMountValue(getRemoteSettings);
  const rewards = useRewards();
  const view = getDailyRewardView(rewards, today, settings);
  const claimableDay = useMountValue(() => (view.canClaim ? view.dayIndex + 1 : null));
  useDailyRewardShown(today, claimableDay);
  const { claim, claimedDayIndex } = useDailyRewardClaim(onClose);
  const { action } = view;

  return (
    <View style={styles.column}>
      <View style={styles.header}>
        <GameText tone="dark" style={styles.message}>
          {view.message}
        </GameText>
        <PlayerCoinCounter />
      </View>
      <DailyRewardTrack tiles={view.tiles} poppingDayIndex={claimedDayIndex} />
      <PillButton
        size="md"
        variant="green"
        label={action.label}
        accessibilityLabel={action.accessibilityLabel}
        onPress={action.kind === 'claim' ? claim : onClose}
      />
    </View>
  );
}

/**
 * DAILY REWARD: the seven-day track on Home, opened by itself once a day or from the calendar
 * button. CLAIM pays today's coins while the counters count up, then the panel closes by itself.
 */
export function DailyRewardPanel({ visible, onClose }: DailyRewardPanelProps) {
  return (
    <GamePanel visible={visible} title={DAILY_REWARD_TITLE} scrollable onClose={onClose}>
      <DailyRewardContent onClose={onClose} />
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  column: {
    alignSelf: 'stretch',
    gap: Spacing.three,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  message: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
});
