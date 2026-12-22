import {
  ALL_LEVELS_TEXT,
  ALL_LEVELS_TITLE,
  coinsTotalText,
  helpersText,
  isLastLevel,
  levelCompleteTitle,
  movesText,
  nextLevelLabel,
  REQUEST_LEVELS_LABEL,
  winPraiseText,
} from '@/game-ui/completed-model';
import { MAX_LEVEL } from '@/utils/level';

describe('level complete popup strings', () => {
  it.each<[string, string]>([
    [levelCompleteTitle(1), 'Level 1 complete!'],
    [levelCompleteTitle(1200), 'Level 1,200 complete!'],
    [winPraiseText(3), 'Perfect sort! No helpers needed.'],
    [winPraiseText(2), 'Nicely sorted! Solve it without helpers for 3 stars.'],
    [winPraiseText(1), 'Sorted! Use fewer helpers for more stars.'],
    [movesText(1), '1 move'],
    [movesText(12), '12 moves'],
    [movesText(1000), '1,000 moves'],
    [helpersText(0), 'No helpers'],
    [helpersText(1), '1 helper'],
    [helpersText(3), '3 helpers'],
    [coinsTotalText(230), 'Coins added · 230 total'],
    [coinsTotalText(10_000), 'Coins added · 10,000 total'],
    [nextLevelLabel(1), 'Next level'],
    [nextLevelLabel(MAX_LEVEL - 1), 'Next level'],
    [nextLevelLabel(MAX_LEVEL), 'Done'],
    [ALL_LEVELS_TITLE, 'You finished every level!'],
    [ALL_LEVELS_TEXT, 'Thank you for playing. Want more? Tell us.'],
    [REQUEST_LEVELS_LABEL, 'Request more levels'],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('isLastLevel', () => {
  it.each<[number, boolean]>([
    [1, false],
    [MAX_LEVEL - 1, false],
    [MAX_LEVEL, true],
  ])('level %i: %p', (level, expected) => {
    expect(isLastLevel(level)).toBe(expected);
  });
});
