import {
  FIRST_LEVEL_HINTS,
  firstLevelHintText,
  hasWonFirstLevel,
  isFirstLevelHintShown,
  LONGEST_FIRST_LEVEL_HINT,
} from '@/game-ui/first-level-hint';

describe('LONGEST_FIRST_LEVEL_HINT', () => {
  it('is the hint with the most characters, which sizes the card', () => {
    expect(LONGEST_FIRST_LEVEL_HINT).toBe(FIRST_LEVEL_HINTS.pour);
  });
});

describe('hasWonFirstLevel', () => {
  it('is false on level 1 and true once level 2 is unlocked', () => {
    expect(hasWonFirstLevel(1)).toBe(false);
    expect(hasWonFirstLevel(2)).toBe(true);
    expect(hasWonFirstLevel(40)).toBe(true);
  });
});

describe('isFirstLevelHintShown', () => {
  it.each<[number, number, boolean]>([
    [1, 1, true],
    [1, 2, false],
    [2, 2, false],
    [5, 9, false],
  ])('level %i with level %i unlocked: %s', (level, currentLevel, shown) => {
    expect(isFirstLevelHintShown(level, currentLevel)).toBe(shown);
  });
});

describe('firstLevelHintText', () => {
  it('asks for a bottle before the first pour', () => {
    expect(firstLevelHintText({ hasSelection: false, pours: 0, isWon: false })).toBe(
      FIRST_LEVEL_HINTS.pick,
    );
  });

  it('asks where to pour while a bottle is picked up', () => {
    expect(firstLevelHintText({ hasSelection: true, pours: 0, isWon: false })).toBe(
      FIRST_LEVEL_HINTS.pour,
    );
    expect(firstLevelHintText({ hasSelection: true, pours: 4, isWon: false })).toBe(
      FIRST_LEVEL_HINTS.pour,
    );
  });

  it('says to keep going after a pour', () => {
    expect(firstLevelHintText({ hasSelection: false, pours: 1, isWon: false })).toBe(
      FIRST_LEVEL_HINTS.sort,
    );
  });

  it('says well done once the level is won', () => {
    expect(firstLevelHintText({ hasSelection: false, pours: 10, isWon: true })).toBe(
      FIRST_LEVEL_HINTS.won,
    );
  });
});
