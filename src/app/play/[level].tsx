import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { continueWithInterstitial, ensureFullScreenAdsLoaded, useGameBanner } from '@/ads';
import { useScreenView } from '@/analytics';
import { GameBanner } from '@/components/ads/game-banner';
import { LevelBoard } from '@/components/game/level-board';
import { RatePromptPanel } from '@/components/prompts/rate-prompt-panel';
import { SignInPromptPanel } from '@/components/prompts/sign-in-prompt-panel';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { requestOutOfHeartsPanel } from '@/game-ui/out-of-hearts-request';
import { useMountValue } from '@/hooks/use-mount-value';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { isLevelUnlocked } from '@/player/progress';
import { getPlayerSnapshot } from '@/player/store';
import {
  answerRatePrompt,
  answerSignInPrompt,
  type BetweenLevelPrompt,
  openPlayStoreListing,
  type RatePromptAnswer,
  type SignInPromptAnswer,
  takeBetweenLevelPrompt,
} from '@/prompts';
import { MAX_LEVEL, parseLevelParam } from '@/utils/level';

/** Goes back to the Home tab, removing this screen from history instead of stacking a new Home. */
function goHome() {
  router.dismissTo('/');
}

/** Opens the Shop over the level, which stays mounted underneath; Back returns to it. */
function openCoinShop() {
  router.push('/coin-shop');
}

/**
 * Opens the next level in place of this one, so history stays `[(tabs), play]` and back goes Home.
 * The last level goes Home instead.
 */
function continueAfter(level: number) {
  if (level >= MAX_LEVEL) {
    goHome();
    return;
  }
  router.replace({ pathname: '/play/[level]', params: { level: String(level + 1) } });
}

export default function PlayScreen() {
  const params = useLocalSearchParams<'/play/[level]'>();
  const currentLevel = useCurrentLevel();
  const level = parseLevelParam(params.level);
  // Decided once, when the screen mounts: losing a heart on this screen never sends the player away.
  const hasLifeOnEntry = useMountValue(() => hasLifeToPlay(getPlayerSnapshot(), Date.now()));

  if (level === null || !isLevelUnlocked(level, currentLevel)) {
    return <RedirectHome outOfHearts={false} />;
  }
  if (!hasLifeOnEntry) {
    return <RedirectHome outOfHearts />;
  }
  return <LevelScreen level={level} />;
}

/**
 * A level the player may not enter paints only the background, then returns Home. A malformed,
 * out-of-range or locked level does so silently; a valid one with no hearts left first asks Home
 * to open its OUT OF HEARTS panel. The Stack mounts only after the player document has loaded, so
 * a cold deep link is checked against the stored progress and hearts too.
 */
function RedirectHome({ outOfHearts }: { outOfHearts: boolean }) {
  useFocusEffect(
    useCallback(() => {
      if (outOfHearts) {
        requestOutOfHeartsPanel();
      }
      goHome();
    }, [outOfHearts]),
  );

  return <ScreenBackground />;
}

/**
 * The level, with the banner slot under the content column while a banner can show (the column
 * then leaves the bottom safe area to the slot). COMPLETED!'s CONTINUE may show an interstitial
 * first; once the screen has unmounted (the player left during the ad's wait), the continuation
 * does nothing, so it never navigates from a screen that is gone. Without an interstitial, the
 * break may open the SAVE YOUR PROGRESS or RATE WATER SORT pop-up over COMPLETED!, and the next
 * level opens once it is finished.
 */
function LevelScreen({ level }: { level: number }) {
  const banner = useGameBanner();
  const padding = useScreenPadding({ bottomInset: banner === null });
  const isMountedRef = useRef(true);
  const hasContinuedRef = useRef(false);
  const [prompt, setPrompt] = useState<BetweenLevelPrompt | null>(null);
  useScreenView('game');

  useEffect(() => {
    isMountedRef.current = true;
    ensureFullScreenAdsLoaded();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  /** Opens the next level at most once per screen. */
  function moveOn() {
    if (hasContinuedRef.current) {
      return;
    }
    hasContinuedRef.current = true;
    continueAfter(level);
  }

  function onContinue() {
    continueWithInterstitial(level, (interstitialShown) => {
      if (!isMountedRef.current) {
        return;
      }
      const next = takeBetweenLevelPrompt({ completedLevel: level, interstitialShown });
      if (next === null) {
        moveOn();
      } else {
        setPrompt(next);
      }
    });
  }

  function finishSignIn(answer: SignInPromptAnswer) {
    setPrompt(null);
    answerSignInPrompt(answer);
    moveOn();
  }

  function finishRate(answer: RatePromptAnswer) {
    setPrompt(null);
    answerRatePrompt(answer);
    if (answer === 'rate') {
      // Opens over the game; the next level does not wait for it, and it never rejects.
      void openPlayStoreListing('prompt');
    }
    moveOn();
  }

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <LevelBoard
          key={level}
          level={level}
          onHome={goHome}
          onContinue={onContinue}
          onGetCoins={openCoinShop}
        />
      </View>
      {banner === null ? null : <GameBanner banner={banner} />}
      <SignInPromptPanel visible={prompt === 'signIn'} level={level} onDone={finishSignIn} />
      <RatePromptPanel visible={prompt === 'rate'} onDone={finishRate} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
});
