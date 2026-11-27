/**
 * Which ad unit IDs and consent debug geography a build uses (Table U). Pure: the environment and
 * the package's test IDs come in as arguments.
 */
import { type AdsEnv } from '@/ads/env';
import {
  type AdFormat,
  type BannerAdHandle,
  type ConsentDebugGeography,
  type NativeMobileAds,
} from '@/ads/types';

/** An AdMob ad unit ID: `ca-app-pub-`, 16 digits, `/`, 10 digits. */
const AD_UNIT_ID_PATTERN = /^ca-app-pub-[0-9]{16}\/[0-9]{10}$/;

/** Each format's release-build variable, in format order. */
const AD_UNIT_VARIABLES = {
  banner: 'EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID',
  interstitial: 'EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID',
  rewarded: 'EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID',
} as const satisfies Record<AdFormat, keyof AdsEnv>;

const AD_FORMATS = ['banner', 'interstitial', 'rewarded'] as const satisfies readonly AdFormat[];

const CONSENT_DEBUG_GEOGRAPHIES: readonly ConsentDebugGeography[] = [
  'EEA',
  'REGULATED_US_STATE',
  'OTHER',
];

export type AdUnitIds = Readonly<Record<AdFormat, string | null>>;

export type ResolvedAdUnitIds = {
  /** Each format's unit ID, or null when that format is off. */
  ids: AdUnitIds;
  /** The variables that were missing or invalid in a release build, in format order. */
  invalidVariables: readonly string[];
};

/** The trimmed value when it is a valid ad unit ID, else null. */
function validAdUnitId(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return AD_UNIT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

/**
 * Development builds always get Google's test IDs, whatever the environment says, so they never
 * request real ads. Release builds use only the environment's IDs, trimmed and validated; a
 * missing or malformed one turns that format off (null) and is listed in `invalidVariables`.
 */
export function resolveAdUnitIds({
  isDev,
  env,
  testUnitIds,
}: {
  isDev: boolean;
  env: AdsEnv;
  testUnitIds: Readonly<Record<AdFormat, string>>;
}): ResolvedAdUnitIds {
  if (isDev) {
    return {
      ids: {
        banner: testUnitIds.banner,
        interstitial: testUnitIds.interstitial,
        rewarded: testUnitIds.rewarded,
      },
      invalidVariables: [],
    };
  }
  const ids: Record<AdFormat, string | null> = { banner: null, interstitial: null, rewarded: null };
  const invalidVariables: string[] = [];
  for (const format of AD_FORMATS) {
    const variable = AD_UNIT_VARIABLES[format];
    ids[format] = validAdUnitId(env[variable]);
    if (ids[format] === null) {
      invalidVariables.push(variable);
    }
  }
  return { ids, invalidVariables };
}

/**
 * `EEA`, `REGULATED_US_STATE` or `OTHER` (trimmed, any case) as a consent debug geography; anything
 * else is null. The caller applies it in development builds only.
 */
export function parseConsentDebugGeography(raw: string | undefined): ConsentDebugGeography | null {
  const value = raw?.trim().toUpperCase() ?? '';
  return CONSENT_DEBUG_GEOGRAPHIES.find((geography) => geography === value) ?? null;
}

/** The banner to render with this unit ID, frozen so it can be a store snapshot; null when off. */
export function createBannerHandle(
  banner: NativeMobileAds['banner'],
  unitId: string | null,
): BannerAdHandle | null {
  return unitId === null
    ? null
    : Object.freeze({ Component: banner.Component, size: banner.size, unitId });
}
