import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { AddBottleSlot } from '@/components/game/add-bottle-slot';
import { BottleButton, type BottlePour } from '@/components/game/bottle-button';
import { isBottleComplete, type Move } from '@/game';
import { type BoardLayout, computeBoardLayout } from '@/game-ui/board-layout';
import { getBottleGeometry } from '@/game-ui/bottle-geometry';
import { bottleAccessibilityHint, bottleAccessibilityLabel } from '@/game-ui/bottle-label';
import { hintLabelSuffix, hintRoleFor } from '@/game-ui/hint';
import { getPourPose, type PourPose } from '@/game-ui/pour-pose';
import { type ActivePour, type SessionEvent } from '@/game-ui/session';
import { type GameSession } from '@/game-ui/use-game-session';

/** The dashed Add Bottle cell after the last bottle. */
type AddBottleSlotCell = {
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

type GameBoardProps = {
  session: GameSession;
  reduceMotion: boolean;
  /** Shown while a bottle can still be added this attempt; null hides it. */
  addBottleSlot: AddBottleSlotCell | null;
  /** The pour a bought hint points at; null for none. */
  hint: Move | null;
};

type BoardSize = { width: number; height: number };

type CellFrame = { x: number; y: number; width: number; height: number };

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

/** The touch cell at `slot`: a cell wide and a bottle tall. */
function frameFor(slot: { x: number; y: number }, layout: BoardLayout): CellFrame {
  return { x: slot.x, y: slot.y, width: layout.cellWidth, height: layout.bottleHeight };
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
 * cell. It turns the session state into each bottle's props. The Add Bottle slot, while shown,
 * counts as one more cell after the last bottle, so the bottle bought there takes its place and no
 * other bottle moves. Cells are keyed by attempt, so a reset remounts every bottle at rest.
 */
export function GameBoard({ session, reduceMotion, addBottleSlot, hint }: GameBoardProps) {
  const [size, setSize] = useState<BoardSize>(UNMEASURED);

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height ? current : { width, height },
    );
  }

  const { bottles, capacity, selected, status, activePour, lastEvent, attempt } = session;
  const isMeasured = size.width > 0 && size.height > 0;
  const layout = computeBoardLayout(bottles.length + (addBottleSlot ? 1 : 0), size);
  const geometry = getBottleGeometry(layout.bottleWidth, layout.bottleHeight, capacity);
  const pose =
    activePour !== null && layout.slots.length > 0
      ? getPourPose({ from: activePour.from, to: activePour.to, layout, boardWidth: size.width })
      : null;
  const cells = isMeasured
    ? layout.slots
        .slice(0, bottles.length)
        .map((slot, index) => ({ slot, index, key: `bottle-${attempt}-${index}` }))
    : [];
  const slotCell = isMeasured && addBottleSlot ? layout.slots[bottles.length] : undefined;

  return (
    <View style={styles.board} onLayout={handleLayout}>
      {cells.map(({ slot, index, key }) => {
        const bottle = bottles[index];
        const hintRole = hintRoleFor(hint, index);
        return (
          <BottleButton
            key={key}
            index={index}
            bottle={bottle}
            frame={frameFor(slot, layout)}
            geometry={geometry}
            isSelected={selected === index}
            hintRole={hintRole}
            pour={pourFor(activePour, index, pose)}
            shakeToken={shakeTokenFor(lastEvent, index)}
            celebrateToken={celebrateTokenFor(lastEvent, index)}
            isComplete={isBottleComplete(bottle, capacity) && activePour?.to !== index}
            disabled={status === 'won'}
            label={`${bottleAccessibilityLabel(index, bottle, capacity)}${hintLabelSuffix(hintRole)}`}
            hint={bottleAccessibilityHint({ index, bottle, capacity, selected, status })}
            reduceMotion={reduceMotion}
            onPress={session.tapBottle}
          />
        );
      })}
      {addBottleSlot !== null && slotCell !== undefined ? (
        <AddBottleSlot
          key={`add-bottle-${attempt}`}
          frame={frameFor(slotCell, layout)}
          geometry={geometry}
          disabled={addBottleSlot.disabled}
          accessibilityLabel={addBottleSlot.accessibilityLabel}
          onPress={addBottleSlot.onPress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flex: 1,
  },
});
