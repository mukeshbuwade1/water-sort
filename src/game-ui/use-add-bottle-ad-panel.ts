import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  getRewardedAvailability,
  isAdServerReachable,
  isInternetReachable,
  retryRewardedAd,
  type RewardedAvailability,
  subscribeRewardedAvailability,
  useRewardedAvailability,
} from '@/ads';
import {
  type AddBottleAdNote,
  type AddBottleAdPanelMode,
  addBottleAdPanelMode,
  addBottlePanelStep,
} from '@/game-ui/add-bottle-ad';

/** How long the panel waits for the ad network before it says why no ad came. */
export const AD_WAIT_TIMEOUT_MS = 10_000;

type AddBottleAdPanelInput = {
  /** Adds the bottle without an ad: the ad network had none, or this build has no rewarded ads. */
  onFree: () => void;
  /** Shows the loaded ad; the bottle comes with its reward. */
  onWatch: () => void;
};

export type AddBottleAdPanel = {
  /** The rewarded ad's availability now, for the press itself (`addBottlePress`). */
  availability: RewardedAvailability;
  visible: boolean;
  mode: AddBottleAdPanelMode;
  /** Asks the ad network for an ad and opens the panel while it answers. */
  open: () => void;
  /** Watch ad: closes the panel and shows the loaded ad. */
  watch: () => void;
  /** Try again, after ads couldn't load or the phone was offline. */
  retry: () => void;
  close: () => void;
};

/** What a panel step changes: its state setters, the callbacks, and the attempt counter. */
export type PanelContext = {
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  setNote: Dispatch<SetStateAction<AddBottleAdNote | null>>;
  callbacksRef: RefObject<AddBottleAdPanelInput>;
  /** Bumped by every step, open, retry and close, so an earlier internet check is dropped. */
  attemptRef: RefObject<number>;
  /** True while the panel is open and waiting for the ad network: only then is a change a step. */
  waitingRef: RefObject<boolean>;
};

/** The panel stops waiting: closed, or showing a note. */
function stopWaiting(context: PanelContext, note: AddBottleAdNote | null): void {
  context.waitingRef.current = false;
  if (note === null) {
    context.setIsOpen(false);
  } else {
    context.setNote(note);
  }
}

function addFree(context: PanelContext): void {
  stopWaiting(context, null);
  context.callbacksRef.current.onFree();
}

/**
 * The ad network had no ad: free if the phone is online and can reach ad servers. An offline phone
 * gets "You're offline", and one that blocks ads gets "Can't load an ad".
 */
async function addFreeIfNotBlocked(context: PanelContext, attempt: number): Promise<void> {
  const isOnline = await isInternetReachable();
  const isReachable = isOnline && (await isAdServerReachable());
  if (context.attemptRef.current !== attempt) {
    return;
  }
  if (isReachable) {
    addFree(context);
  } else {
    stopWaiting(context, isOnline ? 'blocked' : 'offline');
  }
}

/** Ends the wait with a note, dropping any check still running. */
function giveUp(context: PanelContext, note: AddBottleAdNote): void {
  context.attemptRef.current += 1;
  stopWaiting(context, note);
}

/**
 * Limits the wait for an ad, since LevelPlay may never answer: an offline phone is told at once,
 * and after `AD_WAIT_TIMEOUT_MS` the panel stops loading. Returns the cancel.
 */
export function limitAdWait(context: PanelContext): () => void {
  let isCancelled = false;
  async function giveUpIf(isDue: (isOnline: boolean) => boolean): Promise<void> {
    const isOnline = await isInternetReachable();
    if (!isCancelled && context.waitingRef.current && isDue(isOnline)) {
      giveUp(context, isOnline ? 'blocked' : 'offline');
    }
  }
  giveUpIf((isOnline) => !isOnline).catch(() => undefined);
  const timer = setTimeout(() => {
    giveUpIf(() => true).catch(() => undefined);
  }, AD_WAIT_TIMEOUT_MS);
  return () => {
    isCancelled = true;
    clearTimeout(timer);
  };
}

/** Acts on the rewarded ad's availability while the panel waits for an ad (`addBottlePanelStep`). */
export function runPanelStep(availability: RewardedAvailability, context: PanelContext): void {
  context.attemptRef.current += 1;
  switch (addBottlePanelStep(availability)) {
    case 'free':
      addFree(context);
      return;
    case 'blocked':
      stopWaiting(context, 'blocked');
      return;
    case 'close':
      stopWaiting(context, null);
      return;
    case 'checkInternet':
      addFreeIfNotBlocked(context, context.attemptRef.current).catch(() => undefined);
      break;
    case 'wait':
    case 'offer':
      // The panel shows loading, or Watch ad, from the availability itself.
      break;
  }
}

/**
 * The Add Bottle ad panel: opened when a press finds no loaded ad. It asks the ad network again,
 * shows that an ad is loading, and offers it once loaded, without closing. If the ad network has
 * no ad, the phone is online and ad servers answer, the bottle is added free and the panel closes.
 * If ads can't be reached, the phone is offline or no answer comes in time, it says so, with Try
 * again.
 */
export function useAddBottleAdPanel({ onFree, onWatch }: AddBottleAdPanelInput): AddBottleAdPanel {
  const availability = useRewardedAvailability();
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState<AddBottleAdNote | null>(null);
  const callbacksRef = useRef<AddBottleAdPanelInput>({ onFree, onWatch });
  const attemptRef = useRef(0);
  const waitingRef = useRef(false);

  useEffect(() => {
    callbacksRef.current = { onFree, onWatch };
  });

  // While the panel waits, each change in the ad's availability is a step.
  useEffect(
    () =>
      subscribeRewardedAvailability((next) => {
        if (waitingRef.current) {
          runPanelStep(next, { setIsOpen, setNote, callbacksRef, attemptRef, waitingRef });
        }
      }),
    [],
  );

  const mode = addBottleAdPanelMode(note, availability);
  const isLoadingAd = isOpen && mode === 'loading';

  useEffect(
    () =>
      isLoadingAd
        ? limitAdWait({ setIsOpen, setNote, callbacksRef, attemptRef, waitingRef })
        : undefined,
    [isLoadingAd],
  );

  /** Asks the ad network again, then acts on its availability right away. */
  function askAgain() {
    waitingRef.current = true;
    setNote(null);
    retryRewardedAd();
    runPanelStep(getRewardedAvailability(), {
      setIsOpen,
      setNote,
      callbacksRef,
      attemptRef,
      waitingRef,
    });
  }

  /** Stops waiting without a step: Watch ad or Close. */
  function leave() {
    attemptRef.current += 1;
    waitingRef.current = false;
    setIsOpen(false);
  }

  return {
    availability,
    visible: isOpen,
    mode,
    open() {
      setIsOpen(true);
      askAgain();
    },
    watch() {
      leave();
      callbacksRef.current.onWatch();
    },
    retry: askAgain,
    close: leave,
  };
}
