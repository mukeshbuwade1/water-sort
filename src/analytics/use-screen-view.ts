import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { logScreenView } from '@/analytics/analytics';
import { type AnalyticsScreen } from '@/analytics/events';

/** Logs a screen view each time the screen gains focus. */
export function useScreenView(screen: AnalyticsScreen): void {
  useFocusEffect(
    useCallback(() => {
      logScreenView(screen);
    }, [screen]),
  );
}
