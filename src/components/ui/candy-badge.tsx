import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Stop } from 'react-native-svg';

import { GameIcon, type IconName } from '@/components/ui/game-icon';
import {
  BadgeColors,
  type BadgeColorName,
  GameColors,
  GlossColors,
  RingColors,
} from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

/** The badge is drawn on a 56-unit square: the face, the edge below it and the glyph's box. */
const DOME_BOX = 56;
const DOME = { cx: 28, cy: 27, r: 24, edgeDrop: 3.5 } as const;
const DOME_GLOSS = { cy: 15, rx: 15, ry: 7 } as const;
const GLYPH_BOX = { left: 13, top: 12, size: 30 } as const;
/** With a ring: the tan ring takes the outside and a smaller dome sits in it. */
const RING = { r: 25.5, edgeDrop: 3 } as const;
const RINGED_DOME = { cx: 28, cy: 27, r: 21, edgeDrop: 1.5 } as const;
const RINGED_GLOSS = { cy: 16, rx: 13, ry: 6 } as const;
const RINGED_GLYPH_BOX = { left: 14, top: 13, size: 28 } as const;

type CandyBadgeProps = {
  /** Width and height in points. */
  size: number;
  variant: BadgeColorName;
  icon: IconName;
  /** Puts the dome inside a tan ring, as on the header buttons. */
  ringed?: boolean;
};

/**
 * A Candy Glass badge: a domed gradient face on its darker edge, a gloss oval and a centred white
 * glyph. Decorative: the button or card that shows it carries the label.
 */
export function CandyBadge({ size, variant, icon, ringed = false }: CandyBadgeProps) {
  const gradientId = useSvgId('dome');
  const ringId = useSvgId('ring');
  const colors = BadgeColors[variant];
  const unit = size / DOME_BOX;
  const dome = ringed ? RINGED_DOME : DOME;
  const gloss = ringed ? RINGED_GLOSS : DOME_GLOSS;
  const glyphBox = ringed ? RINGED_GLYPH_BOX : GLYPH_BOX;
  const boxStyle = { width: size, height: size };
  const glyphStyle = {
    left: glyphBox.left * unit,
    top: glyphBox.top * unit,
  };

  return (
    <View aria-hidden style={boxStyle}>
      <Svg width={size} height={size} viewBox={`0 0 ${DOME_BOX} ${DOME_BOX}`}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.top} />
            <Stop offset="1" stopColor={colors.bottom} />
          </LinearGradient>
          <LinearGradient id={ringId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={RingColors.top} />
            <Stop offset="1" stopColor={RingColors.bottom} />
          </LinearGradient>
        </Defs>
        {ringed ? (
          <>
            <Circle cx={dome.cx} cy={dome.cy + RING.edgeDrop} r={RING.r} fill={RingColors.edge} />
            <Circle cx={dome.cx} cy={dome.cy} r={RING.r} fill={`url(#${ringId})`} />
          </>
        ) : null}
        <Circle cx={dome.cx} cy={dome.cy + dome.edgeDrop} r={dome.r} fill={colors.edge} />
        <Circle cx={dome.cx} cy={dome.cy} r={dome.r} fill={`url(#${gradientId})`} />
        <Ellipse cx={dome.cx} cy={gloss.cy} rx={gloss.rx} ry={gloss.ry} fill={GlossColors.dome} />
      </Svg>
      <View style={[styles.glyph, glyphStyle]}>
        <GameIcon
          name={icon}
          size={glyphBox.size * unit}
          color={GameColors.white}
          knockColor={colors.knock}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glyph: {
    position: 'absolute',
  },
});
