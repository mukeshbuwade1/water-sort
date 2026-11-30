import { MAX_PROMPT_SHOWS, MAX_PROMPT_WINS, type PlayerPrompts } from '@/player/prompts';
import { type RemoteSettings } from '@/remote-settings/definitions';
import { MAX_LEVEL } from '@/utils/level';

/**
 * When the between-level pop-ups show (AC-36, AC-37). Pure: no React, React Native or Firebase, so
 * every rule is unit-tested against Table S. The counters live in the player document.
 */

export type BetweenLevelPrompt = 'signIn' | 'rate';

/** The six Remote Config values that time the pop-ups. */
export type PromptSettings = Pick<
  RemoteSettings,
  | 'signInPromptFirstLevel'
  | 'signInPromptEveryLevels'
  | 'signInPromptMaxShows'
  | 'ratePromptDelayWins'
  | 'ratePromptRetryWins'
  | 'ratePromptMaxShows'
>;

export type BreakInput = Readonly<{
  /** The level whose COMPLETED! CONTINUE started this break. */
  completedLevel: number;
  /** The ads controller showed an interstitial at this break. */
  interstitialShown: boolean;
  /** The account kind is `google`. */
  isGoogle: boolean;
  /** A guest, sign-in available, nothing busy. */
  canPromptSignIn: boolean;
  /** Android, nothing busy. */
  canPromptRate: boolean;
  settings: PromptSettings;
}>;

export type BreakPlan = Readonly<{ prompts: PlayerPrompts; prompt: BetweenLevelPrompt | null }>;

function clamp(value: number, max: number): number {
  return Math.min(Math.max(Math.floor(value), 0), max);
}

function clampWins(value: number): number {
  return clamp(value, MAX_PROMPT_WINS);
}

function clampShows(value: number): number {
  return clamp(value, MAX_PROMPT_SHOWS);
}

/** The rate pop-up can still be scheduled: never rated, never shown, not scheduled yet. */
export function canArmRate(prompts: Readonly<PlayerPrompts>): boolean {
  return !prompts.rateDone && prompts.rateShown === 0 && prompts.rateDueWin === 0;
}

/** Schedules the rate pop-up `ratePromptDelayWins` wins from now, when it can still be armed. */
export function armRate(prompts: Readonly<PlayerPrompts>, delayWins: number): PlayerPrompts {
  return canArmRate(prompts)
    ? { ...prompts, rateDueWin: clampWins(prompts.wins + delayWins) }
    : { ...prompts };
}

function isSignInDue(p: PlayerPrompts, input: BreakInput): boolean {
  const { settings } = input;
  const dueLevel =
    p.signInShown === 0
      ? settings.signInPromptFirstLevel
      : p.signInLastLevel + settings.signInPromptEveryLevels;
  return (
    input.canPromptSignIn &&
    p.signInShown < settings.signInPromptMaxShows &&
    input.completedLevel >= dueLevel
  );
}

function isRateDue(p: PlayerPrompts, input: BreakInput): boolean {
  return (
    input.canPromptRate &&
    !p.rateDone &&
    p.rateShown < input.settings.ratePromptMaxShows &&
    p.rateDueWin > 0 &&
    p.wins >= p.rateDueWin
  );
}

/**
 * AC-37: one COMPLETED! continue. Arms the rate pop-up after a sign-in (from the count before this
 * win), counts the win, and picks at most one pop-up: none after an interstitial, else sign-in
 * first, then rate. A chosen pop-up counts as shown at once. Returns new counters; never mutates.
 */
export function planBreak(prompts: Readonly<PlayerPrompts>, input: BreakInput): BreakPlan {
  const { settings } = input;
  const p: PlayerPrompts = input.isGoogle
    ? armRate(prompts, settings.ratePromptDelayWins)
    : { ...prompts };
  p.wins = clampWins(p.wins + 1);
  if (input.interstitialShown) {
    return { prompts: p, prompt: null };
  }
  if (isSignInDue(p, input)) {
    p.signInShown = clampShows(p.signInShown + 1);
    p.signInLastLevel = clamp(input.completedLevel, MAX_LEVEL);
    return { prompts: p, prompt: 'signIn' };
  }
  if (isRateDue(p, input)) {
    p.rateShown = clampShows(p.rateShown + 1);
    p.rateDueWin =
      p.rateShown < settings.ratePromptMaxShows
        ? clampWins(p.wins + settings.ratePromptRetryWins)
        : 0;
    return { prompts: p, prompt: 'rate' };
  }
  return { prompts: p, prompt: null };
}
