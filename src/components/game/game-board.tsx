import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { BottleButton, type BottlePour } from '@/components/game/bottle-button';
import { isBottleComplete, type Level } from '@/game';
import { computeBoardLayout } from '@/game-ui/board-layout';
import { getBottleGeometry } from '@/game-ui/bottle-geometry';
import { bottleAccessibilityHint, bottleAccessibilityLabel } from '@/game-ui/bottle-label';
import { POUR_DURATION_MS } from '@/game-ui/constants';
import { getPourPose, type PourPose } from '@/game-ui/pour-pose';
import { type ActivePour, type SessionEvent } from '@/game-ui/session';
import { useBoardFeedback } from '@/game-ui/use-board-feedback';
import { useGameSession } from '@/game-ui/use-game-session';
import { usePlayerSettings } from '@/hooks/use-player';

type GameBoardProps = {
  level: Level;
};

type BoardSize = { width: number; height: number };

const UNMEASURED: BoardSize = { width: 0, height: 0 };

/** The invalid-move token for bottle `index`: the event id when it was the rejected target. */
function shakeTokenFor(event: SessionEvent | null, index: number): number | null {
  return event !== null && event.kind === 'invalid' && event.bottle === index ? event.id : null;
}

/**
 * The celebration token for bottle `index`: the event id when this event completed it, either as
 * an animated pour settling or as a pour applied at once.
 */
function celebrateTokenFor(event: SessionEvent | null, index: number): number | null {
  if (event === null) {
    return null;
  }
  const isCompletion = event.kind === 'settled' || (event.kind === 'pour' && !event.animated);
  return isCompletion && event.completesTarget && event.pour.to === index ? event.id : null;
}

/** Bottle `index`'s part in the active pour, or null when it has none. */
function pourFor(
  activePour: ActivePour | null,
  index: number,
  pose: PourPose | null,
): BottlePour | null {
  if (activePour === null) {
    return null;
  }
  const { id, colour, moved } = activePour;
  if (activePour.from === index) {
    return { role: 'source', id, colour, moved, pose };
  }
  return activePour.to === index ? { role: 'target', id, colour, moved, pose: null } : null;
}

/**
 * The playable board. It measures the space it is given and lays the bottles out in centred rows
 * that always fit, without scrolling or clipping, so the pour flight and sparkles may leave a
 * cell. It runs the session, plays haptics and announcements for each event, and turns the session
 * state into each bottle's props. With Reduce Motion on, pours apply instantly and never lock input.
 */
export function GameBoard({ level }: GameBoardProps) {
  const reduceMotion = useReducedMotion();
  const session = useGameSession(level, { pourDurationMs: reduceMotion ? 0 : POUR_DURATION_MS });
  const { vibration } = usePlayerSettings();
  useBoardFeedback(session.lastEvent, { vibration });
  const [size, setSize] = useState<BoardSize>(UNMEASURED);

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  }

  const { bottles, capacity, selected, status, activePour, lastEvent } = session;
  const isMeasured = size.width > 0 && size.height > 0;
  const layout = computeBoardLayout(bottles.length, size);
  const geometry = getBottleGeometry(layout.bottleWidth, capacity);
  const pose =
    activePour !== null && layout.slots.length > 0
      ? getPourPose({ from: activePour.from, to: activePour.to, layout, boardWidth: size.width })
      : null;
  const cells = isMeasured
    ? layout.slots.map((slot, index) => ({ slot, index, key: `bottle-${index}` }))
    : [];

  return (
    <View style={styles.board} onLayout={handleLayout}>
      {cells.map(({ slot, index, key }) => {
        const bottle = bottles[index];
        return (
          <BottleButton
            key={key}
            index={index}
            bottle={bottle}
            frame={{
              x: slot.x,
              y: slot.y,
              width: layout.cellWidth,
              height: layout.bottleHeight,
            }}
            geometry={geometry}
            isSelected={selected === index}
            pour={pourFor(activePour, index, pose)}
            shakeToken={shakeTokenFor(lastEvent, index)}
            celebrateToken={celebrateTokenFor(lastEvent, index)}
            isComplete={isBottleComplete(bottle, capacity) && activePour?.to !== index}
            disabled={status === 'won'}
            label={bottleAccessibilityLabel(index, bottle, capacity)}
            hint={bottleAccessibilityHint({ index, bottle, capacity, selected, status })}
            reduceMotion={reduceMotion}
            onPress={session.tapBottle}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flex: 1,
  },
});
