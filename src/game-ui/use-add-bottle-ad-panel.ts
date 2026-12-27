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

/** The ad network had no ad: free if the phone is online, else "You're offline". */
async function addFreeIfOnline(context: PanelContext, attempt: number): Promise<void> {
  const isOnline = await isInternetReachable();
  if (context.attemptRef.current !== attempt) {
    return;
  }
  if (isOnline) {
    addFree(context);
  } else {
    stopWaiting(context, 'offline');
  }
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
      addFreeIfOnline(context, context.attemptRef.current).catch(() => undefined);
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
 * no ad and the phone is online, the bottle is added free and the panel closes. If ads can't be
 * reached, or the phone is offline, it says so, with Try again.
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
    mode: addBottleAdPanelMode(note, availability),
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
