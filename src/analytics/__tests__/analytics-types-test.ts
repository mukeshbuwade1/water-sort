import { logEvent, logScreenView } from '@/analytics';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

/**
 * Compile-time checks (T6): `tsc` fails if a valid call stops compiling, or if an invalid one
 * compiles (an unused `@ts-expect-error` is an error). Called only from the runtime test below.
 */
function typeChecks() {
  // @ts-expect-error unknown event name
  logEvent('level_skip', { level: 1 });
  // @ts-expect-error missing parameter: level_start needs a tier
  logEvent('level_start', { level: 1 });
  // @ts-expect-error extra parameter: no event takes a uid
  logEvent('level_start', { level: 1, tier: 'easy', uid: 'abc' });
  // @ts-expect-error mistyped parameter: tier must be easy, medium, hard or pro
  logEvent('level_start', { level: 1, tier: 'expert' });
  // @ts-expect-error out_of_hearts takes no parameters
  logEvent('out_of_hearts', {});
  // @ts-expect-error unknown screen
  logScreenView('settings');
  // @ts-expect-error unknown ad format
  logEvent('ad_shown', { format: 'native', placement: 'game_banner' });
  // @ts-expect-error amount must be a number, not a string
  logEvent('ad_reward_earned', { placement: 'double_coins', amount: '10' });
  // @ts-expect-error unknown product: only the Shop's product ids
  logEvent('purchase_started', { product: 'coins_100' });
  // @ts-expect-error unknown purchase failure reason
  logEvent('purchase_failed', { product: 'no_ads', reason: 'refunded' });
  logEvent('sign_in_success', {
    method: 'google',
    result: 'linked',
    placement: 'prompt',
    // @ts-expect-error no event carries an email
    email: 'a@b.c',
  });
  // @ts-expect-error google is the only sign-in method
  logEvent('sign_in_failed', { method: 'apple', reason: 'cancelled', placement: 'settings' });
  // @ts-expect-error unknown sign-in failure reason
  logEvent('sign_in_failed', { method: 'google', reason: 'timeout', placement: 'settings' });
  // @ts-expect-error unknown placement: `source` names are not used
  logEvent('play_store_opened', { placement: 'home' });
  // @ts-expect-error sign_out takes no parameters
  logEvent('sign_out', { uid: 'abc' });
  // @ts-expect-error unknown rate pop-up result
  logEvent('rate_prompt_result', { result: 'dismissed' });
  // @ts-expect-error level must be a number
  logEvent('sign_in_prompt_shown', { level: '5' });
  // @ts-expect-error missing parameter: daily_reward_claimed needs the coins
  logEvent('daily_reward_claimed', { day: 4 });
  // @ts-expect-error day must be a number, not a string
  logEvent('daily_reward_shown', { day: '4' });
  // @ts-expect-error missing parameter: streak_lost needs the streak
  logEvent('streak_lost', {});
  // @ts-expect-error cost must be a number, not a string
  logEvent('streak_saved', { streak: 5, cost: '60' });
  // @ts-expect-error missing parameter: level_chest_opened needs the hearts
  logEvent('level_chest_opened', { level: 10, coins: 50 });
  // @ts-expect-error level must be a number, not a string
  logEvent('level_chest_opened', { level: '10', coins: 50, hearts: 0 });
}

/** All 29 events and every screen, called validly. */
function validCalls() {
  logEvent('level_start', { level: 1, tier: 'easy' });
  logEvent('level_complete', { level: 1, stars: 3, coins: 10, helper_uses: 0, seconds: 25 });
  logEvent('level_fail', { level: 20, reason: 'gave_up' });
  logEvent('helper_used', { kind: 'add_bottle', cost: 100 });
  logEvent('out_of_hearts');
  logEvent('hearts_refill');
  logEvent('coin_spend', { item: 'refill', amount: 150 });
  logEvent('setting_changed', { key: 'music', value: 'off' });
  logEvent('ad_shown', { format: 'banner', placement: 'game_banner' });
  logEvent('ad_shown', { format: 'interstitial', placement: 'level_complete' });
  logEvent('ad_shown', { format: 'rewarded', placement: 'free_heart' });
  logEvent('ad_failed', { format: 'rewarded', stage: 'show', reason: 'no_fill' });
  logEvent('ad_failed', { format: 'banner', stage: 'load', reason: 'network' });
  logEvent('ad_reward_earned', { placement: 'double_coins', amount: 10 });
  logEvent('ad_reward_earned', { placement: 'free_heart', amount: 1 });
  logEvent('purchase_started', { product: 'coins_500' });
  logEvent('purchase_completed', { product: 'no_ads' });
  logEvent('purchase_failed', { product: 'coins_6500', reason: 'already_owned' });
  logEvent('purchase_failed', { product: 'coins_1200', reason: 'verification' });
  logEvent('sign_in_prompt_shown', { level: 5 });
  logEvent('sign_in_prompt_result', { result: 'not_now' });
  logEvent('sign_in_prompt_result', { result: 'signed_in' });
  logEvent('sign_in_success', { method: 'google', result: 'linked', placement: 'prompt' });
  logEvent('sign_in_success', { method: 'google', result: 'switched', placement: 'profile' });
  logEvent('sign_in_failed', { method: 'google', reason: 'cancelled', placement: 'settings' });
  logEvent('sign_in_failed', { method: 'google', reason: 'no_account', placement: 'prompt' });
  logEvent('sign_out');
  logEvent('account_deleted');
  logEvent('rate_prompt_shown', { level: 8 });
  logEvent('rate_prompt_result', { result: 'rate' });
  logEvent('rate_prompt_result', { result: 'later' });
  logEvent('play_store_opened', { placement: 'settings' });
  logEvent('daily_reward_shown', { day: 1 });
  logEvent('daily_reward_claimed', { day: 7, coins: 150 });
  logEvent('streak_bonus', { streak: 5, coins: 50 });
  logEvent('streak_saved', { streak: 5, cost: 60 });
  logEvent('streak_lost', { streak: 2 });
  logEvent('level_chest_opened', { level: 10, coins: 50, hearts: 0 });
  logEvent('level_chest_opened', { level: 50, coins: 200, hearts: 5 });
  logScreenView('home');
  logScreenView('shop');
  logScreenView('leaderboard');
  logScreenView('game');
}

describe('the analytics API types (T6)', () => {
  it('has the compile-time cases', () => {
    expect(typeChecks).toBeInstanceOf(Function);
  });

  it('runs every valid call without throwing (native Firebase is off in Jest)', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(validCalls).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
