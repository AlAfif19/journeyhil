import { addDays } from "./jakartaTime";

export type WishReason = "butuh" | "sering" | "senang" | "diskon" | "terbatas" | "sosmed" | "lucu" | "lainnya";
export type StillWant = "ya" | "mungkin" | "tidak" | "";
export type HasSpace = "ya" | "tidak" | "tetris" | "";
export type Leaning = "beli" | "pinjam" | "skip" | "wishlist" | "";
export type Decision = "beli" | "tunggu" | "pinjam" | "skip" | "";
export type PriceRow = { store: string; price: string; shipping: string };

/** One sheet of the purchase-pause planner, section by section. */
export type WishEntry = {
  item: string;
  /** 1. Things I want */
  details: string;
  want: number;
  /** 2. Why I want it */
  reasons: WishReason[];
  otherReason: string;
  realReason: string;
  /** 3. What I already own */
  ownSimilar: string;
  useWhatIHave: string;
  /** 4. Waiting period */
  seenOn: string;
  waitDays: number;
  stillWant: StillWant;
  /** 5. Price comparison */
  prices: PriceRow[];
  priceNote: string;
  /** 6. Where I would store it */
  storeWhere: string;
  hasSpace: HasSpace;
  /** 7. Buy, borrow or skip */
  leaning: Leaning;
  /** 8. Final decision */
  decision: Decision;
  decisionReason: string;
  createdAt: string;
};

export const waitOptions = [
  { days: 1, label: "24 jam" },
  { days: 3, label: "3 hari" },
  { days: 7, label: "7 hari" },
  { days: 14, label: "14 hari" },
  { days: 30, label: "30 hari" },
];

export function emptyWish(today: string): WishEntry {
  return {
    item: "",
    details: "",
    want: 0,
    reasons: [],
    otherReason: "",
    realReason: "",
    ownSimilar: "",
    useWhatIHave: "",
    seenOn: today,
    waitDays: 7,
    stillWant: "",
    prices: [
      { store: "", price: "", shipping: "" },
      { store: "", price: "", shipping: "" },
      { store: "", price: "", shipping: "" },
    ],
    priceNote: "",
    storeWhere: "",
    hasSpace: "",
    leaning: "",
    decision: "",
    decisionReason: "",
    createdAt: new Date().toISOString(),
  };
}

/** Reads "150.000", "150000" or "Rp 150.000" as 150000. */
export function parseRupiah(value: string) {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatRupiah(value: number) {
  return rupiah.format(value);
}

export function rowTotal(row: PriceRow) {
  const price = parseRupiah(row.price);
  return price ? price + parseRupiah(row.shipping) : 0;
}

/** The cheapest filled-in offer, or null when no price was written yet. */
export function bestPrice(prices: PriceRow[]) {
  let best: { store: string; total: number } | null = null;
  for (const row of prices) {
    const total = rowTotal(row);
    if (total && (!best || total < best.total)) best = { store: row.store.trim(), total };
  }
  return best;
}

export function reevaluateOn(wish: Pick<WishEntry, "seenOn" | "waitDays">) {
  return addDays(wish.seenOn, wish.waitDays);
}

export type WishStatus =
  | { kind: "menunggu"; daysLeft: number }
  | { kind: "siap" }
  | { kind: "dibeli" }
  | { kind: "ditunda" }
  | { kind: "dipinjam" }
  | { kind: "dilewati" };

export function wishStatus(wish: WishEntry, today: string): WishStatus {
  if (wish.decision === "beli") return { kind: "dibeli" };
  if (wish.decision === "pinjam") return { kind: "dipinjam" };
  if (wish.decision === "skip") return { kind: "dilewati" };
  if (wish.decision === "tunggu") return { kind: "ditunda" };
  const until = reevaluateOn(wish);
  if (today >= until) return { kind: "siap" };
  const daysLeft = Math.round((Date.parse(`${until}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  return { kind: "menunggu", daysLeft };
}

/** Money kept by borrowing or skipping instead of buying. */
export function savedBy(wish: WishEntry) {
  if (wish.decision !== "skip" && wish.decision !== "pinjam") return 0;
  return bestPrice(wish.prices)?.total ?? 0;
}
