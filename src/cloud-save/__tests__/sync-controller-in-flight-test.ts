import {
  DENIED,
  flush,
  HOUR_MS,
  NET,
  startLive,
  warnCount,
  WARNINGS,
  type SyncHarness,
} from '@/cloud-save/__fixtures__/sync-harness';

/**
 * At most one write in flight per uid: while offline a write never settles, so later changes only
 * mark the writer dirty, and the latest content goes once when that write settles.
 */

/** Live for u1, then a change to `coins` whose write (the second) is in flight until settled. */
async function startWithWriteInFlight(coins = 150): Promise<SyncHarness> {
  const h = await startLive();
  changeAndWait(h, coins);
  expect(h.writeCount()).toBe(2);
  return h;
}

/** Changes the coins and lets the debounce fire. */
function changeAndWait(h: SyncHarness, coins: number): void {
  h.changeLocal({ coins });
  jest.advanceTimersByTime(3_000);
}

function writtenUids(h: SyncHarness): string[] {
  return h.writes.map((write) => write.uid);
}

beforeEach(() => {
  jest.useFakeTimers({ now: 10_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('cloud sync controller: one write in flight', () => {
  it('W1: offline, five changes and app switches make exactly one write', async () => {
    const h = await startLive();
    for (const coins of [150, 160, 170, 180, 190]) {
      changeAndWait(h, coins);
      h.setActive(false);
      h.setActive(true);
    }
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(150);
  });

  it('W2: once that write is acknowledged, sends the latest content once', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    changeAndWait(h, 170);
    await h.resolveWrite();
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data).toBe(h.local());
    expect(h.lastWrite().data.coins).toBe(170);
    await h.resolveWrite();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(3);
  });

  it('W3: sends nothing more when the content is back to what the settled write sent', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    changeAndWait(h, 150);
    h.setActive(false);
    await h.resolveWrite();
    h.setActive(true);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
  });
});

describe('cloud sync controller: a write in flight that fails', () => {
  it('W4: sends the latest content once at once, and the backoff retry adds nothing', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    await h.rejectWrite(NET);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(160);
    // The retry finds the follow-up in flight, which already carries the latest content.
    jest.advanceTimersByTime(5_000);
    expect(h.writeCount()).toBe(3);
    await h.resolveWrite();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(3);
    expect(warnCount(h, WARNINGS.C5)).toBe(1);
  });

  it('W5: with nothing new, only the usual backoff retry writes again', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    changeAndWait(h, 150);
    await h.rejectWrite(NET);
    jest.advanceTimersByTime(4_999);
    expect(h.writeCount()).toBe(2);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(150);
  });

  it('W6: a permanent error turns cloud save off with no follow-up', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    await h.rejectWrite(DENIED);
    expect(h.status()).toBe('off');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
  });
});

describe('cloud sync controller: flush with a write in flight', () => {
  it('W7: waits for that write, then sends the latest and resolves with its ack', async () => {
    const h = await startWithWriteInFlight();
    const first = h.lastWrite();
    h.changeLocal({ coins: 300 });
    let result: boolean | null = null;
    void h.controller.flush().then((value) => {
      result = value;
      return undefined;
    });
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(2);
    await h.resolveWrite(first);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(300);
    expect(result).toBeNull();
    await h.resolveWrite();
    expect(result).toBe(true);
  });

  it('W8: sends nothing more when that write carries the latest content', async () => {
    const h = await startWithWriteInFlight();
    const result = h.controller.flush();
    await h.resolveWrite();
    await expect(result).resolves.toBe(true);
    expect(h.writeCount()).toBe(2);
  });

  it('W9: resolves false when that write fails, and the retry follows as usual', async () => {
    const h = await startWithWriteInFlight();
    const result = h.controller.flush();
    await h.rejectWrite(NET);
    await expect(result).resolves.toBe(false);
    expect(h.writeCount()).toBe(2);
    jest.advanceTimersByTime(5_000);
    expect(h.writeCount()).toBe(3);
  });

  it('W10: after that write fails, sends the latest and resolves with its ack', async () => {
    const h = await startWithWriteInFlight();
    h.changeLocal({ coins: 300 });
    const result = h.controller.flush();
    await h.rejectWrite(NET);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(300);
    await h.resolveWrite();
    await expect(result).resolves.toBe(true);
  });
});

describe('cloud sync controller: account changes with a write in flight', () => {
  it('W11: a new uid writes at once, and the old write starts nothing when it settles', async () => {
    const h = await startWithWriteInFlight();
    const oldWrite = h.lastWrite();
    changeAndWait(h, 160);
    h.setAuth('signedIn', 'u2');
    await h.resolveRead(null);
    // The old write belongs to another account, so it does not hold back the new uid's first write.
    expect(writtenUids(h)).toEqual(['u1', 'u1', 'u2']);
    await h.resolveWrite(oldWrite);
    // Nor does it free the new uid's slot: the new uid's own write is still in flight.
    changeAndWait(h, 170);
    expect(writtenUids(h)).toEqual(['u1', 'u1', 'u2']);
    await h.resolveWrite();
    expect(writtenUids(h)).toEqual(['u1', 'u1', 'u2', 'u2']);
    expect(h.lastWrite().data.coins).toBe(170);
  });

  it('W12: after sign-out to a new guest, a failure of the old write is ignored', async () => {
    const h = await startWithWriteInFlight();
    const oldWrite = h.lastWrite();
    changeAndWait(h, 160);
    h.controller.hold();
    h.setAuth('signedOut');
    h.setAuth('signedIn', 'u2');
    h.controller.release();
    await h.resolveRead(null);
    await h.rejectWrite(NET, oldWrite);
    jest.advanceTimersByTime(HOUR_MS);
    expect(writtenUids(h)).toEqual(['u1', 'u1', 'u2']);
    expect(h.warnings()).toEqual([]);
    expect(h.status()).toBe('live');
  });

  it('W13: a write that settles while signed out sends nothing until the same uid is back', async () => {
    const h = await startWithWriteInFlight();
    changeAndWait(h, 160);
    h.setAuth('signedOut');
    await h.resolveWrite();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
    h.setAuth('signedIn', 'u1');
    await flush();
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite()).toMatchObject({ uid: 'u1', data: h.local() });
  });

  it('W14: a rewrite asked for while a write is in flight is sent once it settles, even unchanged', async () => {
    const h = await startWithWriteInFlight();
    h.controller.hold();
    h.controller.release({ rewrite: true });
    expect(h.writeCount()).toBe(2);
    await h.resolveWrite();
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite()).toMatchObject({ uid: 'u1', data: h.local() });
    await h.resolveWrite();
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(3);
  });

  it('W15: a rewrite skipped by a hold is still sent on release', async () => {
    const h = await startWithWriteInFlight();
    h.controller.hold();
    h.controller.release({ rewrite: true });
    h.controller.hold();
    await h.resolveWrite();
    expect(h.writeCount()).toBe(2);
    h.controller.release();
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(150);
  });
});
