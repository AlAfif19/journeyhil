import { describe, expect, it } from "vitest";
import { bestPrice, emptyWish, formatRupiah, parseRupiah, reevaluateOn, savedBy, wishStatus } from "./wishLogic";

describe("wishlist", () => {
  it("reads prices the way they are typed", () => {
    expect(parseRupiah("150.000")).toBe(150000);
    expect(parseRupiah("Rp 75000")).toBe(75000);
    expect(parseRupiah("")).toBe(0);
    expect(formatRupiah(150000).replace(/\s/g, " ")).toBe("Rp 150.000");
  });

  it("finds the cheapest offer including shipping", () => {
    expect(
      bestPrice([
        { store: "Shopee", price: "120.000", shipping: "20.000" },
        { store: "Tokopedia", price: "130.000", shipping: "0" },
        { store: "", price: "", shipping: "" },
      ]),
    ).toEqual({ store: "Tokopedia", total: 130000 });
    expect(bestPrice(emptyWish("2026-12-21").prices)).toBeNull();
  });

  it("counts down the waiting period, then asks for a decision", () => {
    const wish = { ...emptyWish("2026-12-21"), waitDays: 7 };
    expect(reevaluateOn(wish)).toBe("2026-12-28");
    expect(wishStatus(wish, "2026-12-21")).toEqual({ kind: "menunggu", daysLeft: 7 });
    expect(wishStatus(wish, "2026-12-27")).toEqual({ kind: "menunggu", daysLeft: 1 });
    expect(wishStatus(wish, "2026-12-28")).toEqual({ kind: "siap" });
    expect(wishStatus({ ...wish, decision: "skip" }, "2026-12-22")).toEqual({ kind: "dilewati" });
  });

  it("counts savings only when the item was skipped or borrowed", () => {
    const wish = { ...emptyWish("2026-12-21"), prices: [{ store: "A", price: "99.000", shipping: "1.000" }] };
    expect(savedBy({ ...wish, decision: "skip" })).toBe(100000);
    expect(savedBy({ ...wish, decision: "pinjam" })).toBe(100000);
    expect(savedBy({ ...wish, decision: "beli" })).toBe(0);
  });
});
