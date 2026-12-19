import { C } from '@/cloud-save/__fixtures__/player-data';
import {
  DENIED,
  flush,
  HOUR_MS,
  NET,
  startLive,
  startReading,
  warnCount,
  WARNINGS,
} from '@/cloud-save/__fixtures__/sync-harness';

beforeEach(() => {
  jest.useFakeTimers({ now: 10_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('cloud sync controller: debounced writes', () => {
  it('S11: writes the latest document 3 s after a change', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(2_999);
    expect(h.writeCount()).toBe(1);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data).toBe(h.local());
    expect(h.lastWrite().data.coins).toBe(150);
  });

  it('S12: each change restarts the timer', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(2_000);
    h.changeLocal({ coins: 160 });
    jest.advanceTimersByTime(2_999);
    expect(h.writeCount()).toBe(1);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(160);
  });

  it('S13: skips a write when the content is back to what was last written', async () => {
    const h = await startLive();
    const settings = h.local().settings;
    h.changeLocal({ settings: { ...settings, sound: !settings.sound } });
    jest.advanceTimersByTime(1_000);
    h.changeLocal({ settings: { ...settings } });
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(1);
  });

  it('S14: leaving the foreground writes at once and drops the timer', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(1_000);
    h.setActive(false);
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(150);
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(2);
  });

  it('S15: leaving the foreground with nothing new writes nothing', async () => {
    const h = await startLive();
    h.setActive(false);
    h.setActive(true);
    expect(h.writeCount()).toBe(1);
  });

  it('S25: queues no second write behind one that never settles, and sends the latest once it does', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(2);
    const first = h.lastWrite();
    h.changeLocal({ coins: 160 });
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(2);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
    await h.resolveWrite(first);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(160);
  });

  it('S24: merges against the local document as it is when the read arrives', async () => {
    const h = startReading();
    h.changeLocal({ coins: 150 });
    expect(h.writeCount()).toBe(0);
    await h.resolveRead(C);
    expect(h.local().coins).toBe(150);
    expect(h.writeCount()).toBe(1);
    expect(h.lastWrite().data.coins).toBe(150);
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(1);
  });
});

describe('cloud sync controller: write failures', () => {
  it('S20: retries a failed write with backoff, even with no change', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(3_000);
    await h.rejectWrite(NET);
    expect(warnCount(h, WARNINGS.C5)).toBe(1);
    expect(h.warnings()).toEqual([[WARNINGS.C5, 'unavailable']]);
    jest.advanceTimersByTime(4_999);
    expect(h.writeCount()).toBe(2);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data).toBe(h.local());
    await h.rejectWrite(NET);
    jest.advanceTimersByTime(9_999);
    expect(h.writeCount()).toBe(3);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(4);
    await h.resolveWrite();
    h.changeLocal({ coins: 160 });
    jest.advanceTimersByTime(3_000);
    expect(h.writeCount()).toBe(5);
    await h.rejectWrite(NET);
    jest.advanceTimersByTime(4_999);
    expect(h.writeCount()).toBe(5);
    jest.advanceTimersByTime(1);
    expect(h.writeCount()).toBe(6);
    expect(warnCount(h, WARNINGS.C5)).toBe(1);
  });

  it('S21: a permanent write error turns cloud save off', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(3_000);
    await h.rejectWrite(DENIED);
    expect(h.status()).toBe('off');
    expect(h.warnings()).toEqual([[WARNINGS.C2, 'permission-denied']]);
    h.changeLocal({ coins: 160 });
    h.setActive(false);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
  });

  it('S30: a write that fails in the background is retried at once in the foreground', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    h.setActive(false);
    expect(h.writeCount()).toBe(2);
    await h.rejectWrite(NET);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(2);
    h.setActive(true);
    expect(h.writeCount()).toBe(3);
    expect(h.lastWrite().data.coins).toBe(150);
  });
});

describe('cloud sync controller: auth changes while live', () => {
  it('S22: a new uid starts over, and nothing more goes to the old one', async () => {
    const h = await startLive();
    const oldWrite = h.lastWrite();
    h.changeLocal({ coins: 150 });
    h.setAuth('signedIn', 'u2');
    jest.advanceTimersByTime(10_000);
    expect(h.writes.filter((write) => write.uid === 'u1')).toHaveLength(1);
    expect(h.deps.readCloud).toHaveBeenLastCalledWith('u2');
    expect(h.status()).toBe('reading');
    await h.resolveRead(null);
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().uid).toBe('u2');
    expect(oldWrite.uid).toBe('u1');
  });

  it('S22: a new uid writes once even when local equals the last write to the old uid', async () => {
    const h = await startLive();
    h.setAuth('signedIn', 'u2');
    await h.resolveRead(null);
    expect(h.writes.map((write) => write.uid)).toEqual(['u1', 'u2']);
  });

  it('ignores a failure of a write to the old uid', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(3_000);
    const oldWrite = h.lastWrite();
    h.setAuth('signedIn', 'u2');
    await h.resolveRead(null);
    await h.rejectWrite(DENIED, oldWrite);
    expect(h.status()).toBe('live');
    expect(h.warnings()).toEqual([]);
  });

  it('S23: writes nothing while signed out, then writes at once when the same uid is back', async () => {
    const h = await startLive();
    h.changeLocal({ coins: 150 });
    h.setAuth('signedOut');
    expect(h.status()).toBe('waiting');
    h.changeLocal({ coins: 160 });
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.writeCount()).toBe(1);
    h.setAuth('signedIn', 'u1');
    await flush();
    expect(h.readCount()).toBe(1);
    expect(h.status()).toBe('live');
    expect(h.writeCount()).toBe(2);
    expect(h.lastWrite().data.coins).toBe(160);
  });
});
