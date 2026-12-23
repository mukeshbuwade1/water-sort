/**
 * Which ad unit IDs, app key and consent debug geography a build uses (Table U). Pure: the
 * environment comes in as an argument.
 */
import { type AdsEnv } from '@/ads/env';
import {
  type AdFormat,
  type BannerAdHandle,
  type ConsentDebugGeography,
  type NativeMobileAds,
} from '@/ads/types';

/** A LevelPlay ad unit ID or app key: 6 to 32 letters and digits. */
const AD_UNIT_ID_PATTERN = /^[a-z0-9]{6,32}$/i;

/** Each format's release-build variable, in format order. */
const AD_UNIT_VARIABLES = {
  banner: 'EXPO_PUBLIC_LEVELPLAY_BANNER_ID',
  interstitial: 'EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID',
  rewarded: 'EXPO_PUBLIC_LEVELPLAY_REWARDED_ID',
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
  /** The variables that were missing or invalid, in format order. */
  invalidVariables: readonly string[];
};

/** The trimmed value when it is a valid ad unit ID, else null. */
function validAdUnitId(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return AD_UNIT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

/**
 * Every build uses only the environment's IDs, trimmed and validated; a missing or malformed one
 * turns that format off (null) and is listed in `invalidVariables`. (MAX has no shared test IDs:
 * a development build sees test ads by being a registered test device, or by the dashboard's test
 * mode.)
 */
export function resolveAdUnitIds(env: AdsEnv): ResolvedAdUnitIds {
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

/** The app key, trimmed, when it looks like one; else null (ads are then off). */
export function resolveAppKey(env: AdsEnv): string | null {
  return validAdUnitId(env.EXPO_PUBLIC_LEVELPLAY_APP_KEY);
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
