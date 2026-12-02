/** Midnight on 6 December in Bandung (WIB, UTC+7), whatever time zone the visitor's device uses. */
export const BIRTHDAY_UNLOCK_AT = Date.parse("2026-12-06T00:00:00+07:00");

/** `?kado=intip` shows the gift before the date, for checking it ahead of time. */
export const PREVIEW_PARAM = "kado";
const PREVIEW_VALUE = "intip";

export function isBirthdayUnlocked(now: number, search = "") {
  return now >= BIRTHDAY_UNLOCK_AT || new URLSearchParams(search).get(PREVIEW_PARAM) === PREVIEW_VALUE;
}

/** Browsers cap timers at about 24.8 days, so long waits are taken in steps. */
export function msUntilUnlock(now: number) {
  return Math.min(Math.max(0, BIRTHDAY_UNLOCK_AT - now), 2_000_000_000);
}
