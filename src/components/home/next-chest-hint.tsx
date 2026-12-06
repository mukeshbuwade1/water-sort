import { StyleSheet, View } from 'react-native';

import { LevelChestIcon } from '@/components/level-chest/level-chest-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';
import { nextChestHint } from '@/game-ui/level-chest-model';
import { useBestStars, useCurrentLevel, useRewards } from '@/hooks/use-player';
import { hasCompletedLevel } from '@/player/progress';
import { getRemoteSettings } from '@/remote-settings';
import { getNextLevelChest } from '@/rewards/level-chest';

type NextChestHintProps = {
  /** The pill is never wider than this: the PLAY slot's width. */
  maxWidth: number;
};

const PILL_MIN_HEIGHT = 36;
const PILL_BORDER = 2;
const ICON_SIZE = 28;
const TEXT_MIN_FONT_SCALE = 0.7;

/**
 * Home's next-chest hint under PLAY, `Chest in 3 levels` (or `Big chest in 10 levels` with the
 * gold chest), on an ink pill with a gold rim like the level header's streak chip. It counts the
 * level PLAY opens. Read as one text element; display-only. It updates as soon as the current
 * level, the best stars or the paid chest level change (a win, a cloud merge), and renders nothing,
 * taking no space, when no chest is left up to the last level.
 */
export function NextChestHint({ maxWidth }: NextChestHintProps) {
  const currentLevel = useCurrentLevel();
  const { chestLevel } = useRewards();
  const bestStars = useBestStars();
  const hint = nextChestHint(
    getNextLevelChest({
      currentLevel,
      isCurrentLevelCompleted: hasCompletedLevel({ bestStars }, currentLevel),
      chestLevel,
      settings: getRemoteSettings(),
    }),
  );
  if (hint === null) {
    return null;
  }

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={hint.accessibilityLabel}
      style={[styles.pill, { maxWidth }]}>
      <LevelChestIcon kind={hint.kind} size={ICON_SIZE} />
      <GameText
        variant="body"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={TEXT_MIN_FONT_SCALE}
        style={styles.text}>
        {hint.text}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'center',
    minHeight: PILL_MIN_HEIGHT,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: PILL_BORDER,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.ink,
    boxShadow: Shadows.raised,
  },
  text: {
    flexShrink: 1,
  },
});
