import { accountErrorCode, classifyAccountError } from '@/account/errors';
import { warningDetail } from '@/account/warnings';

describe('classifyAccountError (Table E)', () => {
  it.each([
    ['ERR_CANCELLED', 'cancelled'],
    ['ERR_NO_CREDENTIAL', 'no_account'],
    ['auth/network-request-failed', 'network'],
    ['auth/timeout', 'network'],
    ['timeout', 'network'],
    ['unavailable', 'network'],
    ['deadline-exceeded', 'network'],
    ['auth/operation-not-allowed', 'unavailable'],
    ['auth/admin-restricted-operation', 'unavailable'],
    ['auth/invalid-api-key', 'unavailable'],
    ['auth/app-not-authorized', 'unavailable'],
    ['auth/configuration-not-found', 'unavailable'],
    ['auth/project-not-found', 'unavailable'],
    ['auth/api-key-not-valid.-please-pass-a-valid-api-key.', 'unavailable'],
    ['ERR_NO_ACTIVITY', 'other'],
    ['ERR_INTERRUPTED', 'other'],
    ['ERR_PROVIDER_CONFIG', 'other'],
    ['ERR_UNEXPECTED_CREDENTIAL', 'other'],
    ['ERR_GET_CREDENTIAL', 'other'],
    ['auth/invalid-credential', 'other'],
    ['auth/user-disabled', 'other'],
    ['auth/provider-already-linked', 'other'],
    ['permission-denied', 'other'],
  ] as const)('classifies %p as %p in both flows', (code, reason) => {
    expect(classifyAccountError({ code }, 'signIn')).toBe(reason);
    expect(classifyAccountError({ code }, 'delete')).toBe(reason);
  });

  it('reads auth/user-mismatch as wrong_account when deleting, other in sign-in', () => {
    expect(classifyAccountError({ code: 'auth/user-mismatch' }, 'delete')).toBe('wrong_account');
    expect(classifyAccountError({ code: 'auth/user-mismatch' }, 'signIn')).toBe('other');
  });

  it.each([new Error('network down'), { code: 42 }, 'ERR_CANCELLED', null, undefined])(
    'reads an error with no string code (%p) as other',
    (error) => {
      expect(classifyAccountError(error, 'signIn')).toBe('other');
    },
  );

  it('never reads the message', () => {
    const error = Object.assign(new Error('ERR_CANCELLED auth/network-request-failed'), {
      code: 'auth/internal-error',
    });
    expect(classifyAccountError(error, 'signIn')).toBe('other');
  });
});

describe('accountErrorCode and warningDetail', () => {
  it('give the code, cut to 64 characters for warnings', () => {
    expect(accountErrorCode({ code: 'ERR_CANCELLED' })).toBe('ERR_CANCELLED');
    expect(accountErrorCode(new Error('x'))).toBeNull();
    expect(warningDetail({ code: 'a'.repeat(80) })).toBe('a'.repeat(64));
    expect(warningDetail(new Error('secret message'))).toBe('unknown');
    expect(warningDetail({ code: '' })).toBe('unknown');
  });
});
