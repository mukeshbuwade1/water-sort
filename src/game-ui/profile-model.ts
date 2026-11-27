/**
 * The text of the PROFILE panel: its title, the name field's hint and messages, and the stat rows.
 * Pure: no React or React Native, so every string is unit-tested. The length numbers come from the
 * display-name module.
 */
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  type DisplayNameError,
} from '@/player/display-name';
import { type PlayerStats } from '@/player/stats';
import { groupThousands } from '@/utils/format';

export const PROFILE_PANEL_TITLE = 'PROFILE';

/**
 * The name field's input cap, in UTF-16 units. Twice the name limit, so surrounding spaces,
 * invisible characters and surrogate pairs do not block a valid name, and "too long" can be shown.
 */
export const DISPLAY_NAME_INPUT_MAX_LENGTH = 2 * DISPLAY_NAME_MAX_LENGTH;

/** Shown under the name field while there is no error; also the field's accessibility hint. */
export const DISPLAY_NAME_HINT = `${DISPLAY_NAME_MIN_LENGTH} to ${DISPLAY_NAME_MAX_LENGTH} characters`;

/** Announced once a new name is stored. */
export const NAME_SAVED_ANNOUNCEMENT = 'Name saved.';

/** Shown, and announced, when the store refuses a name that passed validation. */
export const NAME_SAVE_FAILED_TEXT = 'Could not save. Try again.';

/** "Name: Player 4821" */
export function nameAccessibilityLabel(name: string): string {
  return `Name: ${name}`;
}

/** The message shown under the name field for a refused name. */
export function displayNameErrorText(reason: DisplayNameError): string {
  switch (reason) {
    case 'empty':
      return 'Enter a name.';
    case 'tooShort':
      return `Use at least ${DISPLAY_NAME_MIN_LENGTH} characters.`;
    case 'tooLong':
      return `Use ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`;
  }
}

export type ProfileStatKey = keyof PlayerStats;

export type ProfileStatRow = {
  key: ProfileStatKey;
  /** Shown on the left of the row. */
  caption: string;
  /** Shown on the right of the row. */
  value: string;
  /** Read for the whole row: "<Label>: <value>". */
  accessibilityLabel: string;
};

type StatDefinition = {
  key: ProfileStatKey;
  caption: string;
  /** The spoken name, before ": <value>". */
  label: string;
  format: (value: number) => string;
};

/** Table S order. The level shows ungrouped, as in "LEVEL 1234"; coins are never abbreviated. */
const STAT_DEFINITIONS: readonly StatDefinition[] = [
  { key: 'currentLevel', caption: 'CURRENT LEVEL', label: 'Current level', format: String },
  {
    key: 'levelsCompleted',
    caption: 'LEVELS COMPLETED',
    label: 'Levels completed',
    format: groupThousands,
  },
  { key: 'totalStars', caption: 'TOTAL STARS', label: 'Total stars', format: groupThousands },
  {
    key: 'threeStarLevels',
    caption: '3-STAR LEVELS',
    label: '3-star levels',
    format: groupThousands,
  },
  { key: 'coins', caption: 'COINS', label: 'Coins', format: groupThousands },
];

/** The five stat rows, in Table S order. */
export function profileStatRows(stats: PlayerStats): readonly ProfileStatRow[] {
  return STAT_DEFINITIONS.map(({ key, caption, label, format }) => {
    const value = format(stats[key]);
    return { key, caption, value, accessibilityLabel: `${label}: ${value}` };
  });
}
