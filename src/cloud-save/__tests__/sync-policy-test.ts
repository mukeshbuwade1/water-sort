import {
  CLOUD_READ_TIMEOUT_MS,
  CLOUD_RETRY_BASE_DELAY_MS,
  CLOUD_RETRY_MAX_DELAY_MS,
  CLOUD_WRITE_DEBOUNCE_MS,
  cloudRetryDelayMs,
  isPermanentCloudError,
} from '@/cloud-save/sync-policy';

describe('cloud save timings', () => {
  it('debounces writes by 3 s, times reads out after 15 s and retries from 5 s to 60 s', () => {
    expect(CLOUD_WRITE_DEBOUNCE_MS).toBe(3_000);
    expect(CLOUD_READ_TIMEOUT_MS).toBe(15_000);
    expect(CLOUD_RETRY_BASE_DELAY_MS).toBe(5_000);
    expect(CLOUD_RETRY_MAX_DELAY_MS).toBe(60_000);
  });
});

describe('cloudRetryDelayMs', () => {
  it.each([
    [1, 5000],
    [2, 10000],
    [3, 20000],
    [4, 40000],
    [5, 60000],
    [6, 60000],
    [100, 60000],
    [0, 5000],
    [-3, 5000],
    [2.7, 10000],
    [NaN, 5000],
    [Infinity, 5000],
  ])('waits the right time after %p failures', (failureCount, expected) => {
    expect(cloudRetryDelayMs(failureCount)).toBe(expected);
  });
});

describe('isPermanentCloudError', () => {
  it.each([
    'permission-denied',
    'not-found',
    'failed-precondition',
    'invalid-argument',
    'unimplemented',
  ])('treats code %p as permanent', (code) => {
    expect(isPermanentCloudError({ code })).toBe(true);
  });

  it.each([
    'unavailable',
    'deadline-exceeded',
    'unauthenticated',
    'resource-exhausted',
    'aborted',
    'internal',
    'unknown',
    'cancelled',
  ])('treats code %p as transient', (code) => {
    expect(isPermanentCloudError({ code })).toBe(false);
  });

  it.each([new TypeError('x'), { code: 42 }, 'permission-denied', null, undefined])(
    'treats %p as transient',
    (error) => {
      expect(isPermanentCloudError(error)).toBe(false);
    },
  );
});
