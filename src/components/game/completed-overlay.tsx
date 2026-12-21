import { Button, Chip, Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompletedChest } from '@/components/game/completed-chest';
import { CompletedReward } from '@/components/game/completed-reward';
import { WinStars } from '@/components/game/win-stars';
import { Motion } from '@/constants/theme';
import {
  helpersText,
  levelCompleteTitle,
  movesText,
  nextLevelLabel,
  winPraiseText,
} from '@/game-ui/completed-model';
import { useDoubleCoinsOffer } from '@/game-ui/use-double-coins-offer';
import { useEntrance } from '@/game-ui/use-entrance';
import { RESULT_BUTTONS_DELAY_MS, useResultFocus } from '@/game-ui/use-result-focus';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';
import { SquareIconButton } from '@/kit/square-icon-button';
import { type StarRating } from '@/player/types';
import { type LevelChest } from '@/rewards/level-chest';

type CompletedOverlayProps = {
  level: number;
  stars: StarRating;
  coins: number;
  /** Pours in the winning attempt. */
  moves: number;
  /** Undos and added bottles in the winning attempt. */
  helperUses: number;
  /** The win streak bonus paid on top of `coins`, or null for none. */
  streakBonus: StreakBonus | null;
  /** The level chest paid on top of `coins`, or null for none. */
  chest: LevelChest | null;
  reduceMotion: boolean;
  /** Opens the next level, or goes Home after the last one. */
  onContinue: () => void;
  onHome: () => void;
  /** Called once focus is on the title, to announce the result. */
  onShown: () => void;
};

const CARD_MAX_WIDTH = 360;
const CHIP_ICON_SIZE = 16;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      borderRadius: t.radius.card + 8,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.line,
      backgroundColor: t.colors.surface,
      overflow: 'hidden',
    },
    content: {
      alignItems: 'center',
      gap: t.space.md,
      paddingHorizontal: t.space.xl,
      paddingTop: t.space.lg,
      paddingBottom: t.space.xl,
    },
    titles: { alignSelf: 'stretch', alignItems: 'center', gap: t.space.xs },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.space.sm },
    buttons: { alignSelf: 'stretch', gap: t.space.md },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: t.space.md },
    next: { flex: 1 },
  });

/**
 * The level complete popup, in the house style Word Search shares: a dark card whatever the phone's
 * setting, three stars over gold rays, "Level 7 complete!" and what the stars mean, chips for the
 * moves and helpers, the coin reward (with the win streak line, and the level chest under it when
 * the win paid one), then Home beside Next level. The reward, any bonus and any chest are already
 * paid when it shows; a replay pays none, so it shows no reward. While a rewarded ad is loaded, a
 * button over the row offers to double the level reward, and once its ad pays the reward shows the
 * new total. Focus moves to the title once the card is in, and its buttons act at most once.
 * Render it inside `DarkKitTheme`.
 */
export function CompletedOverlay({
  level,
  stars,
  coins,
  moves,
  helperUses,
  streakBonus,
  chest,
  reduceMotion,
  onContinue,
  onHome,
  onShown,
}: CompletedOverlayProps) {
  const styles = useThemedStyles(makeStyles);
  const titleRef = useRef<ViewInstance>(null);
  const actOnce = useActOnce();
  const { shownCoins, offer } = useDoubleCoinsOffer(coins);
  const sizeStyle = useCardSize();
  const entrance = useEntrance({
    reduceMotion,
    popFrom: Motion.panelFromScale,
    durationMs: Motion.panelFadeMs,
  });
  const buttonsEntrance = useEntrance({
    reduceMotion,
    delayMs: RESULT_BUTTONS_DELAY_MS,
    durationMs: Motion.panelFadeMs,
  });
  useResultFocus(titleRef, reduceMotion, onShown);
  const title = levelCompleteTitle(level);

  return (
    <Animated.View accessibilityViewIsModal style={[styles.card, sizeStyle, entrance]}>
      <ScrollView bounces={false} contentContainerStyle={styles.content}>
        <WinStars stars={stars} reduceMotion={reduceMotion} />
        <View style={styles.titles}>
          <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title}>
            <Text variant="display" align="center">
              {title}
            </Text>
          </View>
          <Text tone="muted" align="center">
            {winPraiseText(stars)}
          </Text>
        </View>
        <View style={styles.chips}>
          <Chip
            label={movesText(moves)}
            leading={<Icon name="check" size={CHIP_ICON_SIZE} color="success" />}
          />
          <Chip
            label={helpersText(helperUses)}
            leading={<Icon name="hint" size={CHIP_ICON_SIZE} color="accentText" />}
          />
        </View>
        <CompletedReward
          coins={shownCoins}
          streakBonus={streakBonus}
          chest={chest}
          reduceMotion={reduceMotion}
        />
        {chest === null ? null : (
          <CompletedChest
            chest={chest}
            hasStreakBonus={streakBonus !== null}
            reduceMotion={reduceMotion}
          />
        )}
        <Animated.View style={[styles.buttons, buttonsEntrance]}>
          {offer === null ? null : (
            <Button
              variant="secondary"
              icon="video"
              label={offer.label}
              accessibilityHint={offer.accessibilityLabel}
              disabled={offer.disabled}
              onPress={offer.onPress}
            />
          )}
          <View style={styles.row}>
            <SquareIconButton icon="home" label="Home" onPress={() => actOnce(onHome)} />
            <View style={styles.next}>
              <Button
                label={nextLevelLabel(level)}
                icon="play"
                feedback="start"
                onPress={() => actOnce(onContinue)}
              />
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </Animated.View>
  );
}

/** As wide as a popup, and no taller than the space between the safe areas. */
function useCardSize() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return {
    width: Math.min(width - 32, CARD_MAX_WIDTH),
    maxHeight: height - insets.top - insets.bottom - 32,
  };
}
