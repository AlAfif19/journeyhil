import { describe, expect, it } from "vitest";
import { BIRTHDAY_UNLOCK_AT, isBirthdayUnlocked, msUntilUnlock, opensOnItsOwn } from "./birthdayGate";

describe("birthday gate", () => {
  it("opens at midnight on 6 December in Bandung", () => {
    expect(new Date(BIRTHDAY_UNLOCK_AT).toISOString()).toBe("2026-12-05T17:00:00.000Z");
    expect(isBirthdayUnlocked(Date.parse("2026-12-05T23:59:59+07:00"))).toBe(false);
    expect(isBirthdayUnlocked(Date.parse("2026-12-06T00:00:00+07:00"))).toBe(true);
    expect(isBirthdayUnlocked(Date.parse("2027-01-01T10:00:00+07:00"))).toBe(true);
  });

  it("does not depend on the visitor's time zone", () => {
    // Still 5 December in London, already 6 December in Bandung.
    expect(isBirthdayUnlocked(Date.parse("2026-12-05T18:30:00Z"))).toBe(true);
    // Already 6 December in Tokyo, still 5 December in Bandung.
    expect(isBirthdayUnlocked(Date.parse("2026-12-06T01:00:00+09:00"))).toBe(false);
  });

  it("can be previewed early with the secret link only", () => {
    const early = Date.parse("2026-12-02T12:00:00+07:00");
    expect(isBirthdayUnlocked(early, "?kado=intip")).toBe(true);
    expect(isBirthdayUnlocked(early, "?kado=lain")).toBe(false);
    expect(isBirthdayUnlocked(early, "?gameStats=abc")).toBe(false);
  });

  it("opens by itself only on the birthday itself, every year", () => {
    expect(opensOnItsOwn(Date.parse("2026-12-06T00:00:00+07:00"))).toBe(true);
    expect(opensOnItsOwn(Date.parse("2026-12-06T23:59:00+07:00"))).toBe(true);
    expect(opensOnItsOwn(Date.parse("2026-12-07T00:00:00+07:00"))).toBe(false);
    expect(opensOnItsOwn(Date.parse("2026-12-21T12:00:00+07:00"))).toBe(false);
    expect(opensOnItsOwn(Date.parse("2027-12-06T09:00:00+07:00"))).toBe(true);
    expect(opensOnItsOwn(Date.parse("2026-12-21T12:00:00+07:00"), "?kado=intip")).toBe(true);
  });

  it("waits exactly until the unlock time", () => {
    expect(msUntilUnlock(BIRTHDAY_UNLOCK_AT - 5_000)).toBe(5_000);
    expect(msUntilUnlock(BIRTHDAY_UNLOCK_AT + 5_000)).toBe(0);
    expect(msUntilUnlock(0)).toBe(2_000_000_000);
  });
});
