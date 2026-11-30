import {
  DEFAULT_PROMPTS,
  MAX_PROMPT_SHOWS,
  MAX_PROMPT_WINS,
  type PlayerPrompts,
} from '@/player/prompts';
import {
  armRate,
  type BreakInput,
  canArmRate,
  planBreak,
  type PromptSettings,
} from '@/prompts/prompt-policy';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';

const SETTINGS: PromptSettings = DEFAULT_REMOTE_SETTINGS;

function input(overrides: Partial<BreakInput> = {}): BreakInput {
  return {
    completedLevel: 1,
    interstitialShown: false,
    isGoogle: false,
    canPromptSignIn: true,
    canPromptRate: true,
    settings: SETTINGS,
    ...overrides,
  };
}

function prompts(overrides: Partial<PlayerPrompts> = {}): PlayerPrompts {
  return { ...DEFAULT_PROMPTS, ...overrides };
}

describe('planBreak steps (AC-37)', () => {
  it('uses the default timings', () => {
    expect(SETTINGS).toMatchObject({
      signInPromptFirstLevel: 5,
      signInPromptEveryLevels: 10,
      signInPromptMaxShows: 3,
      ratePromptDelayWins: 3,
      ratePromptRetryWins: 10,
      ratePromptMaxShows: 2,
    });
  });

  it('step 1: arms the rate pop-up for a Google account from the count before this win', () => {
    const google = input({ completedLevel: 8, isGoogle: true, canPromptSignIn: false });
    const plan = planBreak(prompts({ wins: 7 }), google);
    expect(plan.prompts).toMatchObject({ wins: 8, rateDueWin: 10 });
    expect(plan.prompt).toBeNull();
  });

  it('step 1: never re-arms once shown, scheduled or rated', () => {
    for (const p of [{ rateShown: 1 }, { rateDueWin: 50 }, { rateDone: true }]) {
      const plan = planBreak(
        prompts({ wins: 7, ...p }),
        input({ isGoogle: true, canPromptRate: false }),
      );
      expect(plan.prompts.rateDueWin).toBe(p.rateDueWin ?? 0);
    }
  });

  it('step 3: an interstitial break counts the win but shows nothing', () => {
    const plan = planBreak(
      prompts({ wins: 9 }),
      input({ completedLevel: 10, interstitialShown: true }),
    );
    expect(plan).toEqual({ prompts: prompts({ wins: 10 }), prompt: null });
  });

  it('step 4: the sign-in pop-up needs canPromptSignIn, a show left and its level', () => {
    expect(planBreak(prompts(), input({ completedLevel: 4 })).prompt).toBeNull();
    expect(
      planBreak(prompts(), input({ completedLevel: 5, canPromptSignIn: false })).prompt,
    ).toBeNull();
    const plan = planBreak(prompts(), input({ completedLevel: 5 }));
    expect(plan.prompt).toBe('signIn');
    expect(plan.prompts).toMatchObject({ signInShown: 1, signInLastLevel: 5 });
  });

  it('step 5: the rate pop-up needs Android, not rated, a show left and its win count', () => {
    const due = prompts({ wins: 7, rateDueWin: 8 });
    expect(planBreak(due, input({ canPromptRate: false })).prompt).toBeNull();
    expect(planBreak({ ...due, rateDone: true }, input()).prompt).toBeNull();
    const plan = planBreak(due, input());
    expect(plan).toEqual({
      prompts: prompts({ wins: 8, rateShown: 1, rateDueWin: 18 }),
      prompt: 'rate',
    });
  });

  it('clamps every number to its range', () => {
    const high = prompts({
      wins: MAX_PROMPT_WINS,
      signInShown: 2,
      rateShown: MAX_PROMPT_SHOWS - 1,
      rateDueWin: 1,
    });
    const settings = { ...SETTINGS, signInPromptMaxShows: 10, ratePromptMaxShows: 10 };
    const plan = planBreak(high, input({ completedLevel: 99_999, settings }));
    expect(plan.prompts.wins).toBe(MAX_PROMPT_WINS);
    expect(plan.prompts.signInLastLevel).toBe(9999);
    const rate = planBreak(high, input({ canPromptSignIn: false, settings }));
    expect(rate.prompts).toMatchObject({ rateShown: MAX_PROMPT_SHOWS, rateDueWin: 0 });
    expect(armRate(prompts({ wins: MAX_PROMPT_WINS }), 1000).rateDueWin).toBe(MAX_PROMPT_WINS);
  });

  it('never mutates its input', () => {
    const before = Object.freeze(prompts({ wins: 4 }));
    const plan = planBreak(before, input({ completedLevel: 5, isGoogle: true }));
    expect(plan.prompts).not.toBe(before);
    expect(before.wins).toBe(4);
  });

  it('canArmRate: never rated, never shown, not scheduled', () => {
    expect(canArmRate(prompts())).toBe(true);
    expect(canArmRate(prompts({ rateDone: true }))).toBe(false);
    expect(canArmRate(prompts({ rateShown: 1 }))).toBe(false);
    expect(canArmRate(prompts({ rateDueWin: 3 }))).toBe(false);
  });
});
