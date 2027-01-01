import { Platform } from 'react-native';

import { getAccountState } from '@/account';
import { logEvent } from '@/analytics/analytics';
import { updatePlayer } from '@/player/store';
import { type PlayerData } from '@/player/types';
import { type BetweenLevelPrompt, planBreak } from '@/prompts/prompt-policy';
import { canOfferReminderPrompt, markReminderPromptShown } from '@/reminders';
import { getRemoteSettings } from '@/remote-settings';

/**
 * The between-level pop-ups, wired to the account state, the remote settings and the player
 * document: the rate pop-up, whose rules are in `@/prompts/prompt-policy`, and the reminders ask,
 * whose rules are in `@/reminders`.
 */

export type BreakRequest = Readonly<{ completedLevel: number; interstitialShown: boolean }>;

export type RatePromptAnswer = 'rate' | 'later';

function withPrompts(current: PlayerData, prompts: PlayerData['prompts']): PlayerData {
  return { ...current, prompts };
}

/**
 * COMPLETED!'s CONTINUE, after the interstitial decision: counts the win and picks the pop-up to
 * show, if any, in one player-document commit, and logs `rate_prompt_shown`. Returns null before the player document has loaded.
 * A break with no rate pop-up and no interstitial can bring the reminders ask instead (after level 3
 * or later, once); it counts as shown at once.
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
      canPromptRate: Platform.OS === 'android' && account.busy === null,
      settings,
    });
    prompt = plan.prompt;
    return withPrompts(current, plan.prompts);
  });
  if (prompt === 'rate') {
    logEvent('rate_prompt_shown', { level: completedLevel });
  } else if (!interstitialShown && canOfferReminderPrompt(completedLevel)) {
    prompt = 'reminders';
    markReminderPromptShown(completedLevel);
  }
  return prompt;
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
