import {
  type AdUnitIds,
  createBannerHandle,
  parseConsentDebugGeography,
  resolveAdUnitIds,
} from '@/ads/ad-units';
import { createAdsStore } from '@/ads/ads-store';
import { gatherSessionConsent } from '@/ads/consent';
import { type AdsEnv } from '@/ads/env';
import {
  createFullScreenSlot,
  type FullScreenSlot,
  type TimeoutHandle,
} from '@/ads/full-screen-slot';
import { type InterstitialSettings, shouldShowInterstitial } from '@/ads/interstitial-policy';
import {
  type AdsState,
  type BannerAdHandle,
  type FullScreenFormat,
  type MobileAdsLoad,
  type NativeConsentInfo,
  type NativeMobileAds,
  type RewardedRequest,
} from '@/ads/types';
import { ADS_WARNINGS, type AdsWarning } from '@/ads/warnings';
import { type logEvent } from '@/analytics/analytics';
import { adFailReasonParam } from '@/analytics/events';
import { describeErrorCode } from '@/remote-settings/warnings';

export type AdsControllerDeps = {
  /** Builds the adapter from the build's ads environment (the SDK key). */
  load: (env: AdsEnv) => MobileAdsLoad;
  /** `__DEV__`: the consent debug geography is honoured. */
  isDev: boolean;
  /** The raw strings from `src/ads/env.ts`. */
  env: AdsEnv;
  /** Read during each `continueWithInterstitial` call, never earlier. */
  getSettings: () => InterstitialSettings;
  isNoAds: () => boolean;
  now: () => number;
  logEvent: typeof logEvent;
  warn: (message: string, detail: string) => void;
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
};

/** COMPLETED!'s continuation; `interstitialShown` is true once `show()` was called for the break. */
export type OnContinue = (interstitialShown: boolean) => void;

/** The ads controller. Call its functions as methods: `controller.start()`. */
export type AdsController = {
  /** Loads the adapter, gathers consent, then initializes the SDK. Once; never throws. */
  start(): void;
  getState(): AdsState;
  subscribe(listener: () => void): () => void;
  /** The banner to render, or null. The same object until it changes. */
  getBanner(): BannerAdHandle | null;
  ensureFullScreenAdsLoaded(): void;
  /** `onContinue(true)` once an interstitial's `show()` was called for this break, else `false`. */
  continueWithInterstitial(completedLevel: number, onContinue: OnContinue): void;
  showRewarded(request: RewardedRequest): boolean;
  /** Never rejects. */
  showPrivacyOptions(): Promise<void>;
  reportBannerLoaded(): void;
  reportBannerFailed(reason: string | undefined): void;
};

const NO_AD_UNIT_IDS: AdUnitIds = { banner: null, interstitial: null, rewarded: null };

/**
 * All ads logic, without React or the package: the adapter, settings, player flag, analytics and
 * timers come in through `AdsControllerDeps`, so the whole flow is tested with fakes. Nothing
 * ad-related happens before consent allows it, and with no adapter every call is inert.
 */
class AdsMachine implements AdsController {
  private readonly store = createAdsStore();
  private started = false;
  private native: NativeMobileAds | null = null;
  private sdk: AdsState['sdk'] = 'pending';
  private isInitializing = false;
  private canRequestAds = false;
  private privacyOptionsRequired = false;
  private unitIds: AdUnitIds = NO_AD_UNIT_IDS;
  private banner: BannerAdHandle | null = null;
  private interstitial: FullScreenSlot | null = null;
  private rewarded: FullScreenSlot | null = null;
  /** COMPLETED! continues since the last interstitial opened, for this app session only. */
  private completedSinceLast = 0;
  /** When the last interstitial or rewarded ad opened (epoch ms), for this app session only. */
  private lastFullScreenAdAt: number | null = null;
  private readonly warned = new Set<AdsWarning>();

  constructor(private readonly deps: AdsControllerDeps) {}

  getState(): AdsState {
    return this.store.getState();
  }

