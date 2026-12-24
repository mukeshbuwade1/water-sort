/**
 * The text of the Me screen: the name field's hint and messages, and the stats.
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
  /** The stat's name, such as "Levels completed". A screen reader hears "<label>: <value>". */
  label: string;
  value: string;
};

type StatDefinition = {
  key: ProfileStatKey;
  label: string;
  format: (value: number) => string;
};

/** Table S order. The level shows ungrouped, as in "Level 1234"; coins are never abbreviated. */
const STAT_DEFINITIONS: readonly StatDefinition[] = [
  { key: 'currentLevel', label: 'Current level', format: String },
  { key: 'levelsCompleted', label: 'Levels completed', format: groupThousands },
  { key: 'totalStars', label: 'Total stars', format: groupThousands },
  { key: 'threeStarLevels', label: '3-star levels', format: groupThousands },
  { key: 'coins', label: 'Coins', format: groupThousands },
];

/** The five stats, in Table S order. */
export function profileStatRows(stats: PlayerStats): readonly ProfileStatRow[] {
  return STAT_DEFINITIONS.map(({ key, label, format }) => ({
    key,
    label,
    value: format(stats[key]),
  }));
}
