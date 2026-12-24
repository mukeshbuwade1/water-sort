import { createContext, useContext } from 'react';
import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

/**
 * The game screen's fade between levels: 1 while a level shows, falling to 0 as Next level leaves
 * it and rising from 0 as the next level arrives. The level and its outcome popup, a Modal drawn in
 * a window of its own, both follow it, so they fade out together over the violet background, which
 * never moves. Null outside the game screen.
 */
export const LevelFadeContext = createContext<SharedValue<number> | null>(null);

/** An animated style that follows the level fade; fully opaque without one. */
export function useLevelFadeStyle() {
  const fade = useContext(LevelFadeContext);
  return useAnimatedStyle(() => ({ opacity: fade === null ? 1 : fade.get() }));
}
