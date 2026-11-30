import { Platform } from 'react-native';

import { type AccountState } from '@/account/types';
import { DEFAULT_PROMPTS, type PlayerPrompts } from '@/player/prompts';
import { type PlayerData } from '@/player/types';
import { answerRatePrompt, answerSignInPrompt, takeBetweenLevelPrompt } from '@/prompts/prompts';
import { DEFAULT_REMOTE_SETTINGS, type RemoteSettings } from '@/remote-settings/definitions';

/** The in-memory player document, account state and settings behind the mocks. */
const mock: { prompts: PlayerPrompts; account: AccountState; settings: RemoteSettings } = {
  prompts: DEFAULT_PROMPTS,
  account: {
    signIn: 'available',
    unavailableReason: null,
    kind: 'guest',
    email: null,
    busy: null,
    notice: null,
  },
  settings: DEFAULT_REMOTE_SETTINGS,
};

jest.mock('@/player/store', () => ({
  updatePlayer: jest.fn((recipe: (current: PlayerData, now: number) => PlayerData) => {
    const current = { prompts: mock.prompts } as PlayerData;
    const next = recipe(current, 0);
    mock.prompts = next.prompts;
    return next !== current;
  }),
}));
jest.mock('@/account', () => ({ getAccountState: () => mock.account }));
jest.mock('@/remote-settings', () => ({ getRemoteSettings: () => mock.settings }));
jest.mock('@/analytics/analytics', () => ({ logEvent: jest.fn() }));

const analytics = jest.requireMock<{ logEvent: jest.Mock }>('@/analytics/analytics');

function reset(prompts: Partial<PlayerPrompts> = {}, account: Partial<AccountState> = {}) {
  mock.prompts = { ...DEFAULT_PROMPTS, ...prompts };
  mock.account = { ...mock.account, kind: 'guest', signIn: 'available', busy: null, ...account };
  mock.settings = DEFAULT_REMOTE_SETTINGS;
  analytics.logEvent.mockClear();
}

/** One break per level, in order; returns the levels where a pop-up showed. */
function play(from: number, to: number, interstitialAt: readonly number[] = []) {
  const shown: [number, string][] = [];
  for (let level = from; level <= to; level += 1) {
    const prompt = takeBetweenLevelPrompt({
      completedLevel: level,
      interstitialShown: interstitialAt.includes(level),
    });
    if (prompt !== null) {
      shown.push([level, prompt]);
    }
  }
  return shown;
}

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
  reset();
});

