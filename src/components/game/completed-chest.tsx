import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { LevelChestArt } from '@/components/level-chest/level-chest-art';
import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { HeartIcon } from '@/components/ui/heart-icon';
import { GameColors, Motion, Spacing } from '@/constants/theme';
import { CHEST_LID_OPEN_MS } from '@/game-ui/constants';
import {
  chestTimeline,
  levelChestCoinsText,
  levelChestHeartsText,
  levelChestLabel,
} from '@/game-ui/level-chest-model';
import { useEntrance } from '@/game-ui/use-entrance';
import { type LevelChest } from '@/rewards/level-chest';

type CompletedChestProps = {
  chest: LevelChest;
  /** The win also paid a streak bonus: the chest waits for its count (Table T). */
  hasStreakBonus: boolean;
  reduceMotion: boolean;
};

/** The chest art's size by kind, in points. */
const ART_SIZE = { level: 84, big: 100 } as const;
/** The closed chest pops in from this scale. */
const CHEST_POP_FROM = 0.6;
/** The payout row rises this far into place as the chest opens. */
const PAYOUT_RISE = 12;
const PAYOUT_ICON_SIZE = 24;
const TEXT_MIN_FONT_SCALE = 0.6;
/** The body's pulse as the chest opens: up to this scale and back, over the lid's opening. */
const BODY_PULSE_SCALE = 1.06;
const OPEN_EASING = Easing.out(Easing.cubic);

/**
 * The chest's opening: `openProgress` runs from 0 to 1 over `CHEST_LID_OPEN_MS` at `openAtMs`, and
 * the body pulses once at the same moment. Under Reduce Motion the chest starts open and nothing
 * animates. Reanimated cancels both animations on unmount.
 */
function useChestOpening(openAtMs: number, reduceMotion: boolean) {
  const openProgress = useSharedValue<number>(reduceMotion ? 1 : 0);
  const bodyScale = useSharedValue<number>(1);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const half = { duration: CHEST_LID_OPEN_MS / 2 };
    openProgress.set(
      withDelay(openAtMs, withTiming(1, { duration: CHEST_LID_OPEN_MS, easing: OPEN_EASING })),
    );
    bodyScale.set(
      withDelay(openAtMs, withSequence(withTiming(BODY_PULSE_SCALE, half), withTiming(1, half))),
    );
  }, [bodyScale, openAtMs, openProgress, reduceMotion]);

  return { openProgress, bodyScale };
}

/**
 * COMPLETED!'s level chest under the reward: the chest art with a payout row under it, read as one
 * element (`Level chest: 50 coins`). It is laid out at full size from the first frame and stays
 * transparent until the closed chest pops in at `revealAtMs`; at `openAtMs` the lid lifts, the
 * glow blooms, the body pulses and the payout row rises in (Table T). Under Reduce Motion the first
 * frame shows it open, with the payout row.
 */
export function CompletedChest({ chest, hasStreakBonus, reduceMotion }: CompletedChestProps) {
  const { revealAtMs, openAtMs } = chestTimeline(hasStreakBonus);
  const pop = useEntrance({
    reduceMotion,
    delayMs: revealAtMs,
    popFrom: CHEST_POP_FROM,
    durationMs: Motion.panelFadeMs,
  });
  const payout = useEntrance({
    reduceMotion,
    delayMs: openAtMs,
    durationMs: Motion.overlayRiseMs,
    riseFrom: PAYOUT_RISE,
  });
  const { openProgress, bodyScale } = useChestOpening(openAtMs, reduceMotion);
  const heartsText = levelChestHeartsText(chest);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={levelChestLabel(chest)}
      style={styles.block}>
      <Animated.View style={pop}>
        <LevelChestArt
          kind={chest.kind}
          size={ART_SIZE[chest.kind]}
          openProgress={openProgress}
          bodyScale={bodyScale}
        />
      </Animated.View>
      <Animated.View aria-hidden style={[styles.payout, payout]}>
        <View style={styles.item}>
          <CoinIcon size={PAYOUT_ICON_SIZE} />
          <GameText
            variant="body"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={TEXT_MIN_FONT_SCALE}
            style={[styles.text, styles.coins]}>
            {levelChestCoinsText(chest)}
          </GameText>
        </View>
        {heartsText === null ? null : (
          <View style={styles.item}>
            <HeartIcon size={PAYOUT_ICON_SIZE} />
            <GameText
              variant="body"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={TEXT_MIN_FONT_SCALE}
              style={styles.text}>
              {heartsText}
            </GameText>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.two,
  },
  payout: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  item: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  text: {
    flexShrink: 1,
  },
  coins: {
    color: GameColors.gold,
  },
});
