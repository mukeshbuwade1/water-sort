import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toLocalDateString } from '@/utils/local-date';

function readToday(): string {
  return toLocalDateString(Date.now());
}

/**
 * The device-local date (`YYYY-MM-DD`, or `''` for a clock that is not a date). It is read on
 * mount, again each time the screen gains focus, and again when the app returns to the foreground,
 * never in the render body. It does not tick at midnight while the screen stays in view.
 */
export function useLocalToday(): string {
  const [today, setToday] = useState(readToday);

  useFocusEffect(
    useCallback(() => {
      setToday(readToday());
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setToday(readToday());
      }
    });
    return () => subscription.remove();
  }, []);

  return today;
}
