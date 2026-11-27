import { addToBalance, spendFromBalance, transferPiggy } from '@/player/coins';
import { normalizeDisplayName } from '@/player/display-name';
import { getLivesStatus, giveLife, MAX_LIVES, takeLife } from '@/player/lives';
import { applyLevelCompletion } from '@/player/progress';
import { getPlayerSnapshot, updatePlayer } from '@/player/store';
import { type PlayerData, type SettingKey } from '@/player/types';
import { getRemoteSettings } from '@/remote-settings';

/**
 * Everything that changes the player document. Each action applies a pure rule through
 * `updatePlayer`, so before hydration every action changes nothing.
 */

/**
 * Like `updatePlayer`, but reports whether `decide` accepted the change (did not return null), even
 * when the accepted change leaves the document as it was.
 */
function updateIfAccepted(
  decide: (current: PlayerData, now: number) => PlayerData | null,
): boolean {
  let accepted = false;
  updatePlayer((current, now) => {
    const next = decide(current, now);
    if (next === null) {
      return current;
    }
    accepted = true;
    return next;
  });
  return accepted;
}

/** Adds coins (a positive safe integer), capped at the coin limit. True when the balance changed. */
export function addCoins(amount: number): boolean {
  return updatePlayer((current) => {
    const coins = addToBalance(current.coins, amount);
    return coins === current.coins ? current : { ...current, coins };
  });
}

/** Spends coins when affordable. False, with the balance unchanged, otherwise. */
export function spendCoins(amount: number): boolean {
  return updatePlayer((current) => {
    const coins = spendFromBalance(current.coins, amount);
    return coins === null ? current : { ...current, coins };
  });
}

/** Records an unlocked level's completion with 1 to 3 stars. False for a locked or invalid one. */
export function completeLevel(level: number, stars: number): boolean {
  return updateIfAccepted((current) => {
    const progress = applyLevelCompletion(current, level, stars);
    if (progress === null) {
      return null;
    }
    const isUnchanged =
      progress.currentLevel === current.currentLevel && progress.bestStars === current.bestStars;
    return isUnchanged
      ? current
      : { ...current, currentLevel: progress.currentLevel, bestStars: progress.bestStars };
  });
}

/** Spends one life. False when none are left. */
export function loseLife(): boolean {
  return updatePlayer((current, now) => {
    const lives = takeLife(current, now);
    return lives === null
      ? current
      : { ...current, lives: lives.lives, livesUpdatedAt: lives.livesUpdatedAt };
  });
}

/** Adds one life. False when lives are already full. */
export function addLife(): boolean {
  return updatePlayer((current, now) => {
    const lives = giveLife(current, now);
    return lives === null
      ? current
      : { ...current, lives: lives.lives, livesUpdatedAt: lives.livesUpdatedAt };
  });
}

/** Fills lives to the cap. False when they are already full. */
export function refillLives(): boolean {
  return updatePlayer((current, now) =>
    getLivesStatus(current, now).nextLifeInMs === null
      ? current
      : { ...current, lives: MAX_LIVES, livesUpdatedAt: now },
  );
}

/**
 * Buys a full set of hearts for the session's refill price (remote settings). False, spending
 * nothing, when hearts are already full or the player cannot afford it. The only code that spends
 * coins on hearts.
 */
export function buyLivesRefill(): boolean {
  if (getLivesStatus(getPlayerSnapshot(), Date.now()).nextLifeInMs === null) {
    return false;
  }
  if (!spendCoins(getRemoteSettings().refillLivesCostCoins)) {
    return false;
  }
  return refillLives();
}

/** Flips one setting and returns its new value (the current value before hydration). */
export function toggleSetting(key: SettingKey): boolean {
  updatePlayer((current) => ({
    ...current,
    settings: { ...current.settings, [key]: !current.settings[key] },
  }));
  return getPlayerSnapshot().settings[key];
}

/** True when the flag changed. */
export function setNoAds(value: boolean): boolean {
  return updatePlayer((current) =>
    current.noAds === value ? current : { ...current, noAds: value },
  );
}

/** Adds coins (a positive safe integer) to the piggy bank, capped. True when it changed. */
export function addToPiggy(amount: number): boolean {
  return updatePlayer((current) => {
    const piggyCoins = addToBalance(current.piggyCoins, amount);
    return piggyCoins === current.piggyCoins ? current : { ...current, piggyCoins };
  });
}

/** Moves the piggy bank into the balance and returns how many coins moved (0 means no change). */
export function collectPiggy(): number {
  let moved = 0;
  updatePlayer((current) => {
    const balances = transferPiggy(current.coins, current.piggyCoins);
    moved = balances.coins - current.coins;
    return moved === 0
      ? current
      : { ...current, coins: balances.coins, piggyCoins: balances.piggyCoins };
  });
  return moved;
}

/** Stores the cleaned-up name. False when the name is invalid after cleaning. */
export function setDisplayName(name: string): boolean {
  return updateIfAccepted((current) => {
    const displayName = normalizeDisplayName(name);
    if (displayName === null) {
      return null;
    }
    return displayName === current.displayName ? current : { ...current, displayName };
  });
}