  subscribe(listener: () => void): () => void {
    return this.store.subscribe(listener);
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.run().catch(() => undefined);
  }

  getBanner(): BannerAdHandle | null {
    return this.canRequestAdsNow() && !this.deps.isNoAds() ? this.banner : null;
  }

  ensureFullScreenAdsLoaded(): void {
    if (!this.canRequestAdsNow()) {
      return;
    }
    this.rewarded?.load();
    if (!this.deps.isNoAds()) {
      this.interstitial?.load();
    }
  }

  continueWithInterstitial(completedLevel: number, onContinue: OnContinue): void {
    this.completedSinceLast += 1;
    const slot = this.interstitial;
    const isDue =
      this.canRequestAdsNow() &&
      !this.deps.isNoAds() &&
      shouldShowInterstitial({
        completedLevel,
        completedSinceLast: this.completedSinceLast,
        lastFullScreenAdAt: this.lastFullScreenAdAt,
        now: this.deps.now(),
        settings: this.deps.getSettings(),
      }) &&
      !this.isFullScreenAdShowing();
    if (!isDue) {
      onContinue(false);
      return;
    }
    if (slot === null || slot.getStatus() !== 'ready') {
      onContinue(false);
      this.ensureFullScreenAdsLoaded();
      return;
    }
    slot.show({ placement: 'level_complete', reward: null, onEnd: () => onContinue(true) });
  }

  showRewarded({ placement, amount, onEarned, onClosed }: RewardedRequest): boolean {
    const slot = this.rewarded;
    if (
      !this.canRequestAdsNow() ||
      slot === null ||
      slot.getStatus() !== 'ready' ||
      this.isFullScreenAdShowing()
    ) {
      return false;
    }
    slot.show({ placement, reward: { placement, amount, onEarned }, onEnd: onClosed });
    return true;
  }

  showPrivacyOptions(): Promise<void> {
    return this.openPrivacyOptions().catch(() => undefined);
  }

  reportBannerLoaded(): void {
    this.deps.logEvent('ad_shown', { format: 'banner', placement: 'app_banner' });
  }

  reportBannerFailed(reason: string | undefined): void {
    this.deps.logEvent('ad_failed', {
      format: 'banner',
      stage: 'load',
      reason: adFailReasonParam(reason),
    });
    this.warnOnce('bannerFailed', reason ?? 'unknown');
  }

  /** AC-28 and AC-30: the form's consent replaces the state, and may start the SDK. */
  private async openPrivacyOptions(): Promise<void> {
    const { native } = this;
    if (native === null) {
      return;
    }
    let info: NativeConsentInfo;
    try {
      info = await native.showPrivacyOptionsForm();
    } catch (error: unknown) {
      this.warnOnce('privacyOptionsFailed', describeErrorCode(error));
      return;
    }
    this.applyConsent(info);
    if (info.canRequestAds) {
      this.initializeSdk().catch(() => undefined);
    }
  }

  /** AC-7 steps 1 to 6. */
  private async run(): Promise<void> {
    const native = this.loadAdapter();
    if (native === null) {
      return;
    }
    const consent = await this.gatherConsent(native);
    this.applyConsent(consent);
    if (consent.canRequestAds) {
      await this.initializeSdk();
    }
  }

  /** Step 1, plus the ad unit IDs (AD4). */
  private loadAdapter(): NativeMobileAds | null {
    let result: MobileAdsLoad;
    try {
      result = this.deps.load(this.deps.env);
    } catch {
      result = { native: null, reason: 'loadFailed' };
    }
    if (result.native === null) {
      this.sdk = 'unavailable';
      this.publish();
      this.warnOnce('unavailable', result.reason);
      return null;
    }
    const { native } = result;
    this.native = native;
    const { ids, invalidVariables } = resolveAdUnitIds(this.deps.env);
    this.unitIds = ids;
    this.banner = createBannerHandle(native.banner, ids.banner);
    if (invalidVariables.length > 0) {
      this.warnOnce('invalidAdUnitIds', invalidVariables.join(','));
    }
    this.publish();
    return native;
  }

