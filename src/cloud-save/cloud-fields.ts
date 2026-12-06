import { isFiniteNumber } from '@/player/migrate';

/**
 * Small readers shared by the cloud copy's validators (`validate.ts` and `validate-rewards.ts`).
 * Pure, and a leaf module, so the validators never import each other in a cycle. Unlike the local
 * loader, a value out of range gives null rather than being clamped, so a bad cloud value never
 * replaces a good local one.
 */

/** The raw cloud document (`snapshot.data()`), or an object inside it. Untrusted. */
export type CloudFields = Readonly<Record<string, unknown>>;

/** A finite number whose floor is `min` to `max`, floored; null otherwise. */
export function readCount(value: unknown, min: number, max: number): number | null {
  if (!isFiniteNumber(value)) {
    return null;
  }
  const count = Math.floor(value);
  return count >= min && count <= max ? count : null;
}

/** A finite epoch time of at least 0, floored; null otherwise. */
export function readTime(value: unknown): number | null {
  return isFiniteNumber(value) && value >= 0 ? Math.floor(value) : null;
}

/**
 * False when a copy written by an older build (`schemaVersion` below `firstSchemaVersion`) has no
 * `field`: that is expected, not invalid, so the field takes local's value without being listed.
 */
export function isFieldExpected(
  raw: CloudFields,
  field: string,
  firstSchemaVersion: number,
): boolean {
  return !(
    isFiniteNumber(raw.schemaVersion) &&
    raw.schemaVersion < firstSchemaVersion &&
    !Object.hasOwn(raw, field)
  );
}
