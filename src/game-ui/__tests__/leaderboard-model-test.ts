import { LiquidColors } from '@/constants/theme';
import {
  avatarColorIndex,
  avatarLetter,
  avatarLetterTone,
  LEADERBOARD_TITLE,
  LEVEL_CAPTION,
  podiumLevelText,
  rowAccessibilityLabel,
  YOU_TAG_TEXT,
  YOUR_RANK_CAPTION,
  yourRankAccessibilityLabel,
} from '@/game-ui/leaderboard-model';
import { DUMMY_PLAYER_NAMES } from '@/leaderboard/dummy-leaderboard';

describe('leaderboard text (Table L)', () => {
  it('has the four captions', () => {
    expect(LEADERBOARD_TITLE).toBe('LEADERBOARD');
    expect(YOUR_RANK_CAPTION).toBe('YOUR RANK');
    expect(YOU_TAG_TEXT).toBe('YOU');
    expect(LEVEL_CAPTION).toBe('LEVEL');
  });

  it('labels a row with its rank, name and level', () => {
    expect(rowAccessibilityLabel({ rank: 3, name: 'AquaQueen', level: 57, isPlayer: false })).toBe(
      'Rank 3, AquaQueen, level 57',
    );
    expect(rowAccessibilityLabel({ rank: 1, name: 'X', level: 1234, isPlayer: false })).toBe(
      'Rank 1, X, level 1234',
    );
  });

  it('adds "you" to the player\'s row label', () => {
    expect(rowAccessibilityLabel({ rank: 2, name: 'Big Bob', level: 4, isPlayer: true })).toBe(
      'Rank 2, you, Big Bob, level 4',
    );
  });

  it('labels the YOUR RANK bar', () => {
    expect(yourRankAccessibilityLabel({ rank: 2, name: 'Big Bob', level: 4, isPlayer: true })).toBe(
      'Your rank: 2, Big Bob, level 4',
    );
  });

  it('writes the podium level ungrouped', () => {
    expect(podiumLevelText(57)).toBe('LEVEL 57');
    expect(podiumLevelText(1234)).toBe('LEVEL 1234');
  });

  it.each([
    ['AquaQueen', 'A'],
    ['big bob', 'B'],
    ['éclair', 'É'],
    ['ßeta', 'S'],
    ['😀abc', '😀'],
    ['', '?'],
    ['   ', '?'],
  ])('gives %j the avatar letter %j', (name, letter) => {
    expect(avatarLetter(name)).toBe(letter);
  });
});

describe('avatar colours (Table A)', () => {
  it.each([
    ['AquaQueen', 2],
    ['BubbleBoss', 9],
    ['PourMaster', 10],
    ['TideTamer', 3],
    ['WaveRider', 5],
    ['Big Bob', 9],
    ['Player 4821', 6],
    ['', 0],
  ])('gives %j the colour index %d', (name, index) => {
    expect(avatarColorIndex(name)).toBe(index);
  });

  it('keeps every dummy name within the palette', () => {
    for (const name of DUMMY_PLAYER_NAMES) {
      const index = avatarColorIndex(name);
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThanOrEqual(LiquidColors.length - 1);
    }
  });

  it('picks white or ink letters for all 12 colours', () => {
    const tones = LiquidColors.map((_, index) => avatarLetterTone(index));
    expect(tones).toEqual([
      'dark', // Red
      'dark', // Yellow
      'light', // Blue
      'dark', // Light blue
      'light', // Grey
      'light', // Brown
      'dark', // White
      'dark', // Teal
      'dark', // Orange
      'dark', // Green
      'dark', // Pink
      'dark', // Purple
    ]);
  });
});