  /** Steps 2 and 3, with the debug geography in development builds only. */
  private gatherConsent(native: NativeMobileAds): Promise<NativeConsentInfo> {
    const debugGeography = this.deps.isDev
      ? parseConsentDebugGeography(this.deps.env.EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY)
      : null;
    return gatherSessionConsent(native, debugGeography, (error) =>
      this.warnOnce('consentFailed', describeErrorCode(error)),
    );
  }

  /** Step 4, and the privacy options form's result. */
  private applyConsent(info: NativeConsentInfo): void {
    this.canRequestAds = info.canRequestAds;
    this.privacyOptionsRequired = info.privacyOptionsRequired;
    this.publish();
  }

  /** Step 6 (and AC-30): initialize once, then create the ad objects and load them. */
  private async initializeSdk(): Promise<void> {
    const { native } = this;
    if (native === null || this.sdk !== 'pending' || this.isInitializing) {
      return;
    }
    this.isInitializing = true;
    try {
      await native.initialize();
    } catch (error: unknown) {
      this.sdk = 'failed';
      this.publish();
      this.warnOnce('initializeFailed', describeErrorCode(error));
      return;
    } finally {
      this.isInitializing = false;
    }
    this.sdk = 'initialized';
    this.interstitial = this.createSlot(native, 'interstitial');
    this.rewarded = this.createSlot(native, 'rewarded');
    this.publish();
    this.ensureFullScreenAdsLoaded();
  }

  /** The format's one reusable ad object, or null when its unit ID is off or creating it fails. */
  private createSlot(native: NativeMobileAds, format: FullScreenFormat): FullScreenSlot | null {
    const unitId = this.unitIds[format];
    if (unitId === null) {
      return null;
    }
    try {
      return createFullScreenSlot({
        format,
        ad:
          format === 'interstitial'
            ? native.createInterstitial(unitId)
            : native.createRewarded(unitId),
        logEvent: this.deps.logEvent,
        setTimeout: this.deps.setTimeout,
        clearTimeout: this.deps.clearTimeout,
        onChange: () => this.publish(),
        onOpened: () => this.handleOpened(format),
        reload: () => this.ensureFullScreenAdsLoaded(),
      });
    } catch {
      return null;
    }
  }

  /** Pacing (AC-20, AC-22): any full-screen ad sets the gap; only an interstitial resets the count. */
  private handleOpened(format: FullScreenFormat): void {
    this.lastFullScreenAdAt = this.deps.now();
    if (format === 'interstitial') {
      this.completedSinceLast = 0;
    }
  }

  private canRequestAdsNow(): boolean {
    return this.native !== null && this.sdk === 'initialized' && this.canRequestAds;
  }

  private isFullScreenAdShowing(): boolean {
    return (this.interstitial?.isOnScreen() ?? false) || (this.rewarded?.isOnScreen() ?? false);
  }

  private publish(): void {
    this.store.set({
      sdk: this.sdk,
      canRequestAds: this.canRequestAds,
      privacyOptionsRequired: this.privacyOptionsRequired,
      bannerUnitId: this.unitIds.banner,
      interstitial: this.interstitial?.getStatus() ?? 'unavailable',
      rewarded: this.rewarded?.getStatus() ?? 'unavailable',
      isFullScreenAdShowing: this.isFullScreenAdShowing(),
    });
  }

  private warnOnce(warning: AdsWarning, detail: string): void {
    if (this.warned.has(warning)) {
      return;
    }
    this.warned.add(warning);
    try {
      this.deps.warn(ADS_WARNINGS[warning], detail);
    } catch {
      // A failing logger must not break the ads flow.
    }
  }
}

/** Makes the ads controller. Creating it calls nothing native and starts no async work. */
export function createAdsController(deps: AdsControllerDeps): AdsController {
  return new AdsMachine(deps);
}
