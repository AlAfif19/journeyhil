import { describe, expect, it } from "vitest";
import { emptyJournal, journalLabels, journalStatus, rateRows } from "./journalLogic";

describe("journal", () => {
  it("asks the book questions from the reading log", () => {
    const labels = journalLabels.buku;
    expect([labels.author, labels.genre, labels.pages, labels.chapters]).toEqual(["penulis", "genre", "jml. hal", "bab"]);
    expect(rateRows.map((r) => r.label)).toEqual(["romance", "sedih", "fantasi", "spicy", "plot twist", "refleksi", "ending"]);
  });

  it("swaps questions that do not fit a film or a date", () => {
    expect(journalLabels.film.author).toBe("sutradara");
    expect(journalLabels.kencan.pages).toBeNull();
    expect(journalLabels.kencan.formats).toBeNull();
  });

  it("tells reading in progress from finished", () => {
    const book = emptyJournal("buku", "2026-12-21");
    expect(journalStatus(book)).toBe("sedang dibaca");
    expect(journalStatus({ ...book, finishedOn: "2026-12-30" })).toBe("selesai");
    expect(journalStatus(emptyJournal("film", "2026-12-21"))).toBe("sedang ditonton");
  });
});
