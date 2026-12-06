import Svg, { Defs } from 'react-native-svg';

import {
  ChestBodyShapes,
  ChestFaceGradient,
  ChestGemGradient,
  ChestLidShapes,
  ChestSparkles,
  type LevelChestKind,
} from '@/components/level-chest/level-chest-shapes';
import { useSvgId } from '@/hooks/use-svg-id';

type LevelChestIconProps = {
  kind: LevelChestKind;
  /** Width and height in points. */
  size: number;
};

/** The closed chest (and the big chest's sparkles), without the headroom the opening art keeps. */
const ICON_VIEW_BOX = '4 13 56 56';

/**
 * A static, closed level chest: violet with gold trim, or the gold big chest with violet trim, a
 * pink gem and sparkles. Its view box is cropped to the closed chest, so it fills its box.
 * Decorative, so it is hidden from screen readers; whatever shows it carries the label.
 */
export function LevelChestIcon({ kind, size }: LevelChestIconProps) {
  const faceId = useSvgId('chest-icon-face');
  const gemId = useSvgId('chest-icon-gem');

  return (
    <Svg aria-hidden width={size} height={size} viewBox={ICON_VIEW_BOX}>
      <Defs>
        <ChestFaceGradient id={faceId} kind={kind} />
        <ChestGemGradient id={gemId} />
      </Defs>
      <ChestBodyShapes kind={kind} faceId={faceId} />
      <ChestLidShapes kind={kind} faceId={faceId} gemId={gemId} />
      {kind === 'big' ? <ChestSparkles /> : null}
    </Svg>
  );
}
