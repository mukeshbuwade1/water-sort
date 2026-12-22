import { Button, Chip, Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useRef } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import Animated from 'react-native-reanimated';

import { ResultButtons, ResultCard } from '@/components/game/result-overlay-parts';
import { StreakSaverRow } from '@/components/game/streak-saver-row';
import { type FailReason } from '@/game-ui/level-outcome';
import { useEntrance } from '@/game-ui/use-entrance';
import { useResultFocus } from '@/game-ui/use-result-focus';
import { type StreakSaverState } from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';
import { SquareIconButton } from '@/kit/square-icon-button';

type FailedOverlayProps = {
  reason: FailReason;
  /** The win streak saver for this attempt, or null for none. */
  saver: StreakSaverState | null;
  reduceMotion: boolean;
  onHome: () => void;
  /** Restarts the level with a heart, or shows OUT OF HEARTS without one. */
  onTryAgain: () => void;
  /** Keep streak; false when nothing was bought. */
  onKeepStreak: () => boolean;
  /** Get coins: the Shop over the level. */
  onGetCoins: () => void;
  /** Called once focus is on the title, to announce the result (and play the haptic). */
  onShown: () => void;
};

const TITLE = 'Level failed';

const REASON_TEXT: Record<FailReason, string> = {
  timeout: "Time's up! The level ran out of time.",
  gaveUp: 'You gave up on this level.',
};

const BADGE_SIZE = 72;
const HEART_SIZE = 36;
const CHIP_ICON_SIZE = 16;
/** The broken heart springs down from this scale. */
const HEART_POP_FROM = 1.3;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    badge: {
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      borderRadius: BADGE_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.dangerSoft,
    },
    titles: { alignSelf: 'stretch', alignItems: 'center', gap: t.space.xs },
    // The kit's Chip pins itself to the start of a column, so a row centres it.
    chip: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center' },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: t.space.md },
    grow: { flex: 1 },
  });

/**
 * The level failed popup, in the house style of the level complete one: a dark card whatever the
 * phone's setting, a broken heart, the title and why the level failed, a chip for the heart it
 * cost, the win streak saver when one is offered or was just bought, then Home beside Try again
 * (the quiet button while the saver is offered, so Keep streak leads).
 * The heart is already spent when this shows. Focus moves to the title once the card is in,
 * including each time this returns from Out of hearts or the Shop; the buttons act at most once
 * per showing. Render it inside `DarkKitTheme`.
 */
export function FailedOverlay({
  reason,
  saver,
  reduceMotion,
  onHome,
  onTryAgain,
  onKeepStreak,
  onGetCoins,
  onShown,
}: FailedOverlayProps) {
  const styles = useThemedStyles(makeStyles);
  const titleRef = useRef<ViewInstance>(null);
  const actOnce = useActOnce();
  const heartEntrance = useEntrance({ reduceMotion, popFrom: HEART_POP_FROM });
  // While the saver waits for an answer, Keep streak is the main action and Try again steps back.
  const isSaverOffered = saver?.status === 'offered';
  useResultFocus(titleRef, reduceMotion, onShown);

  return (
    <ResultCard reduceMotion={reduceMotion}>
      <Animated.View aria-hidden style={[styles.badge, heartEntrance]}>
        <Icon name="heartBroken" size={HEART_SIZE} color="danger" />
      </Animated.View>
      <View style={styles.titles}>
        <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={TITLE}>
          <Text variant="display" align="center">
            {TITLE}
          </Text>
        </View>
        <Text tone="muted" align="center">
          {REASON_TEXT[reason]}
        </Text>
      </View>
      <View style={styles.chip}>
        <Chip
          label="You lost 1 heart"
          leading={<Icon name="heart" size={CHIP_ICON_SIZE} color="danger" filled />}
        />
      </View>
      {saver === null ? null : (
        <StreakSaverRow
          saver={saver}
          reduceMotion={reduceMotion}
          onKeep={onKeepStreak}
          onGetCoins={onGetCoins}
        />
      )}
      <ResultButtons reduceMotion={reduceMotion}>
        <View style={styles.row}>
          <SquareIconButton icon="home" label="Home" onPress={() => actOnce(onHome)} />
          <View style={styles.grow}>
            <Button
              label="Try again"
              variant={isSaverOffered ? 'secondary' : 'primary'}
              icon="restart"
              feedback="start"
              onPress={() => actOnce(onTryAgain)}
            />
          </View>
        </View>
      </ResultButtons>
    </ResultCard>
  );
}
