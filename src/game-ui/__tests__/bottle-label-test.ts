import {
  bottleAccessibilityHint,
  bottleAccessibilityLabel,
  feedbackAnnouncement,
} from '@/game-ui/bottle-label';
import { type PourRecord, type SessionEvent } from '@/game-ui/session';

describe('bottleAccessibilityLabel (Table L)', () => {
  it.each<[number, number[], string]>([
    [2, [0, 0, 2], 'Bottle 3: Red, Red, Blue, empty'],
    [4, [], 'Bottle 5: empty'],
    [0, [3, 5], 'Bottle 1: Light blue, Brown, empty, empty'],
    [1, [7, 7, 7, 7], 'Bottle 2: Teal, Teal, Teal, Teal, complete'],
    [0, [4, 1, 1, 6], 'Bottle 1: Grey, Yellow, Yellow, White'],
  ])('labels bottle %i holding %j', (index, bottle, expected) => {
    expect(bottleAccessibilityLabel(index, bottle, 4)).toBe(expected);
  });
});

describe('bottleAccessibilityHint (Table L)', () => {
  const base = {
    index: 0,
    bottle: [0, 1],
    capacity: 4,
    selected: null,
    status: 'playing',
  } as const;

  it('has no hint after a win', () => {
    expect(bottleAccessibilityHint({ ...base, status: 'won' })).toBeUndefined();
    expect(bottleAccessibilityHint({ ...base, selected: 0, status: 'won' })).toBeUndefined();
    expect(bottleAccessibilityHint({ ...base, selected: 2, status: 'won' })).toBeUndefined();
  });

  it('offers to pick up a bottle with liquid', () => {
    expect(bottleAccessibilityHint(base)).toBe('Picks up this bottle.');
  });

  it('has no hint for an empty or complete bottle with nothing selected', () => {
    expect(bottleAccessibilityHint({ ...base, bottle: [] })).toBeUndefined();
    expect(bottleAccessibilityHint({ ...base, bottle: [2, 2, 2, 2] })).toBeUndefined();
  });

  it('offers to put the selected bottle down', () => {
    expect(bottleAccessibilityHint({ ...base, index: 1, selected: 1 })).toBe(
      'Puts this bottle down.',
    );
  });

  it('offers to pour into another bottle', () => {
    expect(bottleAccessibilityHint({ ...base, index: 3, selected: 1 })).toBe(
      'Pours the selected bottle into this one.',
    );
  });
});

describe('feedbackAnnouncement (Table A)', () => {
  const pour: PourRecord = { from: 0, to: 1, colour: 1, moved: 2 };

  function pourEvent(completesTarget: boolean, status: 'playing' | 'stuck' | 'won'): SessionEvent {
    return { id: 5, kind: 'pour', pour, completesTarget, animated: true, status };
  }

  it('is silent for select, deselect and settled', () => {
    expect(feedbackAnnouncement({ id: 1, kind: 'select', bottle: 0 })).toBeNull();
    expect(feedbackAnnouncement({ id: 2, kind: 'deselect', bottle: 0 })).toBeNull();
    expect(
      feedbackAnnouncement({
        id: 3,
        kind: 'settled',
        pour,
        completesTarget: true,
        status: 'playing',
      }),
    ).toBeNull();
  });

  it('names the target of an invalid pour', () => {
    expect(feedbackAnnouncement({ id: 4, kind: 'invalid', from: 0, bottle: 3 })).toBe(
      "Can't pour into bottle 4.",
    );
  });

  it.each<[boolean, 'playing' | 'stuck' | 'won', string]>([
    [false, 'playing', 'Poured Yellow into bottle 2.'],
    [true, 'playing', 'Poured Yellow into bottle 2. Bottle 2 complete.'],
    [false, 'stuck', 'Poured Yellow into bottle 2. No moves left.'],
    [true, 'stuck', 'Poured Yellow into bottle 2. Bottle 2 complete. No moves left.'],
    [true, 'won', 'Level complete!'],
    [false, 'won', 'Level complete!'],
  ])('announces a pour (complete %s, %s)', (completesTarget, status, expected) => {
    expect(feedbackAnnouncement(pourEvent(completesTarget, status))).toBe(expected);
  });

  it('announces an undo with the colour and the bottle it returned to', () => {
    expect(feedbackAnnouncement({ id: 6, kind: 'undo', pour })).toBe(
      'Undid pour. Yellow is back in bottle 1.',
    );
  });

  it('announces an added bottle', () => {
    expect(feedbackAnnouncement({ id: 7, kind: 'addBottle', bottle: 5 })).toBe(
      'Added empty bottle 6.',
    );
  });

  it('announces a reset', () => {
    expect(feedbackAnnouncement({ id: 8, kind: 'reset' })).toBe('Level restarted.');
  });
});
