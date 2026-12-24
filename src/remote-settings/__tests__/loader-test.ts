import { type NativeFirebase, type NativeRemoteValue } from '@/native-firebase/types';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { createRemoteSettingsLoader } from '@/remote-settings/loader';
import { createRemoteSettingsStore } from '@/remote-settings/store';

const R1 = 'Remote settings could not be read; this session uses the built-in settings.';
const R2 = 'Remote settings could not be fetched; the next launch tries again.';
const R3 = 'Remote settings had invalid values, which were ignored.';

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };

function deferred<T>(): Deferred<T> {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: settle };
}

/** Lets pending promise callbacks run. */
async function flush(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

function fakeNative(values: Record<string, NativeRemoteValue> = {}) {
  const calls: string[] = [];
  const remoteConfig = {
    setMinimumFetchIntervalMillis: jest.fn((ms: number) => {
      calls.push(`interval:${ms}`);
    }),
    ensureInitialized: jest.fn(() => {
      calls.push('ensureInitialized');
      return Promise.resolve();
    }),
    getAll: jest.fn(() => {
      calls.push('getAll');
      return values;
    }),
    fetchAndActivate: jest.fn(() => {
      calls.push('fetchAndActivate');
      return Promise.resolve(true);
    }),
  };
  const analytics = { logEvent: jest.fn(), logScreenView: jest.fn() };
  const native: NativeFirebase = { analytics, remoteConfig };
  return { native, remoteConfig, calls };
}

function setup(native: NativeFirebase | null, { isDev = false } = {}) {
  const store = createRemoteSettingsStore();
  const warn = jest.fn();
  const getNative = jest.fn(() => native);
  const loader = createRemoteSettingsLoader({ getNative, store, isDev, warn });
  return { store, warn, getNative, loader };
}

describe('the remote settings loader (T11)', () => {
  it('does nothing without native Firebase, and the session uses the defaults', async () => {
    const { store, warn, loader } = setup(null);
    expect(loader.start()).toBeUndefined();
    await flush();
    expect(warn).not.toHaveBeenCalled();
    expect(store.get()).toBe(DEFAULT_REMOTE_SETTINGS);
  });

  it.each([
    [false, 43_200_000],
    [true, 60_000],
  ])('with isDev %s sets the fetch interval to %i ms', async (isDev, interval) => {
    const { native, remoteConfig } = fakeNative();
    const { loader } = setup(native, { isDev });
    loader.start();
    await flush();
    expect(remoteConfig.setMinimumFetchIntervalMillis).toHaveBeenCalledWith(interval);
  });

  it('runs the interval, ensureInitialized, getAll, then fetchAndActivate, and applies the read values', async () => {
    const { native, calls } = fakeNative({ undo_cost_coins: { value: '30', source: 'remote' } });
    const { store, warn, loader } = setup(native);
    loader.start();
    await flush();
    expect(calls).toEqual(['interval:43200000', 'ensureInitialized', 'getAll', 'fetchAndActivate']);
    expect(store.get()).toEqual({ ...DEFAULT_REMOTE_SETTINGS, undoCostCoins: 30 });
    expect(warn).not.toHaveBeenCalled();
  });

  it('never applies values activated by this launch’s fetch', async () => {
    const values: Record<string, NativeRemoteValue> = {};
    const { native, remoteConfig } = fakeNative(values);
    const fetched = deferred<boolean>();
    remoteConfig.fetchAndActivate.mockImplementation(() => fetched.promise);
    const { store, loader } = setup(native);
    loader.start();
    await flush();
    values.undo_cost_coins = { value: '99', source: 'remote' };
    fetched.resolve(true);
    await flush();
    expect(remoteConfig.getAll).toHaveBeenCalledTimes(1);
    expect(store.get()).toEqual(DEFAULT_REMOTE_SETTINGS);
    expect(store.get().undoCostCoins).toBe(50);
  });
});

describe('remote settings loader failures (T11)', () => {
  it('warns R1 with the error code when ensureInitialized rejects, and still fetches', async () => {
    const { native, remoteConfig } = fakeNative({
      undo_cost_coins: { value: '30', source: 'remote' },
    });
    remoteConfig.ensureInitialized.mockRejectedValue(
      Object.assign(new Error('secret details'), { code: 'remoteConfig/internal' }),
    );
    const { store, warn, loader } = setup(native);
    loader.start();
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(R1, 'remoteConfig/internal');
    expect(remoteConfig.getAll).not.toHaveBeenCalled();
    expect(remoteConfig.fetchAndActivate).toHaveBeenCalledTimes(1);
    expect(store.get()).toBe(DEFAULT_REMOTE_SETTINGS);
  });

  it('warns R1 with unknown when getAll throws an error without a code', async () => {
    const { native, remoteConfig } = fakeNative();
    remoteConfig.getAll.mockImplementation(() => {
      throw new Error('boom');
    });
    const { warn, loader } = setup(native);
    loader.start();
    await flush();
    expect(warn).toHaveBeenCalledWith(R1, 'unknown');
    expect(remoteConfig.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  it('warns R2 with the error code, cut to 64 characters, when the fetch rejects', async () => {
    const { native, remoteConfig } = fakeNative();
    const longCode = `remoteConfig/${'x'.repeat(80)}`;
    remoteConfig.fetchAndActivate.mockRejectedValue({ code: longCode });
    const { warn, loader } = setup(native);
    loader.start();
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(R2, longCode.slice(0, 64));
  });

  it('warns R3 once with the invalid keys, never their values, and keeps the valid ones', async () => {
    const { native } = fakeNative({
      undo_cost_coins: { value: '-5', source: 'remote' },
      level_reward_pro: { value: 'lots', source: 'remote' },
      refill_lives_cost_coins: { value: '120', source: 'remote' },
    });
    const { store, warn, loader } = setup(native);
    loader.start();
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(R3, 'undo_cost_coins,level_reward_pro');
    expect(store.get()).toEqual({ ...DEFAULT_REMOTE_SETTINGS, refillLivesCostCoins: 120 });
  });

  it('runs once when started twice', async () => {
    const { native, remoteConfig } = fakeNative();
    const { getNative, loader } = setup(native);
    loader.start();
    loader.start();
    await flush();
    expect(getNative).toHaveBeenCalledTimes(1);
    expect(remoteConfig.ensureInitialized).toHaveBeenCalledTimes(1);
    expect(remoteConfig.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  it('never throws, even when everything fails', async () => {
    const { native, remoteConfig } = fakeNative();
    remoteConfig.setMinimumFetchIntervalMillis.mockImplementation(() => {
      throw new Error('bad settings');
    });
    remoteConfig.fetchAndActivate.mockImplementation(() => {
      throw new Error('sync failure');
    });
    const warn = jest.fn(() => {
      throw new Error('logger down');
    });
    const loader = createRemoteSettingsLoader({
      getNative: () => native,
      store: createRemoteSettingsStore(),
      isDev: false,
      warn,
    });
    expect(() => loader.start()).not.toThrow();
    await flush();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('never throws when getNative throws', async () => {
    const loader = createRemoteSettingsLoader({
      getNative: () => {
        throw new Error('boom');
      },
      store: createRemoteSettingsStore(),
      isDev: false,
      warn: jest.fn(),
    });
    expect(() => loader.start()).not.toThrow();
    await flush();
  });
});
