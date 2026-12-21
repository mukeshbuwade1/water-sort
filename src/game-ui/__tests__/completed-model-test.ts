import {
  coinsTotalText,
  helpersText,
  levelCompleteTitle,
  movesText,
  nextLevelLabel,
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
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });
});
