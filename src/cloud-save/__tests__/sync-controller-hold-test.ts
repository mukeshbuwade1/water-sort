import { C, L, RAW } from '@/cloud-save/__fixtures__/player-data';
import {
  createSyncHarness,
  DENIED,
  flush,
  HOUR_MS,
  NET,
  startLive,
  startReading,
} from '@/cloud-save/__fixtures__/sync-harness';
import { CLOUD_FLUSH_TIMEOUT_MS } from '@/cloud-save/sync-policy';

beforeEach(() => {
  jest.useFakeTimers({ now: 10_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('cloud sync controller: hold (AC-22)', () => {
  it('H1: sends no write while held, and cancels the pending debounce', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    h.controller.hold();
    jest.advanceTimersByTime(HOUR_MS);
    h.changeLocal({ coins: 160 });
    h.setActive(false);
    h.setActive(true);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(1);
  });

  it('H2: cancels a pending write retry', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(3_000);
    await h.rejectWrite(NET);
    h.controller.hold();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
  });

  it('H3: cancels a read in flight and ignores its result', async () => {
    const h = startReading();
    const before = h.local();
    h.controller.hold();
    await h.resolveRead(C);
    expect(h.local()).toBe(before);
    expect(h.writeCount()).toBe(0);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.readCount()).toBe(1);
  });

  it('H4: starts no read retry while held', async () => {
    const h = startReading();
    await h.rejectRead(NET);
    h.controller.hold();
    jest.advanceTimersByTime(HOUR_MS);
    h.setActive(false);
    h.setActive(true);
    expect(h.readCount()).toBe(1);
  });

  it('H5: tracks a new uid while held, but reads nothing until release', async () => {
    const h = await startLive();
    h.controller.hold();
    h.setAuth('signedOut');
    h.setAuth('signedIn', 'u2');
    h.changeLocal({ coins: 5 });
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.readCount()).toBe(1);
    expect(h.writes.map((write) => write.uid)).toEqual(['u1']);
    h.controller.release();
    expect(h.readCount()).toBe(2);
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('u2');
    await h.resolveRead(null);
    expect(h.writes.map((write) => write.uid)).toEqual(['u1', 'u2']);
    expect(h.status()).toBe('live');
  });

  it('H6: never writes to the held uid after the hold, even when it signs back in', async () => {
    const h = await startLive();
    h.controller.hold();
    h.setAuth('signedOut');
    h.changeLocal({ coins: 1 });
    h.setAuth('signedIn', 'u1');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(1);
  });

  it('H7: holding twice, or releasing while not held, does nothing', async () => {
    const h = await startLive();
    h.controller.release();
    h.controller.release({ rewrite: true });
    expect(h.writeCount()).toBe(1);
    h.controller.hold();
    h.controller.hold();
    h.controller.release();
    h.controller.release();
    expect(h.writeCount()).toBe(1);
  });

  it('H8: hold and release do nothing, and never throw, when idle or off', () => {
    const idle = createSyncHarness({ auth: { status: 'signedIn', uid: 'u1' } });
    expect(() => idle.controller.hold()).not.toThrow();
    expect(() => idle.controller.release({ rewrite: true })).not.toThrow();
    expect(idle.status()).toBe('idle');
    const off = createSyncHarness({ available: false });
    off.controller.start();
    off.controller.hold();
    off.controller.release();
    expect(off.status()).toBe('off');
    expect(off.writeCount()).toBe(0);
  });
});

describe('cloud sync controller: release (AC-22)', () => {
  it('R1: a synced uid writes only what changed', async () => {
    const h = await startLive();
    h.controller.hold();
    h.controller.release();
    expect(h.writeCount()).toBe(1);
    h.controller.hold();
    h.changeLocal({ coins: 222 });
    h.controller.release();
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(222);
  });

  it('R2: with rewrite, a synced uid writes the whole document once even when unchanged', async () => {
    const h = await startLive();
    h.controller.hold();
    h.controller.release({ rewrite: true });
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite()).toMatchObject({ uid: 'u1', data: h.local() });
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
  });

  it('R3: a uid not yet synced starts its initial read', async () => {
    const h = startReading();
    h.controller.hold();
    h.controller.release({ rewrite: true });
    expect(h.readCount()).toBe(2);
    await h.resolveRead(null);
    expect(h.writeCount()).toBe(1);
    expect(h.status()).toBe('live');
  });

  it('R4: with nobody signed in, nothing happens until a uid arrives', async () => {
    const h = await startLive();
    h.controller.hold();
    h.setAuth('signingIn');
    h.controller.release();
    expect(h.readCount()).toBe(1);
    h.setAuth('signedIn', 'u3');
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('u3');
  });
});