describe('Table S: the sign-in and rate schedule (AC-38)', () => {
  it('S1 to S9: the default schedule for a guest', () => {
    expect(play(1, 4)).toEqual([]);
    expect(mock.prompts.wins).toBe(4);
    expect(play(5, 5)).toEqual([[5, 'signIn']]);
    expect(mock.prompts).toMatchObject({ signInShown: 1, signInLastLevel: 5 });
    answerSignInPrompt('not_now');
    expect(mock.prompts.rateDueWin).toBe(8);
    expect(play(6, 7)).toEqual([]);
    expect(play(8, 8)).toEqual([[8, 'rate']]);
    expect(mock.prompts).toMatchObject({ rateShown: 1, rateDueWin: 18 });
    answerRatePrompt('later');
    expect(play(9, 14)).toEqual([]);
    expect(play(15, 15)).toEqual([[15, 'signIn']]);
    expect(mock.prompts.signInShown).toBe(2);
    answerSignInPrompt('not_now');
    expect(mock.prompts.rateDueWin).toBe(18);
    expect(play(16, 18)).toEqual([[18, 'rate']]);
    expect(mock.prompts).toMatchObject({ rateShown: 2, rateDueWin: 0 });
    expect(play(19, 60)).toEqual([[25, 'signIn']]);
    expect(mock.prompts.signInShown).toBe(3);
  });

  it('S10: an interstitial at level 5 moves the sign-in pop-up to 6, and the next to 16', () => {
    expect(play(1, 5, [5])).toEqual([]);
    expect(play(6, 6)).toEqual([[6, 'signIn']]);
    expect(play(7, 16)).toEqual([[16, 'signIn']]);
  });

  it('S11: when both are due, sign-in first, then rate at the next break without an ad', () => {
    reset({ wins: 14, signInShown: 1, signInLastLevel: 5, rateDueWin: 15 });
    expect(play(15, 15)).toEqual([[15, 'signIn']]);
    expect(play(16, 16, [16])).toEqual([]);
    expect(play(17, 17)).toEqual([[17, 'rate']]);
  });

  it('S12: a sign-in from Settings arms the rate pop-up at the next break', () => {
    mock.settings = { ...DEFAULT_REMOTE_SETTINGS, signInPromptFirstLevel: 9999 };
    expect(play(1, 7)).toEqual([]);
    mock.account = { ...mock.account, kind: 'google', email: 'a@b.c' };
    expect(play(8, 8)).toEqual([]);
    expect(mock.prompts.rateDueWin).toBe(10);
    expect(play(9, 10)).toEqual([[10, 'rate']]);
  });

  it('S13: RATE stops the rate pop-up for good', () => {
    play(1, 5);
    answerSignInPrompt('not_now');
    expect(play(6, 8)).toEqual([[8, 'rate']]);
    answerRatePrompt('rate');
    expect(mock.prompts.rateDone).toBe(true);
    expect(play(9, 200).filter(([, prompt]) => prompt === 'rate')).toEqual([]);
  });

  it('S14: sign_in_prompt_max_shows 0 never shows the sign-in pop-up', () => {
    mock.settings = { ...DEFAULT_REMOTE_SETTINGS, signInPromptMaxShows: 0 };
    expect(play(1, 100)).toEqual([]);
  });

  it.each([
    ['unavailable (Expo Go)', { signIn: 'unavailable' }],
    ['connecting', { signIn: 'connecting' }],
    ['busy', { busy: 'signIn' }],
  ] as const)('S15: never shows sign-in, and arms nothing, while %s', (_name, account) => {
    reset({}, account);
    expect(play(1, 100)).toEqual([]);
    expect(mock.prompts.rateDueWin).toBe(0);
  });

  it('S16: an existing player at level 40 sees sign-in at the first break, then rate 3 wins on', () => {
    expect(play(40, 40)).toEqual([[40, 'signIn']]);
    answerSignInPrompt('not_now');
    expect(mock.prompts.rateDueWin).toBe(mock.prompts.wins + 3);
  });
});

describe('takeBetweenLevelPrompt and the answers (AC-37, AC-39)', () => {
  it('logs which pop-up was chosen, with the level', () => {
    play(1, 5);
    expect(analytics.logEvent.mock.calls).toEqual([['sign_in_prompt_shown', { level: 5 }]]);
    answerSignInPrompt('not_now');
    play(6, 8);
    expect(analytics.logEvent).toHaveBeenLastCalledWith('rate_prompt_shown', { level: 8 });
  });

  it('logs each answer, and only NOT NOW and RATE change the document', () => {
    reset({ rateShown: 1, rateDueWin: 20 });
    answerSignInPrompt('signed_in');
    answerSignInPrompt('not_now');
    answerRatePrompt('later');
    expect(mock.prompts).toEqual({ ...DEFAULT_PROMPTS, rateShown: 1, rateDueWin: 20 });
    answerRatePrompt('rate');
    expect(mock.prompts.rateDone).toBe(true);
    expect(analytics.logEvent.mock.calls).toEqual([
      ['sign_in_prompt_result', { result: 'signed_in' }],
      ['sign_in_prompt_result', { result: 'not_now' }],
      ['rate_prompt_result', { result: 'later' }],
      ['rate_prompt_result', { result: 'rate' }],
    ]);
  });

  it('never offers the rate pop-up off Android', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    reset({ wins: 10, rateDueWin: 5 }, { signIn: 'unavailable' });
    expect(play(11, 50)).toEqual([]);
  });
});
