/** How long the Shop waits for the store to connect, load products or list purchases. */
export const STORE_TIMEOUT_MS = 15_000;

export type TimeoutHandle = ReturnType<typeof setTimeout>;

export type Timers = {
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
};

/** A store call's value, or `timedOut` when it took longer than `STORE_TIMEOUT_MS`. */
export type Timed<T> = { timedOut: false; value: T } | { timedOut: true };

function toValue<T>(value: T): Timed<T> {
  return { timedOut: false, value };
}

/** Calls `call` now, turning a synchronous throw into a rejection. */
export async function callSafely<T>(call: () => Promise<T>): Promise<T> {
  return call();
}

/**
 * Calls `call` and resolves with its value, or with `timedOut` after `STORE_TIMEOUT_MS`. Rejects
 * when the call throws or rejects first. A late result after the timeout is ignored.
 */
export async function callWithTimeout<T>(
  call: () => Promise<T>,
  timers: Timers,
): Promise<Timed<T>> {
  let onTimeout: () => void = () => undefined;
  const timeout = new Promise<Timed<T>>((resolve) => {
    onTimeout = () => resolve({ timedOut: true });
  });
  const handle = timers.setTimeout(() => onTimeout(), STORE_TIMEOUT_MS);
  try {
    return await Promise.race([callSafely(call).then(toValue), timeout]);
  } finally {
    timers.clearTimeout(handle);
  }
}
