import {
  DISPLAY_NAME_HINT,
  DISPLAY_NAME_INPUT_MAX_LENGTH,
  displayNameErrorText,
  NAME_SAVE_FAILED_TEXT,
  NAME_SAVED_ANNOUNCEMENT,
  nameAccessibilityLabel,
  PROFILE_PANEL_TITLE,
  profileStatRows,
} from '@/game-ui/profile-model';
import { type DisplayNameError } from '@/player/display-name';

describe('profileStatRows (Table S)', () => {
  it('gives the five rows in order with grouped values and labels', () => {
    const rows = profileStatRows({
      currentLevel: 1234,
      levelsCompleted: 1233,
      totalStars: 3001,
      threeStarLevels: 7,
      coins: 12345,
    });
    expect(rows).toEqual([
      {
        key: 'currentLevel',
        caption: 'CURRENT LEVEL',
        value: '1234',
        accessibilityLabel: 'Current level: 1234',
      },
      {
        key: 'levelsCompleted',
        caption: 'LEVELS COMPLETED',
        value: '1,233',
        accessibilityLabel: 'Levels completed: 1,233',
      },
      {
        key: 'totalStars',
        caption: 'TOTAL STARS',
        value: '3,001',
        accessibilityLabel: 'Total stars: 3,001',
      },
      {
        key: 'threeStarLevels',
        caption: '3-STAR LEVELS',
        value: '7',
        accessibilityLabel: '3-star levels: 7',
      },
      { key: 'coins', caption: 'COINS', value: '12,345', accessibilityLabel: 'Coins: 12,345' },
    ]);
  });

  it('shows a new player as level 1 with zeros and 200 coins', () => {
    const rows = profileStatRows({
      currentLevel: 1,
      levelsCompleted: 0,
      totalStars: 0,
      threeStarLevels: 0,
      coins: 200,
    });
    expect(rows.map((row) => row.value)).toEqual(['1', '0', '0', '0', '200']);
  });

  it('never abbreviates coins', () => {
    const rows = profileStatRows({
      currentLevel: 1,
      levelsCompleted: 0,
      totalStars: 0,
      threeStarLevels: 0,
      coins: 999_999_999,
    });
    expect(rows[4]).toMatchObject({
      value: '999,999,999',
      accessibilityLabel: 'Coins: 999,999,999',
    });
  });
});

describe('profile text (Table E)', () => {
  it('matches every message', () => {
    expect(DISPLAY_NAME_HINT).toBe('3 to 20 characters');
    expect(NAME_SAVE_FAILED_TEXT).toBe('Could not save. Try again.');
    expect(NAME_SAVED_ANNOUNCEMENT).toBe('Name saved.');
    expect(PROFILE_PANEL_TITLE).toBe('PROFILE');
    expect(nameAccessibilityLabel('Player 4821')).toBe('Name: Player 4821');
  });

  it.each<[DisplayNameError, string]>([
    ['empty', 'Enter a name.'],
    ['tooShort', 'Use at least 3 characters.'],
    ['tooLong', 'Use 20 characters or fewer.'],
  ])('describes %s as %j', (reason, text) => {
    expect(displayNameErrorText(reason)).toBe(text);
  });

  it('caps the field at 40 UTF-16 units', () => {
    expect(DISPLAY_NAME_INPUT_MAX_LENGTH).toBe(40);
  });
});
