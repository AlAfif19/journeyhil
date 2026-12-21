export type JournalType = "buku" | "film" | "kencan";
export type RateKey = "romance" | "sedih" | "fantasi" | "spicy" | "twist" | "refleksi" | "ending";

/** One sticker sheet of the reading log: the book, film or date and how it felt. */
export type JournalEntry = {
  type: JournalType;
  title: string;
  author: string;
  genre: string;
  pages: string;
  chapters: string;
  startedOn: string;
  finishedOn: string;
  format: "a" | "b" | "";
  rating: number;
  rates: Partial<Record<RateKey, number>>;
  characters: string;
  quotes: string;
  /** A small compressed picture, kept inside the entry so it syncs like any other field. */
  cover: string;
  createdAt: string;
};

export const rateRows: { key: RateKey; label: string }[] = [
  { key: "romance", label: "romance" },
  { key: "sedih", label: "sedih" },
  { key: "fantasi", label: "fantasi" },
  { key: "spicy", label: "spicy" },
  { key: "twist", label: "plot twist" },
  { key: "refleksi", label: "refleksi" },
  { key: "ending", label: "ending" },
];

/** The same sheet asks slightly different questions for a book, a film or a date. */
export const journalLabels: Record<
  JournalType,
  { about: string; author: string; genre: string; pages: string | null; chapters: string | null; formats: [string, string] | null; characters: string; quotes: string }
> = {
  buku: {
    about: "tentang buku",
    author: "penulis",
    genre: "genre",
    pages: "jml. hal",
    chapters: "bab",
    formats: ["fisik", "e-book"],
    characters: "tokoh favorit",
    quotes: "kutipan favorit",
  },
  film: {
    about: "tentang film",
    author: "sutradara",
    genre: "genre",
    pages: "durasi",
    chapters: "episode",
    formats: ["bioskop", "streaming"],
    characters: "tokoh favorit",
    quotes: "dialog favorit",
  },
  kencan: {
    about: "tentang kencan",
    author: "tempat",
    genre: "suasana",
    pages: null,
    chapters: null,
    formats: null,
    characters: "momen favorit",
    quotes: "kata-kata favorit",
  },
};

export function emptyJournal(type: JournalType, today: string): JournalEntry {
  return {
    type,
    title: "",
    author: "",
    genre: "",
    pages: "",
    chapters: "",
    startedOn: today,
    finishedOn: "",
    format: "",
    rating: 0,
    rates: {},
    characters: "",
    quotes: "",
    cover: "",
    createdAt: new Date().toISOString(),
  };
}

export function journalStatus(entry: JournalEntry) {
  if (entry.finishedOn) return "selesai";
  if (entry.type === "kencan") return "kenangan";
  return entry.type === "film" ? "sedang ditonton" : "sedang dibaca";
}

/** Shrinks a chosen photo to a small WebP so a cover stays a few dozen kilobytes. */
export async function compressCover(file: File, maxSide = 420, quality = 0.72): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", quality);
}
