import { accents, FeedbackProvider, ThemeProvider } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';

import { usePlayerSettings } from '@/hooks/use-player';

/**
 * The shared kit's theme in Water Sort's colour, always in its dark scheme, whose cards and text suit
 * the violet behind every screen, whatever the phone's light or dark mode. Also the kit's button
 * sounds and haptics, which follow the player's Sound and Vibration settings. Water
 * Sort keeps its own music, which pauses for ads, and its own board sounds and haptics, so the kit
 * plays no music.
 */
export function KitProviders({ children }: { children: ReactNode }) {
  const { sound, vibration } = usePlayerSettings();
  return (
    <ThemeProvider accent={accents.waterSort} scheme="dark">
      <FeedbackProvider sound={sound} music={false} haptics={vibration} musicSource={null}>
        {children}
      </FeedbackProvider>
    </ThemeProvider>
  );
}
