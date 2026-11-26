/**
 * Screen-reader text for the board: bottle labels and hints, and announcements for session
 * events. Pure strings only, so the wording is unit-tested.
 */
import { LiquidColors } from '@/constants/theme';
import { type Bottle, type ColourId, isBottleComplete } from '@/game';
import { type SessionEvent, type SessionStatus } from '@/game-ui/session';

/** Announced when a level starts over: a Reset, or a retry after a failure. */
export const LEVEL_RESTARTED_ANNOUNCEMENT = 'Level restarted.';

function colourName(colour: ColourId): string {
  return LiquidColors[colour].name;
}

/** "Bottle 3: Red, Red, Blue, empty": colours bottom to top, then one "empty" per free slot. */
export function bottleAccessibilityLabel(index: number, bottle: Bottle, capacity: number): string {
  const name = `Bottle ${index + 1}`;
  if (bottle.length === 0) {
    return `${name}: empty`;
  }
  const parts = bottle.map(colourName);
  for (let free = bottle.length; free < capacity; free += 1) {
    parts.push('empty');
  }
  if (isBottleComplete(bottle, capacity)) {
    parts.push('complete');
  }
  return `${name}: ${parts.join(', ')}`;
}

type HintInput = {
  index: number;
  bottle: Bottle;
  capacity: number;
  selected: number | null;
  status: SessionStatus;
};

/** What tapping the bottle would do, or undefined when the tap does nothing. */
export function bottleAccessibilityHint({
  index,
  bottle,
  capacity,
  selected,
  status,
}: HintInput): string | undefined {
  if (status === 'won') {
    return undefined;
  }
  if (selected === null) {
    const canPickUp = bottle.length > 0 && !isBottleComplete(bottle, capacity);
    return canPickUp ? 'Picks up this bottle.' : undefined;
  }
  return selected === index ? 'Puts this bottle down.' : 'Pours the selected bottle into this one.';
}

/** The announcement for a session event, or null when the event needs none. */
export function feedbackAnnouncement(event: SessionEvent): string | null {
  switch (event.kind) {
    case 'invalid':
      return `Can't pour into bottle ${event.bottle + 1}.`;
    case 'pour':
      return pourAnnouncement(event);
    case 'undo':
      return `Undid pour. ${colourName(event.pour.colour)} is back in bottle ${event.pour.from + 1}.`;
    case 'addBottle':
      return `Added empty bottle ${event.bottle + 1}.`;
    case 'reset':
      return LEVEL_RESTARTED_ANNOUNCEMENT;
    case 'select':
    case 'deselect':
    case 'settled':
      return null;
  }
}

function pourAnnouncement(event: Extract<SessionEvent, { kind: 'pour' }>): string {
  if (event.status === 'won') {
    return 'Level complete!';
  }
  const target = event.pour.to + 1;
  const parts = [`Poured ${colourName(event.pour.colour)} into bottle ${target}.`];
  if (event.completesTarget) {
    parts.push(`Bottle ${target} complete.`);
  }
  if (event.status === 'stuck') {
    parts.push('No moves left.');
  }
  return parts.join(' ');
}
