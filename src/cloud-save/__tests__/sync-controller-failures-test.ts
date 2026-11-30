import { C, NEWER_SCHEMA_VERSION } from '@/cloud-save/__fixtures__/player-data';
import {
  createSyncHarness,
  DENIED,
  flush,
  HOUR_MS,
  NET,
  startLive,
  startReading,
  warnCount,
  WARNINGS,
  type SyncHarness,
} from '@/cloud-save/__fixtures__/sync-harness';

const T0 = 10_000_000;

/** Expects a read exactly `delayMs` from now, and not a moment earlier. */
function expectReadAfter(h: SyncHarness, delayMs: number): void {
  const before = h.readCount();
  jest.advanceTimersByTime(delayMs - 1);
  expect(h.readCount()).toBe(before);
  jest.advanceTimersByTime(1);
  expect(h.readCount()).toBe(before + 1);
}

/** Tries every way to make the controller read or write again. */
function pokeEverything(h: SyncHarness): void {
  h.changeLocal({ coins: 777 });
  jest.advanceTimersByTime(HOUR_MS);
  h.setActive(true);
  h.setActive(false);
  h.setActive(true);
  h.setAuth('signedOut');
  h.setAuth('signedIn', 'u1');
  h.setAuth('signedIn', 'u2');
  jest.advanceTimersByTime(HOUR_MS);
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('cloud sync controller: read failures', () => {
  it('S16: retries a failed read with backoff and writes nothing until it succeeds', async () => {
    const h = startReading();
    await h.rejectRead(NET);
    expect(h.status()).toBe('waiting');
    expect(h.warnings()).toEqual([[WARNINGS.C1, 'unavailable']]);
    h.changeLocal({ coins: 150 });
    for (const delay of [5_000, 10_000, 20_000, 40_000, 60_000]) {
      expectReadAfter(h, delay);
      await h.rejectRead(NET);
    }
    h.changeLocal({ coins: 160 });
    expectReadAfter(h, 60_000);
    expect(h.writeCount()).toBe(0);
    await h.resolveRead(null);
    expect(h.readCount()).toBe(7);
    expect(h.writeCount()).toBe(1);
    expect(h.lastWrite().data.coins).toBe(160);
    expect(warnCount(h, WARNINGS.C1)).toBe(1);
  });

  it('S17: retries only in the foreground, and at once on returning to it', async () => {
    const h = startReading();
    await h.rejectRead(NET);
    jest.advanceTimersByTime(1_000);
    h.setActive(false);
    jest.advanceTimersByTime(600_000);
    expect(h.readCount()).toBe(1);
    h.setActive(true);
    expect(h.readCount()).toBe(2);
  });

  it('S18: a permanent read error turns cloud save off', async () => {
    const h = startReading();
    await h.rejectRead(DENIED);
    expect(h.status()).toBe('off');
    expect(h.warnings()).toEqual([[WARNINGS.C2, 'permission-denied']]);
    pokeEverything(h);
    expect(h.readCount()).toBe(1);
    expect(h.writeCount()).toBe(0);
    expect(h.status()).toBe('off');
  });

  it('S19: times a read out after 15 s and ignores its late answer', async () => {
    const h = startReading();
    jest.advanceTimersByTime(14_999);
    expect(h.warnings()).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(h.warnings()).toEqual([[WARNINGS.C1, 'timeout']]);
    expect(h.status()).toBe('waiting');
    expectReadAfter(h, 5_000);
    // The first read answers late, while the retry is in flight.
    await h.resolveRead(C, 0);
    expect(h.deps.updateLocal).not.toHaveBeenCalled();
    expect(h.writeCount()).toBe(0);
    expect(h.status()).toBe('reading');
  });

  it('ignores a read that settles after a sign-out, and reads again on sign-in', async () => {
    const h = startReading();
    h.setAuth('signedOut');
    await h.resolveRead(C);
    expect(h.deps.updateLocal).not.toHaveBeenCalled();
    expect(h.writeCount()).toBe(0);
    h.setAuth('signedIn', 'u1');
    expect(h.readCount()).toBe(2);
  });

  it('ignores a read that fails after a uid change', async () => {
    const h = startReading();
    h.setAuth('signedIn', 'u2');
    await h.rejectRead(DENIED, 0);
    expect(h.status()).toBe('reading');
    expect(h.warnings()).toEqual([]);
  });
});

describe('cloud sync controller: stop and safety', () => {
  it('S26: stop cancels everything, and a later start does nothing', async () => {
    const h = startReading();
    await h.rejectRead(NET);
    h.controller.stop();
    expect(h.status()).toBe('off');
    for (const unsubscribe of h.unsubscribers) {
      expect(unsubscribe).toHaveBeenCalledTimes(1);
    }
    h.controller.start();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.readCount()).toBe(1);
    expect(h.writeCount()).toBe(0);
    expect(h.resolveDeps).toHaveBeenCalledTimes(1);
    expect(h.status()).toBe('off');
  });

  it('ignores a read that settles after stop', async () => {
    const h = startReading();
    h.controller.stop();
    await h.resolveRead(C);
    expect(h.deps.updateLocal).not.toHaveBeenCalled();
    expect(h.writeCount()).toBe(0);
  });

  it('S31: a read that throws synchronously is a transient failure', () => {
    const h = createSyncHarness({ auth: { status: 'signedIn', uid: 'u1' } });
    h.deps.readCloud.mockImplementationOnce(() => {
      throw new TypeError('secret request details');
    });
    expect(() => h.controller.start()).not.toThrow();
    expect(h.status()).toBe('waiting');
    expect(h.warnings()).toEqual([[WARNINGS.C1, 'TypeError']]);
    expectReadAfter(h, 5_000);
  });

  it('S31: a write that throws a permanent error synchronously turns cloud save off', async () => {
    const h = await startLive();
    h.deps.writeCloud.mockImplementationOnce(() => {
      throw DENIED;
    });
    h.changeLocal({ coins: 150 });
    expect(() => jest.advanceTimersByTime(3_000)).not.toThrow();
    expect(h.status()).toBe('off');
    expect(h.warnings()).toEqual([[WARNINGS.C2, 'permission-denied']]);
  });

  it('turns off quietly, never throwing, when a dependency throws', async () => {
    const h = await startLive();
    jest.spyOn(h.deps, 'getLocal').mockImplementation(() => {
      throw new Error('broken store');
    });
    h.changeLocal({ coins: 150 });
    expect(() => jest.advanceTimersByTime(3_000)).not.toThrow();
    expect(() => h.setActive(false)).not.toThrow();
    expect(h.status()).toBe('off');
    expect(h.warnings()).toEqual([]);
  });

  it('S32: no warning carries a uid or a document value', async () => {
    const scenarios: SyncHarness[] = [];
    const blocked = startReading(undefined, 'u2');
    await blocked.resolveRead({ ...C, schemaVersion: NEWER_SCHEMA_VERSION });
    const invalid = startReading();
    await invalid.resolveRead({ ...C, coins: 'abc', currentLevel: 99999 });
    const retrying = startReading();
    await retrying.rejectRead(NET);
    const denied = startReading();
    await denied.rejectRead(DENIED);
    const writeRetrying = await startLive();
    writeRetrying.changeLocal({ coins: 900 });
    jest.advanceTimersByTime(3_000);
    await writeRetrying.rejectWrite(NET);
    await flush();
    scenarios.push(blocked, invalid, retrying, denied, writeRetrying);
    const allArgs = scenarios.flatMap((h) => h.warnings().flat());
    expect(allArgs.length).toBeGreaterThanOrEqual(10);
    for (const text of ['u1', 'u2', 'Cloud Name', 'Local Name', '900']) {
      expect(allArgs.some((arg) => arg.includes(text))).toBe(false);
    }
  });
});
