/**
 * The device-local date on which the DAILY REWARD panel last opened, kept in memory for this app
 * session only (nothing is stored or sent), so the panel opens by itself at most once per date.
 */
let shownOn: string | null = null;

/** The date the panel last opened in this session, or null when it has not opened yet. */
export function getDailyRewardShownOn(): string | null {
  return shownOn;
}

/** Records that the panel opened on `date`. */
export function markDailyRewardShownOn(date: string): void {
  shownOn = date;
}
