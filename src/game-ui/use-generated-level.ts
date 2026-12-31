import { useEffect, useState } from 'react';

import { generateLevel, type Level } from '@/game';
import { reportWarning } from '@/monitoring';

export type GeneratedLevel =
  { status: 'loading' } | { status: 'ready'; level: Level } | { status: 'error' };

const LOADING: GeneratedLevel = { status: 'loading' };

/**
 * Generates a level after the first paint. Generation can take tens of milliseconds under Hermes,
 * so it runs in a timeout scheduled from an effect, never during render. The cleanup clears the
 * timeout, so a result never lands after unmount. A result is tagged with its level number, so a
 * changed `levelNumber` reads as loading until its own result arrives.
 */
export function useGeneratedLevel(levelNumber: number): GeneratedLevel {
  const [result, setResult] = useState<{ levelNumber: number; value: GeneratedLevel } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      let value: GeneratedLevel;
      try {
        value = { status: 'ready', level: generateLevel(levelNumber) };
      } catch (error) {
        reportWarning('Could not generate level', levelNumber, error);
        value = { status: 'error' };
      }
      setResult({ levelNumber, value });
    }, 0);
    return () => clearTimeout(timer);
  }, [levelNumber]);

  return result !== null && result.levelNumber === levelNumber ? result.value : LOADING;
}
