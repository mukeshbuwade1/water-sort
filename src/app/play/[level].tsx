import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { continueWithInterstitial, ensureFullScreenAdsLoaded } from '@/ads';
import { useScreenView } from '@/analytics';
import { LevelBoard } from '@/components/game/level-board';
import { LevelFadeContext } from '@/components/game/level-fade';
import { RatePromptPanel } from '@/components/prompts/rate-prompt-panel';
import { ReminderPromptPanel } from '@/components/prompts/reminder-prompt-panel';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Motion, Spacing } from '@/constants/theme';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { requestOutOfHeartsPanel } from '@/game-ui/out-of-hearts-request';
import { continueAfter, goHome, openCoinShop } from '@/game-ui/play-navigation';
import { useMountValue } from '@/hooks/use-mount-value';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { isLevelUnlocked } from '@/player/progress';
import { getPlayerSnapshot } from '@/player/store';
import {
  answerRatePrompt,
  type BetweenLevelPrompt,
  openPlayStoreListing,
  type RatePromptAnswer,
  takeBetweenLevelPrompt,
} from '@/prompts';
import { answerReminderPrompt, type ReminderPromptAnswer } from '@/reminders';
import { parseLevelParam } from '@/utils/level';

export default function PlayScreen() {
  const params = useLocalSearchParams<'/play/[level]'>();
  const currentLevel = useCurrentLevel();
  const level = parseLevelParam(params.level);
  // Decided once, when the screen mounts: losing a heart on this screen never sends the player away.
  const hasLifeOnEntry = useMountValue(() => hasLifeToPlay(getPlayerSnapshot(), Date.now()));
  // Next level changes this screen's level rather than opening a new screen, so any level other
  // than the one the screen opened with arrived that way, and fades in. It is always playable: a
  // level is won only with a heart left, and winning never spends one.
  const entryLevel = useMountValue(() => level);

  if (level === null || !isLevelUnlocked(level, currentLevel)) {
    return <RedirectHome outOfHearts={false} />;
  }
  if (!hasLifeOnEntry) {
    return <RedirectHome outOfHearts />;
  }
  return <LevelScreen key={level} level={level} fadesIn={level !== entryLevel} />;
}

/**
 * A level the player may not enter paints only the background, then returns Home. A malformed,
 * out-of-range or locked level does so silently; a valid one with no hearts left first asks Home
 * to open its OUT OF HEARTS panel. The Stack mounts only after the player document has loaded, so
 * a cold deep link is checked against the stored progress and hearts too.
 */
function RedirectHome({ outOfHearts }: { outOfHearts: boolean }) {
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      if (outOfHearts) {
        requestOutOfHeartsPanel();
      }
      goHome(router);
    }, [outOfHearts, router]),
  );

  return <ScreenBackground />;
}

/**
 * The level. It is mounted afresh for each level. Next level
 * fades the level and its popup out over the violet background, then changes the level, which fades
 * in; under Reduce Motion the change is instant. COMPLETED!'s CONTINUE may show an interstitial
 * first; once the screen has unmounted (the player left during the ad's wait), the continuation
 * does nothing, so it never navigates from a screen that is gone. Without an interstitial, the
 * break may open the SAVE YOUR PROGRESS or RATE WATER SORT pop-up over COMPLETED!, and the next
 * level opens once it is finished.
 */
function LevelScreen({ level, fadesIn }: { level: number; fadesIn: boolean }) {
  const router = useRouter();
  const padding = useScreenPadding({ bottomInset: true, bottomGap: Layout.gameBottomGap });
  const isMountedRef = useRef(true);
  const hasContinuedRef = useRef(false);
  /** The wait for the fade out before the next level opens; cleared if the player leaves first. */
  const fadeOutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [prompt, setPrompt] = useState<BetweenLevelPrompt | null>(null);
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(fadesIn && !reduceMotion ? 0 : 1);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.get() }));
  useScreenView('game');

  useEffect(() => {
    if (fadesIn && !reduceMotion) {
      fade.set(withTiming(1, { duration: Motion.levelFadeInMs }));
    }
  }, [fade, fadesIn, reduceMotion]);

  useEffect(() => {
    isMountedRef.current = true;
    ensureFullScreenAdsLoaded();
    return () => {
      isMountedRef.current = false;
      if (fadeOutRef.current !== null) {
        clearTimeout(fadeOutRef.current);
      }
    };
  }, []);

  /** Opens the next level at most once per level, once the level has faded out. */
  function moveOn() {
    if (hasContinuedRef.current) {
      return;
    }
    hasContinuedRef.current = true;
    if (reduceMotion) {
      continueAfter(router, level);
      return;
    }
    fade.set(withTiming(0, { duration: Motion.levelFadeOutMs }));
    fadeOutRef.current = setTimeout(() => {
      fadeOutRef.current = null;
      continueAfter(router, level);
    }, Motion.levelFadeOutMs);
  }

  function onContinue() {
    continueWithInterstitial((interstitialShown) => {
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

  /** Home on a result is a break too, so an earned interstitial is not skipped by it. */
  function onResultHome() {
    continueWithInterstitial(() => {
      if (isMountedRef.current) {
        goHome(router);
      }
    });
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

  /** Android's permission prompt opens over the game, so the next level waits until it closes. */
  async function finishReminders(answer: ReminderPromptAnswer) {
    setPrompt(null);
    await answerReminderPrompt(answer);
    if (isMountedRef.current) {
      moveOn();
    }
  }

  return (
    <ScreenBackground>
      <LevelFadeContext value={fade}>
        <Animated.View style={[styles.column, padding, fadeStyle]}>
          <LevelBoard
            level={level}
            onHome={() => goHome(router)}
            onResultHome={onResultHome}
            onContinue={onContinue}
            onGetCoins={() => openCoinShop(router)}
          />
        </Animated.View>
      </LevelFadeContext>
      <RatePromptPanel visible={prompt === 'rate'} onDone={finishRate} />
      <ReminderPromptPanel
        visible={prompt === 'reminders'}
        onDone={(answer) => void finishReminders(answer)}
      />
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