describe('cloud sync controller: release after an account switch (M9)', () => {
  it('R5: with accountSwitch, the new uid’s first read adds the guest’s coin gain to the account', async () => {
    const h = await startLive({ local: L }, 'guest');
    h.controller.hold();
    h.setAuth('signedIn', 'account');
    expect(h.readCount()).toBe(1);
    h.controller.release({ accountSwitch: true });
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('account');
    await h.resolveRead(RAW);
    // C has 900 coins; the newer guest copy has 100, which is 100 below the 200 it started with.
    expect(h.local().coins).toBe(800);
    await h.resolveWrite();
    expect(h.lastWrite()).toMatchObject({ uid: 'account' });
    expect(h.status()).toBe('live');
  });

  it('R6: reads the auth state again, so a uid change not yet reported is never written as the old uid', async () => {
    const h = await startLive({ local: L }, 'guest');
    const writesBefore = h.writeCount();
    h.controller.hold();
    h.setAuthQuietly('signedIn', 'account');
    h.controller.release({ accountSwitch: true });
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('account');
    expect(h.writeCount()).toBe(writesBefore);
    await h.resolveRead(RAW);
    expect(h.local().coins).toBe(800);
  });

  it('R7: a further uid change before the read merges that uid normally', async () => {
    const h = await startLive({ local: L }, 'guest');
    h.controller.hold();
    h.setAuth('signedIn', 'account');
    h.controller.release({ accountSwitch: true });
    h.controller.hold();
    h.setAuth('signedIn', 'other');
    h.controller.release();
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('other');
    await h.resolveRead(RAW);
    // The plain rule: the newer (local) copy keeps its 100 coins.
    expect(h.local().coins).toBe(100);
  });

  it('R8: without accountSwitch, a new uid merges by the plain rule', async () => {
    const h = await startLive({ local: L }, 'guest');
    h.controller.hold();
    h.setAuth('signedIn', 'account');
    h.controller.release();
    await h.resolveRead(RAW);
    expect(h.local().coins).toBe(100);
  });
});

describe('cloud sync controller: flush (AC-23)', () => {
  it('F1: sends the current document at once, even unchanged, and resolves true on the ack', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 300 });
    const result = h.controller.flush();
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(300);
    await h.resolveWrite();
    await expect(result).resolves.toBe(true);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);

    const again = h.controller.flush();
    expect(h.writeCount()).toBe(3);
    await h.resolveWrite();
    await expect(again).resolves.toBe(true);
  });

  it('F2: resolves false when the server does not answer within 15 s', async () => {
    const h = await startLive();
    let result: boolean | null = null;
    void h.controller.flush().then((value) => {
      result = value;
      return undefined;
    });
    jest.advanceTimersByTime(CLOUD_FLUSH_TIMEOUT_MS - 1);
    await flush();
    expect(result).toBeNull();
    jest.advanceTimersByTime(1);
    await flush();
    expect(result).toBe(false);
  });

  it('F3: resolves false on a rejected write, which is retried as usual', async () => {
    const h = await startLive();
    const result = h.controller.flush();
    await h.rejectWrite(NET);
    await expect(result).resolves.toBe(false);
    jest.advanceTimersByTime(5_000);
    expect(h.writeCount()).toBe(3);
  });

  it('F4: a permanent error resolves false and turns cloud save off', async () => {
    const h = await startLive();
    const result = h.controller.flush();
    await h.rejectWrite(DENIED);
    await expect(result).resolves.toBe(false);
    expect(h.status()).toBe('off');
  });

  it('F5: resolves false, writing nothing, when not live or held', async () => {
    const reading = startReading();
    await expect(reading.controller.flush()).resolves.toBe(false);
    expect(reading.writeCount()).toBe(0);

    const held = await startLive();
    held.controller.hold();
    await expect(held.controller.flush()).resolves.toBe(false);
    expect(held.writeCount()).toBe(1);

    const idle = createSyncHarness();
    await expect(idle.controller.flush()).resolves.toBe(false);
  });
});
