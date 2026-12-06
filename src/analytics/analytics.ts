import Constants from 'expo-constants';

import {
  type AnalyticsEventArgs,
  type AnalyticsEventName,
  type AnalyticsScreen,
} from '@/analytics/events';
import {
  createMixpanelClient,
  createMixpanelSink,
  type MixpanelSink,
  readMixpanelEnv,
  resolveMixpanelConfig,
} from '@/analytics/mixpanel';
import { getNativeFirebase, type NativeFirebase } from '@/native-firebase';

/** Warning A1, logged at most once per app session; detail: the event name, or `screen_view`. */
export const ANALYTICS_FAILED_WARNING =
  'An analytics event could not be logged; analytics errors are ignored.';

const SCREEN_VIEW_DETAIL = 'screen_view';

/** The Mixpanel event for a screen view, with a `screen_name` property like Firebase's. */
export const MIXPANEL_SCREEN_VIEW_EVENT = 'screen_view';

export type AnalyticsDeps = {
  getNative: () => NativeFirebase | null;
  /** Mixpanel, or null (the default) when this build has no Mixpanel token. */
  mixpanel?: MixpanelSink | null;
  warn: (message: string, detail: string) => void;
};

export type Analytics = {
  logEvent<N extends AnalyticsEventName>(name: N, ...args: AnalyticsEventArgs<N>): void;
  logScreenView(screen: AnalyticsScreen): void;
};

/**
 * Makes the analytics API. Both functions return at once, never throw and never make the caller
 * wait. Each call goes to Firebase (when native Firebase is on) and to Mixpanel (when it has a
 * token); the two are independent. A failing native call is caught and warns A1 at most once.
 */
export function createAnalytics({ getNative, mixpanel = null, warn }: AnalyticsDeps): Analytics {
  let hasWarned = false;

  function reportFailure(detail: string) {
    if (hasWarned) {
      return;
    }
    hasWarned = true;
    try {
      warn(ANALYTICS_FAILED_WARNING, detail);
    } catch {
      // A failing logger must not reach the caller.
    }
  }

  return {
    logEvent(name, ...args) {
      const params = args[0] ?? {};
      try {
        const native = getNative();
        native?.analytics.logEvent(name, params);
      } catch {
        reportFailure(name);
      }
      mixpanel?.track(name, params);
    },
    logScreenView(screen) {
      try {
        const native = getNative();
        native?.analytics.logScreenView(screen).catch(() => reportFailure(SCREEN_VIEW_DETAIL));
      } catch {
        reportFailure(SCREEN_VIEW_DETAIL);
      }
      mixpanel?.track(MIXPANEL_SCREEN_VIEW_EVENT, { screen_name: screen });
    },
  };
}

function consoleWarn(message: string, detail: string) {
  console.warn(message, detail);
}

const mixpanelConfig = resolveMixpanelConfig(readMixpanelEnv(), consoleWarn);

const analytics = createAnalytics({
  getNative: getNativeFirebase,
  mixpanel:
    mixpanelConfig &&
    createMixpanelSink({
      config: mixpanelConfig,
      createClient: createMixpanelClient,
      // Mixpanel's own name for the app version, so its reports can break events down by it.
      superProperties: { $app_version_string: Constants.expoConfig?.version ?? 'unknown' },
      warn: consoleWarn,
    }),
  warn: consoleWarn,
});

/**
 * Logs a Table E event in the background: `logEvent('level_fail', { level, reason })`, or
 * `logEvent('out_of_hearts')` for an event with no parameters.
 */
export const { logEvent } = analytics;

/** Logs a screen view, with `screen_name` and `screen_class` both set to `screen`. */
export const { logScreenView } = analytics;
