import { Platform } from 'react-native';

import { getAccountState } from '@/account';
import { logEvent } from '@/analytics/analytics';
import { updatePlayer } from '@/player/store';
import { type PlayerData } from '@/player/types';
import { armRate, type BetweenLevelPrompt, planBreak } from '@/prompts/prompt-policy';
import { getRemoteSettings } from '@/remote-settings';

/**
 * The between-level pop-ups, wired to the account state, the remote settings and the player
 * document. The scheduling rules are in `@/prompts/prompt-policy`.
 */

export type BreakRequest = Readonly<{ completedLevel: number; interstitialShown: boolean }>;

export type SignInPromptAnswer = 'signed_in' | 'not_now';

export type RatePromptAnswer = 'rate' | 'later';

function withPrompts(current: PlayerData, prompts: PlayerData['prompts']): PlayerData {
  return { ...current, prompts };
}

/**
 * COMPLETED!'s CONTINUE, after the interstitial decision: counts the win and picks the pop-up to
 * show, if any, in one player-document commit, and logs `sign_in_prompt_shown` or
 * `rate_prompt_shown`. Returns null before the player document has loaded.
 */
export function takeBetweenLevelPrompt({
  completedLevel,
  interstitialShown,
}: BreakRequest): BetweenLevelPrompt | null {
  const account = getAccountState();
  const settings = getRemoteSettings();
  let prompt: BetweenLevelPrompt | null = null;
  updatePlayer((current) => {
    const plan = planBreak(current.prompts, {
      completedLevel,
      interstitialShown,
      isGoogle: account.kind === 'google',
      canPromptSignIn:
        account.kind === 'guest' && account.signIn === 'available' && account.busy === null,
      canPromptRate: Platform.OS === 'android' && account.busy === null,
      settings,
    });
    prompt = plan.prompt;
    return withPrompts(current, plan.prompts);
  });
  if (prompt === 'signIn') {
    logEvent('sign_in_prompt_shown', { level: completedLevel });
  } else if (prompt === 'rate') {
    logEvent('rate_prompt_shown', { level: completedLevel });
  }
  return prompt;
}

/**
 * The SAVE YOUR PROGRESS pop-up closed. NOT NOW schedules the rate pop-up (when it can still be
 * armed); after a sign-in, the next break arms it instead.
 */
export function answerSignInPrompt(answer: SignInPromptAnswer): void {
  if (answer === 'not_now') {
    const { ratePromptDelayWins } = getRemoteSettings();
    updatePlayer((current) => {
      const prompts = armRate(current.prompts, ratePromptDelayWins);
      return prompts.rateDueWin === current.prompts.rateDueWin
        ? current
        : withPrompts(current, prompts);
    });
  }
  logEvent('sign_in_prompt_result', { result: answer });
}

/**
 * The RATE WATER SORT pop-up closed. RATE stops it for good; LATER changes nothing, since the retry
 * was scheduled when it showed.
 */
export function answerRatePrompt(answer: RatePromptAnswer): void {
  if (answer === 'rate') {
    updatePlayer((current) =>
      current.prompts.rateDone
        ? current
        : withPrompts(current, { ...current.prompts, rateDone: true }),
    );
  }
  logEvent('rate_prompt_result', { result: answer });
}
