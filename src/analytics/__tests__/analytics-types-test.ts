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
}

/** All 14 events and every screen, called validly. */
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
