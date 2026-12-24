import { useSyncExternalStore } from 'react';

import { type PlayerRewards } from '@/player/rewards';
import { getIsPlayerReady, getPlayerSnapshot, subscribePlayer } from '@/player/store';
import { type PlayerData, type PlayerSettings, type StarRating } from '@/player/types';

/**
 * Reads one slice of the player document and re-renders only when that slice changes. The selector
 * must return a stored value (a primitive or an object already in the document), never a new
 * object or array, or the component would re-render on every store change.
 */
export function usePlayer<T>(selector: (data: PlayerData) => T): T {
  const getSnapshot = () => selector(getPlayerSnapshot());
  return useSyncExternalStore(subscribePlayer, getSnapshot, getSnapshot);
}

function selectCoins(data: PlayerData): number {
  return data.coins;
}

function selectCurrentLevel(data: PlayerData): number {
  return data.currentLevel;
}

function selectSettings(data: PlayerData): Readonly<PlayerSettings> {
  return data.settings;
}

function selectDisplayName(data: PlayerData): string {
  return data.displayName;
}

function selectNoAds(data: PlayerData): boolean {
  return data.noAds;
}

function selectBestStars(data: PlayerData): Readonly<Record<string, StarRating>> {
  return data.bestStars;
}

function selectRewards(data: PlayerData): Readonly<PlayerRewards> {
  return data.rewards;
}

function selectWinStreak(data: PlayerData): number {
  return data.rewards.winStreak;
}

function selectFreeUndosUsed(data: PlayerData): number {
  return data.freeUndosUsed;
}

export function useCoins(): number {
  return usePlayer(selectCoins);
}

/** The highest unlocked level. */
export function useCurrentLevel(): number {
  return usePlayer(selectCurrentLevel);
}

/** The stored display name, already cleaned. */
export function useDisplayName(): string {
  return usePlayer(selectDisplayName);
}

/** The stored best-stars record; it is replaced only when a level's best improves. */
export function useBestStars(): Readonly<Record<string, StarRating>> {
  return usePlayer(selectBestStars);
}

/** True once the player has No Ads: no banner and no interstitials (rewarded offers stay). */
export function useNoAds(): boolean {
  return usePlayer(selectNoAds);
}

/** The stored reward progress; it is replaced only when a reward action commits a change. */
export function useRewards(): Readonly<PlayerRewards> {
  return usePlayer(selectRewards);
}

/** The current win streak: first-time level wins in a row, 0 when there is none. */
export function useWinStreak(): number {
  return usePlayer(selectWinStreak);
}

/** Free undos this player has used, across every level; see `@/player/free-undos`. */
export function useFreeUndosUsed(): number {
  return usePlayer(selectFreeUndosUsed);
}

/** The stored settings object; it is replaced only when a setting changes. */
export function usePlayerSettings(): Readonly<PlayerSettings> {
  return usePlayer(selectSettings);
}

/** True once the stored player document has loaded (or failed to and fallen back to defaults). */
export function useIsPlayerReady(): boolean {
  return useSyncExternalStore(subscribePlayer, getIsPlayerReady, getIsPlayerReady);
}
