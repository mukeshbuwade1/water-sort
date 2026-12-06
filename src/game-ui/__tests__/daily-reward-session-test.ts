import type * as SessionModule from '@/game-ui/daily-reward-session';

/** AC-6: the in-memory "shown on" date. Each test loads a fresh module, as a new app session. */
function loadSession(): typeof SessionModule {
  jest.resetModules();
  return jest.requireActual<typeof SessionModule>('@/game-ui/daily-reward-session');
}

describe('the DAILY REWARD session date', () => {
  it('is null at the start of the session', () => {
    expect(loadSession().getDailyRewardShownOn()).toBeNull();
  });

  it('keeps the date it was marked with', () => {
    const session = loadSession();
    session.markDailyRewardShownOn('2026-12-06');
    expect(session.getDailyRewardShownOn()).toBe('2026-12-06');
  });

  it('replaces it with a later mark', () => {
    const session = loadSession();
    session.markDailyRewardShownOn('2026-12-06');
    session.markDailyRewardShownOn('2026-12-07');
    expect(session.getDailyRewardShownOn()).toBe('2026-12-07');
  });
});
