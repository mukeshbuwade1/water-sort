import { type MergeMode, mergePlayerData, playerContentJson } from '@/cloud-save/merge';
import { readCloudPlayerData, type CloudReadResult } from '@/cloud-save/validate';
import { type PlayerData } from '@/player/types';

type UpdateLocal = (recipe: (current: PlayerData, now: number) => PlayerData) => boolean;

/**
 * Applies the raw cloud copy in one `updateLocal` commit: validated and merged (by `mode`) against
 * the local document as it is when the commit runs, and committed only when the content changes.
 * Returns what the validation found, or null when the store did not run the recipe. Pure apart
 * from the injected `updateLocal`.
 */
export function applyCloudCopy(
  updateLocal: UpdateLocal,
  raw: unknown,
  mode: MergeMode = 'sync',
): CloudReadResult | null {
  let result: CloudReadResult | null = null;
  updateLocal((current, now) => {
    const read = readCloudPlayerData(raw, current, now);
    result = read;
    if (read.status === 'newer') {
      return current;
    }
    const merged = mergePlayerData(current, read.data, mode);
    return playerContentJson(merged) === playerContentJson(current) ? current : merged;
  });
  return result;
}
