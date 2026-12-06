import { CONSENT_DENIED, CONSENT_GRANTED, createFakeNative } from '@/ads/__fixtures__/ads-harness';
import type * as ConsentModule from '@/ads/consent';
import type * as GatheringModule from '@/ads/consent-gathering';
import { type NativeConsentInfo } from '@/ads/types';

/** Daily reward calendar AC-10: the "consent is being gathered" flag around gatherSessionConsent. */

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };

function deferred<T>(): Deferred<T> {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: settle };
}

/** Fresh modules, so every test starts a new app session with no gather running. */
function load() {
  jest.resetModules();
  const { gatherSessionConsent } = jest.requireActual<typeof ConsentModule>('@/ads/consent');
  const gathering = jest.requireActual<typeof GatheringModule>('@/ads/consent-gathering');
  return { gatherSessionConsent, ...gathering };
}

describe('getIsGatheringConsent', () => {
  it('is false at the start of the session', () => {
    expect(load().getIsGatheringConsent()).toBe(false);
  });

  it('is true while the gather is pending, and false after it succeeds', async () => {
    const { gatherSessionConsent, getIsGatheringConsent } = load();
    const native = createFakeNative();
    const consent = deferred<NativeConsentInfo>();
    native.gatherConsent.mockReturnValue(consent.promise);

    const gather = gatherSessionConsent(native, null, jest.fn());
    expect(getIsGatheringConsent()).toBe(true);
    consent.resolve(CONSENT_GRANTED);
    await expect(gather).resolves.toEqual(CONSENT_GRANTED);
    expect(getIsGatheringConsent()).toBe(false);
  });

  it('stays true through the fallback to the saved consent, then is false', async () => {
    const { gatherSessionConsent, getIsGatheringConsent } = load();
    const native = createFakeNative();
    const saved = deferred<NativeConsentInfo>();
    native.gatherConsent.mockRejectedValue(new Error('network'));
    native.getConsentInfo.mockReturnValue(saved.promise);
    const onGatherFailed = jest.fn();

    const gather = gatherSessionConsent(native, null, onGatherFailed);
    await Promise.resolve();
    await Promise.resolve();
    expect(onGatherFailed).toHaveBeenCalledTimes(1);
    expect(getIsGatheringConsent()).toBe(true);
    saved.resolve(CONSENT_DENIED);
    await expect(gather).resolves.toEqual(CONSENT_DENIED);
    expect(getIsGatheringConsent()).toBe(false);
  });

  it('is false after both the gather and the saved consent fail', async () => {
    const { gatherSessionConsent, getIsGatheringConsent } = load();
    const native = createFakeNative();
    native.gatherConsent.mockRejectedValue(new Error('network'));
    native.getConsentInfo.mockRejectedValue(new Error('storage'));

    await expect(gatherSessionConsent(native, null, jest.fn())).resolves.toEqual({
      canRequestAds: false,
      privacyOptionsRequired: false,
    });
    expect(getIsGatheringConsent()).toBe(false);
  });
});

describe('subscribeConsentGathering', () => {
  it('notifies subscribers when the gather starts and when it settles, until they unsubscribe', async () => {
    const { gatherSessionConsent, getIsGatheringConsent, subscribeConsentGathering } = load();
    const seen: boolean[] = [];
    const unsubscribe = subscribeConsentGathering(() => seen.push(getIsGatheringConsent()));

    await gatherSessionConsent(createFakeNative(), null, jest.fn());
    expect(seen).toEqual([true, false]);

    unsubscribe();
    await gatherSessionConsent(createFakeNative(), null, jest.fn());
    expect(seen).toEqual([true, false]);
  });

  it('notifies only on a change while two gathers overlap', async () => {
    const { gatherSessionConsent, getIsGatheringConsent, subscribeConsentGathering } = load();
    const first = createFakeNative();
    const second = createFakeNative();
    const firstConsent = deferred<NativeConsentInfo>();
    first.gatherConsent.mockReturnValue(firstConsent.promise);
    const listener = jest.fn();
    subscribeConsentGathering(listener);

    const firstGather = gatherSessionConsent(first, null, jest.fn());
    await gatherSessionConsent(second, null, jest.fn());
    expect(getIsGatheringConsent()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    firstConsent.resolve(CONSENT_GRANTED);
    await firstGather;
    expect(getIsGatheringConsent()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('keeps gathering and notifying the others when a subscriber throws', async () => {
    const { gatherSessionConsent, getIsGatheringConsent, subscribeConsentGathering } = load();
    subscribeConsentGathering(() => {
      throw new Error('subscriber failed');
    });
    const listener = jest.fn();
    subscribeConsentGathering(listener);

    await expect(gatherSessionConsent(createFakeNative(), null, jest.fn())).resolves.toEqual(
      CONSENT_GRANTED,
    );
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getIsGatheringConsent()).toBe(false);
  });
});
