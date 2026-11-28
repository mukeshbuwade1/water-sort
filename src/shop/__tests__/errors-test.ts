import { classifyStoreError, purchaseFailReasonFor, storeErrorCode } from '@/shop/errors';

describe('classifyStoreError (Table E)', () => {
  it.each([
    ['user-cancelled', 'cancelled'],
    ['already-owned', 'alreadyOwned'],
    ['pending', 'pending'],
    ['deferred-payment', 'pending'],
    ['network-error', 'network'],
    ['service-disconnected', 'network'],
    ['service-timeout', 'network'],
    ['service-error', 'network'],
    ['connection-closed', 'network'],
    ['remote-error', 'network'],
    ['billing-unavailable', 'unavailable'],
    ['iap-not-available', 'unavailable'],
    ['item-unavailable', 'unavailable'],
    ['sku-not-found', 'unavailable'],
    ['feature-not-supported', 'unavailable'],
    ['not-prepared', 'unavailable'],
    ['init-connection', 'unavailable'],
    ['query-product', 'unavailable'],
    ['developer-error', 'other'],
    ['unknown', 'other'],
    ['', 'other'],
    ['constructor', 'other'],
  ] as const)('maps %p to %p', (code, kind) => {
    expect(classifyStoreError(code)).toBe(kind);
  });

  it('maps no code to other', () => {
    expect(classifyStoreError(undefined)).toBe('other');
  });
});

describe('storeErrorCode', () => {
  it('reads a string code', () => {
    expect(storeErrorCode(Object.assign(new Error('raw message'), { code: 'network-error' }))).toBe(
      'network-error',
    );
    expect(storeErrorCode({ code: 'user-cancelled' })).toBe('user-cancelled');
  });

  it.each([[undefined], [null], ['network-error'], [{ code: 7 }], [{ message: 'no code' }]])(
    'is undefined for %p',
    (error) => {
      expect(storeErrorCode(error)).toBeUndefined();
    },
  );
});

describe('purchaseFailReasonFor (AC-28)', () => {
  it('sends alreadyOwned as already_owned and keeps the other names', () => {
    expect(purchaseFailReasonFor('cancelled')).toBe('cancelled');
    expect(purchaseFailReasonFor('alreadyOwned')).toBe('already_owned');
    expect(purchaseFailReasonFor('network')).toBe('network');
    expect(purchaseFailReasonFor('unavailable')).toBe('unavailable');
    expect(purchaseFailReasonFor('other')).toBe('other');
  });
});
