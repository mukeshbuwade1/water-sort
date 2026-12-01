import { type NativeRemoteValue, type RemoteValueSource } from '@/native-firebase/types';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { parseRemoteSettings } from '@/remote-settings/parse';

function remote(value: string, source: RemoteValueSource = 'remote'): NativeRemoteValue {
  return { value, source };
}

describe('parseRemoteSettings (T9)', () => {
  it('gives the defaults with no values', () => {
    expect(parseRemoteSettings({})).toEqual({
      settings: DEFAULT_REMOTE_SETTINGS,
      invalidKeys: [],
    });
  });

  it('applies valid remote values', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      free_undos_per_attempt: remote('0'),
      undo_cost_coins: remote('25'),
      add_bottle_cost_coins: remote('250'),
      refill_lives_cost_coins: remote('10000'),
      level_reward_easy: remote('0'),
      level_reward_medium: remote('20'),
      level_reward_hard: remote('30'),
      level_reward_pro: remote('1000'),
      bonus_level_extra_coins: remote('5'),
      interstitial_every_n_levels: remote('100'),
      first_interstitial_level: remote('9999'),
      interstitial_min_seconds: remote('0'),
      rewarded_coin_multiplier: remote('10'),
      sign_in_prompt_first_level: remote('9999'),
      sign_in_prompt_every_levels: remote('1000'),
      sign_in_prompt_max_shows: remote('0'),
      rate_prompt_delay_wins: remote('1'),
      rate_prompt_retry_wins: remote('1000'),
      rate_prompt_max_shows: remote('10'),
    });
    expect(invalidKeys).toEqual([]);
    expect(settings).toEqual({
      freeUndosPerAttempt: 0,
      undoCostCoins: 25,
      addBottleCostCoins: 250,
      refillLivesCostCoins: 10000,
      levelRewardCoins: { easy: 0, medium: 20, hard: 30, pro: 1000 },
      bonusLevelExtraCoins: 5,
      interstitialEveryNLevels: 100,
      firstInterstitialLevel: 9999,
      interstitialMinSeconds: 0,
      rewardedCoinMultiplier: 10,
      signInPromptFirstLevel: 9999,
      signInPromptEveryLevels: 1000,
      signInPromptMaxShows: 0,
      ratePromptDelayWins: 1,
      ratePromptRetryWins: 1000,
      ratePromptMaxShows: 10,
    });
    expect(Object.isFrozen(settings)).toBe(true);
    expect(Object.isFrozen(settings.levelRewardCoins)).toBe(true);
  });

  it.each<RemoteValueSource>(['default', 'static'])(
    'ignores %s values, with no invalid key',
    (source) => {
      const { settings, invalidKeys } = parseRemoteSettings({
        undo_cost_coins: remote('25', source),
        free_undos_per_attempt: remote('abc', source),
      });
      expect(settings).toEqual(DEFAULT_REMOTE_SETTINGS);
      expect(invalidKeys).toEqual([]);
    },
  );

  it.each(['', '-1', '1.5', '1e3', 'abc', '1234567', '0x10', '12abc', '+5', '١٢'])(
    'falls back for %j and lists the key',
    (value) => {
      const { settings, invalidKeys } = parseRemoteSettings({
        undo_cost_coins: remote(value),
        add_bottle_cost_coins: remote('200'),
      });
      expect(settings.undoCostCoins).toBe(DEFAULT_REMOTE_SETTINGS.undoCostCoins);
      expect(settings.addBottleCostCoins).toBe(200);
      expect(invalidKeys).toEqual(['undo_cost_coins']);
    },
  );

  it('falls back below the minimum and above the maximum, per key', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      undo_cost_coins: remote('0'),
      refill_lives_cost_coins: remote('10001'),
      free_undos_per_attempt: remote('11'),
      level_reward_hard: remote('1001'),
      rewarded_coin_multiplier: remote('3'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, rewardedCoinMultiplier: 3 });
    expect(invalidKeys).toEqual([
      'free_undos_per_attempt',
      'undo_cost_coins',
      'refill_lives_cost_coins',
      'level_reward_hard',
    ]);
  });

  it('accepts surrounding spaces', () => {
    const { settings, invalidKeys } = parseRemoteSettings({ undo_cost_coins: remote(' 12 ') });
    expect(settings.undoCostCoins).toBe(12);
    expect(invalidKeys).toEqual([]);
  });

  it('ignores keys outside Table R', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      unknown_key: remote('abc'),
      max_lives: remote('99'),
      undo_cost_coins: remote('11'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, undoCostCoins: 11 });
    expect(invalidKeys).toEqual([]);
  });
});

describe('parseRemoteSettings: the pop-up keys (AC-34)', () => {
  it("checks the pop-up keys' ranges, where 0 shows is allowed", () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      sign_in_prompt_first_level: remote('0'),
      sign_in_prompt_every_levels: remote('1001'),
      sign_in_prompt_max_shows: remote('11'),
      rate_prompt_delay_wins: remote('0'),
      rate_prompt_retry_wins: remote('1001'),
      rate_prompt_max_shows: remote('0'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, ratePromptMaxShows: 0 });
    expect(invalidKeys).toEqual([
      'sign_in_prompt_first_level',
      'sign_in_prompt_every_levels',
      'sign_in_prompt_max_shows',
      'rate_prompt_delay_wins',
      'rate_prompt_retry_wins',
    ]);
  });
});
