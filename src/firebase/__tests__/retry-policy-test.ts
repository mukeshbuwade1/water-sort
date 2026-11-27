import {
  RETRY_BASE_DELAY_MS,
  RETRY_MAX_DELAY_MS,
  describeAuthError,
  isPermanentAuthError,
  retryDelayMs,
} from '@/firebase/retry-policy';

describe('retryDelayMs', () => {
  it('uses a 5 s base and a 5 minute cap', () => {
    expect(RETRY_BASE_DELAY_MS).toBe(5_000);
    expect(RETRY_MAX_DELAY_MS).toBe(300_000);
  });

  it.each([
    [1, 5000],
    [2, 10000],
    [3, 20000],
    [4, 40000],
    [5, 80000],
    [6, 160000],
    [7, 300000],
    [8, 300000],
    [1000, 300000],
    [0, 5000],
    [-3, 5000],
    [2.7, 10000],
    [NaN, 5000],
    [Infinity, 5000],
  ])('waits the right time after %p failures', (failureCount, expected) => {
    expect(retryDelayMs(failureCount)).toBe(expected);
  });
});

describe('isPermanentAuthError and describeAuthError', () => {
  const longCode = `auth/${'x'.repeat(200)}`;

  it.each([
    { code: 'auth/invalid-api-key' },
    { code: 'auth/operation-not-allowed' },
    { code: 'auth/admin-restricted-operation' },
    { code: 'auth/app-not-authorized' },
    { code: 'auth/configuration-not-found' },
    { code: 'auth/project-not-found' },
    { code: 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' },
  ])('treats %p as permanent and describes it by its code', (error) => {
    expect(isPermanentAuthError(error)).toBe(true);
    expect(describeAuthError(error)).toBe(error.code);
  });

  it.each([
    { code: 'auth/network-request-failed' },
    { code: 'auth/too-many-requests' },
    { code: 'auth/internal-error' },
  ])('treats %p as transient and describes it by its code', (error) => {
    expect(isPermanentAuthError(error)).toBe(false);
    expect(describeAuthError(error)).toBe(error.code);
  });

  it('describes an Error without a code by its name', () => {
    const error = new TypeError('x');
    expect(isPermanentAuthError(error)).toBe(false);
    expect(describeAuthError(error)).toBe('TypeError');
  });

  it.each([[{ code: 42 }], ['auth/invalid-api-key'], [null], [undefined]])(
    'describes %p as unknown and not permanent',
    (error) => {
      expect(isPermanentAuthError(error)).toBe(false);
      expect(describeAuthError(error)).toBe('unknown');
    },
  );

  it('cuts a long code to its first 100 characters', () => {
    const error = { code: longCode };
    expect(isPermanentAuthError(error)).toBe(false);
    expect(describeAuthError(error)).toBe(longCode.slice(0, 100));
    expect(describeAuthError(error)).toHaveLength(100);
  });
});
