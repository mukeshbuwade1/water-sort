import { DEFAULT_REMOTE_SETTINGS, type RemoteSettings } from '@/remote-settings/definitions';
import { createRemoteSettingsStore } from '@/remote-settings/store';

const ACTIVATED: RemoteSettings = {
  ...DEFAULT_REMOTE_SETTINGS,
  undoCostCoins: 20,
  levelRewardCoins: { easy: 1, medium: 2, hard: 3, pro: 4 },
  dailyRewardCoins: [5, 10, 15, 20, 25, 30, 35],
};

describe('the remote settings store (T10)', () => {
  it('gives the defaults when read before setActivated, and keeps them', () => {
    const store = createRemoteSettingsStore();
    const first = store.get();
    expect(first).toBe(DEFAULT_REMOTE_SETTINGS);
    store.setActivated(ACTIVATED);
    expect(store.get()).toBe(first);
    expect(store.get().undoCostCoins).toBe(DEFAULT_REMOTE_SETTINGS.undoCostCoins);
  });

  it('gives the activated values when they arrive before the first read', () => {
    const store = createRemoteSettingsStore();
    store.setActivated(ACTIVATED);
    const first = store.get();
    expect(first).toEqual(ACTIVATED);
    store.setActivated(DEFAULT_REMOTE_SETTINGS);
    expect(store.get()).toBe(first);
  });

  it('returns the same deeply frozen object every time', () => {
    const store = createRemoteSettingsStore();
    store.setActivated(ACTIVATED);
    const first = store.get();
    expect(store.get()).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.levelRewardCoins)).toBe(true);
    expect(Object.isFrozen(first.dailyRewardCoins)).toBe(true);
    expect(Object.isFrozen(ACTIVATED)).toBe(false);
  });
});
