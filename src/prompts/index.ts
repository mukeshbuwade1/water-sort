/**
 * The between-level pop-ups (SAVE YOUR PROGRESS and RATE WATER SORT) and the Play Store link. The
 * timings come from remote settings, and the counters live in the player document.
 */
export {
  openPlayStoreListing,
  PLAY_STORE_MARKET_URL,
  PLAY_STORE_WEB_URL,
} from '@/prompts/play-store';
export { type BetweenLevelPrompt } from '@/prompts/prompt-policy';
export {
  answerRatePrompt,
  answerSignInPrompt,
  type RatePromptAnswer,
  type SignInPromptAnswer,
  takeBetweenLevelPrompt,
} from '@/prompts/prompts';
