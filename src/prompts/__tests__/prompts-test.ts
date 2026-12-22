import { Platform } from 'react-native';

import { type AccountState } from '@/account/types';
import { DEFAULT_PROMPTS, type PlayerPrompts } from '@/player/prompts';
import { type PlayerData } from '@/player/types';
import { answerRatePrompt, takeBetweenLevelPrompt } from '@/prompts/prompts';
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

describe('Table S: the rate schedule (AC-38)', () => {
  it('S1 to S4: the default schedule for a guest', () => {
    expect(play(1, 6)).toEqual([]);
    expect(mock.prompts).toMatchObject({ wins: 6, rateDueWin: 7 });
    expect(play(7, 7)).toEqual([[7, 'rate']]);
    expect(mock.prompts).toMatchObject({ rateShown: 1, rateDueWin: 17 });
    answerRatePrompt('later');
    expect(play(8, 16)).toEqual([]);
    expect(play(17, 17)).toEqual([[17, 'rate']]);
    expect(mock.prompts).toMatchObject({ rateShown: 2, rateDueWin: 0 });
    expect(play(18, 100)).toEqual([]);
  });

  it('S5: an interstitial at the due level moves the pop-up to the next break', () => {
    expect(play(1, 7, [7])).toEqual([]);
    expect(play(8, 8)).toEqual([[8, 'rate']]);
  });

  it('S6: RATE stops the rate pop-up for good', () => {
    expect(play(1, 7)).toEqual([[7, 'rate']]);
    answerRatePrompt('rate');
    expect(mock.prompts.rateDone).toBe(true);
    expect(play(8, 200)).toEqual([]);
  });

  it('S7: rate_prompt_max_shows 0 never shows it', () => {
    mock.settings = { ...DEFAULT_REMOTE_SETTINGS, ratePromptMaxShows: 0 };
    expect(play(1, 100)).toEqual([]);
  });

  it('S8: an existing player with wins and nothing scheduled gets it 7 wins later', () => {
    reset({ wins: 40 });
    expect(play(41, 46)).toEqual([]);
    expect(play(47, 47)).toEqual([[47, 'rate']]);
  });

  it('S9: the account state does not matter: a Google account sees it too', () => {
    reset({}, { kind: 'google', email: 'a@b.c' });
    expect(play(1, 7)).toEqual([[7, 'rate']]);
  });

  it('S10: nothing shows while an account action is busy', () => {
    reset({}, { busy: 'signIn' });
    expect(play(1, 100)).toEqual([]);
    expect(mock.prompts.rateShown).toBe(0);
  });
});

describe('takeBetweenLevelPrompt and the answers (AC-37, AC-39)', () => {
  it('logs which pop-up was chosen, with the level', () => {
    play(1, 7);
    expect(analytics.logEvent.mock.calls).toEqual([['rate_prompt_shown', { level: 7 }]]);
  });

  it('logs each answer, and only RATE changes the document', () => {
    reset({ rateShown: 1, rateDueWin: 20 });
    answerRatePrompt('later');
    expect(mock.prompts).toEqual({ ...DEFAULT_PROMPTS, rateShown: 1, rateDueWin: 20 });
    answerRatePrompt('rate');
    expect(mock.prompts.rateDone).toBe(true);
    expect(analytics.logEvent.mock.calls).toEqual([
      ['rate_prompt_result', { result: 'later' }],
      ['rate_prompt_result', { result: 'rate' }],
    ]);
  });

  it('never offers the rate pop-up off Android', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    reset({ wins: 10, rateDueWin: 5 });
    expect(play(11, 50)).toEqual([]);
  });
});
