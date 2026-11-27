import {
  type AnalyticsEventArgs,
  type AnalyticsEventName,
  type AnalyticsScreen,
} from '@/analytics/events';
import { getNativeFirebase, type NativeFirebase } from '@/native-firebase';

/** Warning A1, logged at most once per app session; detail: the event name, or `screen_view`. */
export const ANALYTICS_FAILED_WARNING =
  'An analytics event could not be logged; analytics errors are ignored.';

const SCREEN_VIEW_DETAIL = 'screen_view';

export type AnalyticsDeps = {
  getNative: () => NativeFirebase | null;
  warn: (message: string, detail: string) => void;
};

export type Analytics = {
  logEvent<N extends AnalyticsEventName>(name: N, ...args: AnalyticsEventArgs<N>): void;
  logScreenView(screen: AnalyticsScreen): void;
};

/**
 * Makes the analytics API. Both functions return at once, never throw and never make the caller
 * wait; with native Firebase off they do nothing. A failing native call is caught and warns A1 at
 * most once.
 */
export function createAnalytics({ getNative, warn }: AnalyticsDeps): Analytics {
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
      try {
        const native = getNative();
        native?.analytics.logEvent(name, args[0] ?? {});
      } catch {
        reportFailure(name);
      }
    },
    logScreenView(screen) {
      try {
        const native = getNative();
        native?.analytics.logScreenView(screen).catch(() => reportFailure(SCREEN_VIEW_DETAIL));
      } catch {
        reportFailure(SCREEN_VIEW_DETAIL);
      }
    },
  };
}

const analytics = createAnalytics({
  getNative: getNativeFirebase,
  warn: (message, detail) => console.warn(message, detail),
});

/**
 * Logs a Table E event in the background: `logEvent('level_fail', { level, reason })`, or
 * `logEvent('out_of_hearts')` for an event with no parameters.
 */
export const { logEvent } = analytics;

/** Logs a screen view, with `screen_name` and `screen_class` both set to `screen`. */
export const { logScreenView } = analytics;
