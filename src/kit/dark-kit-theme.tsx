import { accents, ThemeProvider } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';

/**
 * The kit's theme in its dark scheme whatever the phone's setting, for moments drawn dark in every
 * game, such as the level complete popup.
 */
export function DarkKitTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider accent={accents.waterSort} scheme="dark">
      {children}
    </ThemeProvider>
  );
}
