import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, LiquidColors, Radius, Shadows, Spacing } from '@/constants/theme';
import {
  avatarColorIndex,
  avatarLetter,
  avatarLetterTone,
  YOU_TAG_TEXT,
} from '@/game-ui/leaderboard-model';

type LeaderboardAvatarProps = {
  name: string;
  /** Outer diameter, ring included. */
  size: number;
  /** A `GameColors` token. */
  ringColor: string;
  /** Adds the YOU tag over the bottom of the circle. */
  showYouTag: boolean;
};

/** From this size up the ring is the thick one. */
const THICK_RING_FROM_SIZE = 48;
const RING_WIDTH_THICK = 3;
const RING_WIDTH_THIN = 2;
const LETTER_SIZE_RATIO = 0.5;
const LETTER_LINE_HEIGHT_RATIO = 0.625;
const TAG_HEIGHT = 22;
const TAG_BORDER_WIDTH = 2;
/** How far the tag's bottom edge sits below the circle's outer bottom edge. */
const TAG_DROP = 8;
/** The tag's slot reaches this far past each side of the circle, so "YOU" never wraps. */
const TAG_SLOT_OVERHANG = Spacing.three;

/**
 * A letter avatar: the name's first letter on a circle in the name's liquid colour, in white or ink,
 * whichever reads better. The player's avatar can carry the ink-and-gold YOU tag, positioned
 * absolutely so it never changes the avatar's size. Decorative, so it is hidden from screen readers.
 */
export function LeaderboardAvatar({ name, size, ringColor, showYouTag }: LeaderboardAvatarProps) {
  const colorIndex = avatarColorIndex(name);
  const frameStyle = { width: size, height: size };
  const circleStyle = {
    borderRadius: size / 2,
    borderWidth: size >= THICK_RING_FROM_SIZE ? RING_WIDTH_THICK : RING_WIDTH_THIN,
    borderColor: ringColor,
    backgroundColor: LiquidColors[colorIndex].color,
  };
  const letterStyle = {
    fontSize: Math.round(size * LETTER_SIZE_RATIO),
    lineHeight: Math.round(size * LETTER_LINE_HEIGHT_RATIO),
  };

  return (
    <View aria-hidden style={frameStyle}>
      <View style={[styles.circle, circleStyle]}>
        <GameText
          tone={avatarLetterTone(colorIndex)}
          numberOfLines={1}
          style={[styles.letter, letterStyle]}>
          {avatarLetter(name)}
        </GameText>
      </View>
      {showYouTag ? (
        <View style={styles.tagSlot}>
          <View style={styles.tag}>
            <GameText variant="label" numberOfLines={1}>
              {YOU_TAG_TEXT}
            </GameText>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    textAlign: 'center',
  },
  tagSlot: {
    position: 'absolute',
    left: -TAG_SLOT_OVERHANG,
    right: -TAG_SLOT_OVERHANG,
    bottom: -TAG_DROP,
    alignItems: 'center',
  },
  tag: {
    minHeight: TAG_HEIGHT,
    paddingHorizontal: Spacing.two,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: TAG_BORDER_WIDTH,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.ink,
    boxShadow: Shadows.raised,
  },
});
