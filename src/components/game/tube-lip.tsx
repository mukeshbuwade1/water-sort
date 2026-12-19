import { Ellipse, G, Rect } from 'react-native-svg';

import { GlassColors } from '@/constants/theme';
import { TUBE_LIP, TUBE_WIDTH } from '@/game-ui/bottle-geometry';

/** Widths of the lip's white edge, in tube units: an outline lip's, then a filled lip's. */
const OUTLINE_UNITS = 2;
const FILLED_RIM_UNITS = 1.5;
/** The opening across the lip: inset from its ends, its half-height, and its line's width. */
const OPENING = { inset: 5, ry: 2.2, lineUnits: 1 } as const;
const FILLED_OPENING_OPACITY = 0.55;

type TubeLipProps = {
  /** The id of the lip's gradient, to fill it. Without one, the lip is drawn as an outline. */
  fillGradientId?: string;
};

/**
 * The ring lip on top of a tube, for an `Svg` drawn in tube units. A completed tube's lip is
 * filled with the lip gradient and shows a dark opening. Any other lip, and the ADD slot's, is a
 * white outline over clear glass with a faint opening line, so only a finished tube looks sealed.
 * Decorative.
 */
export function TubeLip({ fillGradientId }: TubeLipProps) {
  const isFilled = fillGradientId !== undefined;
  return (
    <G>
      <Rect
        x={TUBE_LIP.x}
        y={TUBE_LIP.y}
        width={TUBE_LIP.width}
        height={TUBE_LIP.height}
        rx={TUBE_LIP.radius}
        fill={isFilled ? `url(#${fillGradientId})` : GlassColors.glass}
        stroke={GlassColors.rim}
        strokeWidth={isFilled ? FILLED_RIM_UNITS : OUTLINE_UNITS}
      />
      {isFilled ? (
        <Ellipse
          cx={TUBE_WIDTH / 2}
          cy={TUBE_LIP.y + TUBE_LIP.height / 2}
          rx={TUBE_LIP.width / 2 - OPENING.inset}
          ry={OPENING.ry}
          fill={GlassColors.lipOpening}
          fillOpacity={FILLED_OPENING_OPACITY}
        />
      ) : (
        <Ellipse
          cx={TUBE_WIDTH / 2}
          cy={TUBE_LIP.y + TUBE_LIP.height / 2}
          rx={TUBE_LIP.width / 2 - OPENING.inset}
          ry={OPENING.ry}
          fill="none"
          stroke={GlassColors.highlightFaint}
          strokeWidth={OPENING.lineUnits}
        />
      )}
    </G>
  );
}
