import {
  type ConsentDebugGeography,
  type NativeConsentInfo,
  type NativeMobileAds,
} from '@/ads/types';

/** The consent when neither this session nor an earlier one could gather any: no ads. */
export const NO_CONSENT: NativeConsentInfo = Object.freeze({
  canRequestAds: false,
  privacyOptionsRequired: false,
});

/**
 * AC-7 steps 2 and 3: gathers this session's consent (Google's UMP form, when required). If that
 * rejects, `onGatherFailed` gets the error and the consent saved by an earlier session is used;
 * if reading that rejects too, there is none. Never rejects.
 */
export async function gatherSessionConsent(
  native: NativeMobileAds,
  debugGeography: ConsentDebugGeography | null,
  onGatherFailed: (error: unknown) => void,
): Promise<NativeConsentInfo> {
  try {
    return await native.gatherConsent(debugGeography);
  } catch (error: unknown) {
    onGatherFailed(error);
  }
  try {
    return await native.getConsentInfo();
  } catch {
    return NO_CONSENT;
  }
}
