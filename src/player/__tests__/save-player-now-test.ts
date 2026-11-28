import type * as StoreModule from '@/player/store';
import { CURRENT_SCHEMA_VERSION } from '@/player/types';

jest.mock('@/player/storage', () => ({
  readPlayerJson: jest.fn(),
  writePlayerJson: jest.fn(),
}));

type StorageMocks = Record<'readPlayerJson' | 'writePlayerJson', jest.Mock>;

async function flush(): Promise<void> {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
}

/** A fresh player store with nothing hydrated, and the storage mocks behind it. */
function setup(storedJson: string | null) {
  jest.resetModules();
  const storage = jest.requireMock<StorageMocks>('@/player/storage');
  storage.readPlayerJson.mockReset().mockResolvedValue(storedJson);
  storage.writePlayerJson.mockReset().mockResolvedValue(undefined);
  const store = jest.requireActual<typeof StoreModule>('@/player/store');
  return { storage, store };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('savePlayerNow (AC-19)', () => {
  it('writes the current document at once and resolves after the write', async () => {
    const { storage, store } = setup(null);
    store.startPlayerHydration();
    await flush();
    store.updatePlayer((current) => ({ ...current, coins: current.coins + 500 }));

    let finishWrite: () => void = () => undefined;
    storage.writePlayerJson.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishWrite = resolve;
      }),
    );
    let isSaved = false;
    const saving = store.savePlayerNow().then(() => {
      isSaved = true;
      return undefined;
    });
    await flush();
    expect(storage.writePlayerJson).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.writePlayerJson.mock.calls[0][0] as string)).toMatchObject({
      coins: store.getPlayerSnapshot().coins,
    });
    expect(isSaved).toBe(false);

    finishWrite();
    await saving;
    expect(isSaved).toBe(true);

    jest.runAllTimers();
    await flush();
    expect(storage.writePlayerJson).toHaveBeenCalledTimes(1);
  });

  it('never rejects when the write fails', async () => {
    const { storage, store } = setup(null);
    store.startPlayerHydration();
    await flush();
    storage.writePlayerJson.mockRejectedValueOnce(new Error('disk full'));
    await expect(store.savePlayerNow()).resolves.toBeUndefined();
  });

  it('resolves without writing before hydration', async () => {
    const { storage, store } = setup(null);
    await expect(store.savePlayerNow()).resolves.toBeUndefined();
    expect(storage.writePlayerJson).not.toHaveBeenCalled();
  });

  it('resolves without writing when the stored document is from a newer version', async () => {
    const { storage, store } = setup(JSON.stringify({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 }));
    store.startPlayerHydration();
    await flush();
    expect(store.getIsPlayerReady()).toBe(true);
    store.updatePlayer((current) => ({ ...current, coins: current.coins + 1 }));
    await expect(store.savePlayerNow()).resolves.toBeUndefined();
    jest.runAllTimers();
    await flush();
    expect(storage.writePlayerJson).not.toHaveBeenCalled();
  });
});
