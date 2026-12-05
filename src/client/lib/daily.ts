export const DAY_MS = 86_400_000;

/** Day the first Wander puzzle went live (UTC). */
const EPOCH_DAY = Math.floor(Date.UTC(2026, 11, 1) / DAY_MS);

export function currentDay(now: number = Date.now()): number {
  return Math.floor(now / DAY_MS);
}

export function puzzleNumber(day: number): number {
  return Math.max(1, day - EPOCH_DAY + 1);
}

/** Stable per-day seed, independent of local timezone. */
export function daySeed(day: number): number {
  return Math.imul(day, 2654435761) >>> 0;
}

export function formatDay(day: number): string {
  return new Date(day * DAY_MS).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
