import { useEffect, useSyncExternalStore } from 'react';

import { useIsFullScreenAdShowing } from '@/ads';
import { configureAudioMode, getIsAudioReady, subscribeAudioReady } from '@/audio/audio-mode';
import { loadSoundEffects } from '@/audio/effects';
import { shouldPlayMusic } from '@/audio/gate';
import { setMusicPlaying } from '@/audio/music';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import { useIsPlayerReady, usePlayerSettings } from '@/hooks/use-player';

/**
 * The game's audio, mounted once in the root layout. On first mount it sets the audio mode, then
 * loads the effects. It plays the background music while settings have loaded, Music is on, the
 * app is in the foreground, the audio mode is set and no full-screen ad is on screen, and pauses it
 * the moment any of those stops being true (or the hook unmounts). The player is a module singleton, so moving between screens
 * never restarts the music.
 */
export function useGameAudio(): void {
  const isPlayerReady = useIsPlayerReady();
  const { music } = usePlayerSettings();
  const isAppActive = useIsAppActive();
  const isAudioReady = useSyncExternalStore(subscribeAudioReady, getIsAudioReady, getIsAudioReady);
  const isFullScreenAdShowing = useIsFullScreenAdShowing();
  const isMusicWanted = shouldPlayMusic({
    isPlayerReady,
    music,
    isAppActive,
    isAudioReady,
    isFullScreenAdShowing,
  });

  useEffect(() => {
    // Neither step rejects; the catch only satisfies the promise rules.
    configureAudioMode()
      .then(loadSoundEffects)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isMusicWanted) {
      return undefined;
    }
    setMusicPlaying(true);
    return () => setMusicPlaying(false);
  }, [isMusicWanted]);
}
