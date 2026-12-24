import { ArrowLeft, BookOpen, CalendarDays, Clapperboard, Cloud, Droplet, Heart, HeartHandshake, ImagePlus, Moon, Plus, Sparkle, Star, Tablet, Zap, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { compressCover, emptyJournal, journalLabels, journalStatus, rateRows, type JournalEntry, type JournalType, type RateKey } from "../../lib/journalLogic";
import type { PlannerRecord } from "../../lib/plannerStore";
import { matchesQuery } from "../../lib/listSearch";
import { ListTools } from "./ListTools";
import { usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, notify, removeRecord, saveRecord } from "./plannerToast";
import { Author, plannerArt } from "./printables";
import "./journal.css";

const rateIcons: Record<RateKey, LucideIcon> = {
  romance: Heart,
  sedih: Droplet,
  fantasi: Cloud,
  spicy: Sparkle,
  twist: Zap,
  refleksi: Moon,
  ending: Star,
};

const typeOptions: { id: JournalType; label: string; icon: LucideIcon }[] = [
  { id: "buku", label: "Buku", icon: BookOpen },
  { id: "film", label: "Film", icon: Clapperboard },
  { id: "kencan", label: "Kencan", icon: HeartHandshake },
];

type Open = { id?: string; draft: JournalEntry; saved: string };

export function JournalView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<JournalEntry>("journal");
  const { readOnly, isShared, nameOf } = useSpaceView();
  const [open, setOpen] = useState<Open | null>(null);
  const [filter, setFilter] = useState<JournalType | "semua">("semua");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"terbaru" | "rating" | "az" | "selesai">("terbaru");

  if (open) return <JournalSheet open={open} onChange={(draft) => setOpen({ ...open, draft })} onDone={() => setOpen(null)} />;

  const order: Record<typeof sort, (a: PlannerRecord<JournalEntry>, b: PlannerRecord<JournalEntry>) => number> = {
    terbaru: (a, b) => b.data.createdAt.localeCompare(a.data.createdAt),
    rating: (a, b) => b.data.rating - a.data.rating,
    az: (a, b) => a.data.title.localeCompare(b.data.title, "id"),
    // Unfinished ones go last.
    selesai: (a, b) => (b.data.finishedOn || "").localeCompare(a.data.finishedOn || ""),
  };
  const sorted = [...records]
    .filter((r) => (filter === "semua" || r.data.type === filter) && matchesQuery(query, r.data.title, r.data.author, r.data.genre, r.data.characters, r.data.quotes))
    .sort(order[sort]);

  function start(type: JournalType, record?: PlannerRecord<JournalEntry>) {
    const draft = record ? { ...emptyJournal(record.data.type, now.date), ...record.data } : emptyJournal(type, now.date);
    setOpen({ id: record?.id, draft, saved: JSON.stringify(draft) });
  }

  return (
    <section className="planner-sheet jr-sheet" aria-labelledby="jr-title">
      <JournalBorder />
      <header className="jr-list-head">
        <h2 id="jr-title">
          <Heart aria-hidden="true" size={16} fill="currentColor" />
          jurnal kita
        </h2>
        {!readOnly && (
          <div className="jr-new">
            {typeOptions.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" className="planner-button" onClick={() => start(id)}>
                <Plus aria-hidden="true" size={15} />
                <Icon aria-hidden="true" size={15} />
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <ListTools
        query={query}
        onQuery={setQuery}
        placeholder="cari judul, penulis, kutipan…"
        sort={sort}
        onSort={setSort}
        sorts={[
          { id: "terbaru", label: "Terbaru ditambah" },
          { id: "rating", label: "Bintang terbanyak" },
          { id: "selesai", label: "Baru selesai" },
          { id: "az", label: "Judul A–Z" },
        ]}
        shown={sorted.length}
        total={records.length}
      >
        <div className="planner-chips" role="group" aria-label="Saring jurnal">
          {(["semua", "buku", "film", "kencan"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {value}
            </button>
          ))}
        </div>
      </ListTools>

      {records.length > 0 && sorted.length === 0 ? (
        <p className="planner-empty">tidak ada jurnal yang cocok</p>
      ) : sorted.length === 0 ? (
        <div className="jr-empty">
          <img src={plannerArt.sit} alt="" aria-hidden="true" />
          <p>Belum ada catatan. Habis baca buku, nonton film, atau kencan? Tulis kesannya di sini.</p>
        </div>
      ) : (
        <ul className="jr-shelf">
          {sorted.map((record) => (
            <li key={record.id}>
              <button type="button" className="jr-card" onClick={() => start(record.data.type, record)}>
                <span className="jr-card-cover">
                  {record.data.cover ? <img src={record.data.cover} alt="" /> : <img className="jr-card-kuromi" src={plannerArt.idle} alt="" />}
                </span>
                <span className="jr-card-type">{record.data.type}</span>
                <strong>{record.data.title || "tanpa judul"}</strong>
                {record.data.author && <span className="jr-card-meta">{record.data.author}</span>}
                <span className="jr-card-stars" aria-label={`${record.data.rating} dari 5 bintang`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} aria-hidden="true" size={13} fill={n <= record.data.rating ? "currentColor" : "none"} />
                  ))}
                </span>
                <span className="jr-card-meta">
                  {journalStatus(record.data)}
                  {record.data.finishedOn && ` · ${formatShortDate(record.data.finishedOn)}`}
                </span>
                {isShared && <Author name={nameOf(record.createdBy)} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The sticker strip of skulls, hearts and a bow along the top of the reading log. */
function JournalBorder() {
  return (
    <div className="jr-border" aria-hidden="true">
      <img src={plannerArt.happy} alt="" />
      <span className="jr-strip">
        <Heart size={18} fill="currentColor" />
        <span className="print-skull" />
        <Sparkle size={16} />
        <img src={plannerArt.ribbon} alt="" />
        <Sparkle size={16} />
        <span className="print-skull" />
        <Heart size={18} fill="currentColor" />
      </span>
      <img src={plannerArt.play} alt="" />
    </div>
  );
}

type SheetProps = { open: Open; onChange: (draft: JournalEntry) => void; onDone: () => void };

function JournalSheet({ open, onChange, onDone }: SheetProps) {
  const { readOnly } = useSpaceView();
  const entry = open.draft;
  const labels = journalLabels[entry.type];
  const set = (patch: Partial<JournalEntry>) => onChange({ ...entry, ...patch });
  const isDirty = JSON.stringify(entry) !== open.saved;

  function leave() {
    if (isDirty && !readOnly && !window.confirm("Perubahan belum disimpan. Tetap keluar?")) return;
    onDone();
  }

  function save() {
    if (!entry.title.trim()) {
      document.getElementById("jr-judul")?.focus();
      return;
    }
    const data = { ...entry, title: entry.title.trim() };
    if (open.id) saveRecord("journal", data, open.id, "Jurnal disimpan");
    else addRecord("journal", data, "Jurnal ditambahkan");
    onDone();
  }

  async function pickCover(file: File | undefined) {
    if (!file) return;
    try {
      set({ cover: await compressCover(file) });
    } catch {
      notify("Foto ini tidak bisa dipakai. Coba foto lain.");
    }
  }

  return (
    <section className="planner-sheet jr-sheet" aria-labelledby="jr-sheet-title">
      <button type="button" className="planner-button planner-button-quiet jr-back" onClick={leave}>
        <ArrowLeft aria-hidden="true" size={16} />
        Semua jurnal
      </button>
      <JournalBorder />
      <h2 id="jr-sheet-title" className="jr-visually-hidden">
        Jurnal {entry.type}
      </h2>

      <div className="jr-grid">
        <div className="jr-cover-col">
          <label className="jr-cover" data-filled={Boolean(entry.cover)} data-readonly={readOnly}>
            {entry.cover ? (
              <img src={entry.cover} alt={`Sampul ${entry.title}`} />
            ) : readOnly ? (
              <span>belum ada foto</span>
            ) : (
              <span>
                <ImagePlus aria-hidden="true" size={26} />
                tambah foto
              </span>
            )}
            <input type="file" accept="image/*" disabled={readOnly} onChange={(e) => void pickCover(e.target.files?.[0])} />
          </label>
          <Stars value={entry.rating} onChange={(rating) => set({ rating })} readOnly={readOnly} />
        </div>

        <div className="jr-about">
          <p className="jr-tab">
            <Heart aria-hidden="true" size={13} fill="currentColor" /> {labels.about}:
          </p>
          <Sticker label="judul" art={plannerArt.idle}>
            <input id="jr-judul" value={entry.title} disabled={readOnly} onChange={(e) => set({ title: e.target.value })} />
          </Sticker>
          <Sticker label={labels.author} art={plannerArt.sit}>
            <input value={entry.author} disabled={readOnly} onChange={(e) => set({ author: e.target.value })} />
          </Sticker>
          <Sticker label={labels.genre}>
            <input value={entry.genre} disabled={readOnly} onChange={(e) => set({ genre: e.target.value })} />
          </Sticker>
        </div>

        {(labels.pages || labels.chapters) && (
          <div className="jr-side">
            {labels.pages && (
              <Sticker label={labels.pages} art={plannerArt.happy}>
                <input value={entry.pages} inputMode="numeric" disabled={readOnly} onChange={(e) => set({ pages: e.target.value })} />
              </Sticker>
            )}
            {labels.chapters && (
              <Sticker label={labels.chapters} art={plannerArt.sleep}>
                <input value={entry.chapters} disabled={readOnly} onChange={(e) => set({ chapters: e.target.value })} />
              </Sticker>
            )}
          </div>
        )}

        <div className="jr-dates">
          <Sticker label="mulai" art={plannerArt.idle} icon={<CalendarDays aria-hidden="true" size={18} />}>
            <input type="date" value={entry.startedOn} disabled={readOnly} onChange={(e) => set({ startedOn: e.target.value })} />
          </Sticker>
          <Sticker label="selesai" art={plannerArt.sit} icon={<CalendarDays aria-hidden="true" size={18} />}>
            <input type="date" value={entry.finishedOn} min={entry.startedOn} disabled={readOnly} onChange={(e) => set({ finishedOn: e.target.value })} />
          </Sticker>
        </div>

        <Sticker label={labels.characters} wide art={plannerArt.happy} className="jr-chars">
          <textarea rows={3} value={entry.characters} disabled={readOnly} onChange={(e) => set({ characters: e.target.value })} />
        </Sticker>

        {labels.formats && (
          <div className="jr-format sticker">
            <img src={plannerArt.play} alt="" aria-hidden="true" />
            <span className="jr-format-title">format</span>
            <div role="radiogroup" aria-label="Format">
              {(["a", "b"] as const).map((key, index) => (
                <button key={key} type="button" role="radio" aria-checked={entry.format === key} disabled={readOnly} onClick={() => set({ format: entry.format === key ? "" : key })}>
                  <span className="jr-radio" aria-hidden="true" />
                  {index === 0 ? <BookOpen aria-hidden="true" size={20} /> : <Tablet aria-hidden="true" size={20} />}
                  {labels.formats![index]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="jr-rate sticker">
          <p className="jr-tab jr-tab-dark">
            <Heart aria-hidden="true" size={12} fill="currentColor" /> rate: <Heart aria-hidden="true" size={12} fill="currentColor" />
          </p>
          {rateRows.map(({ key, label }) => {
            const Icon = rateIcons[key];
            const value = entry.rates[key] ?? 0;
            return (
              <div className="jr-rate-row" key={key} role="radiogroup" aria-label={label}>
                <span>{label}:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={value === n}
                    aria-label={`${label} ${n}`}
                    data-on={n <= value}
                    disabled={readOnly}
                    onClick={() => set({ rates: { ...entry.rates, [key]: value === n ? 0 : n } })}
                  >
                    <Icon aria-hidden="true" size={18} />
                  </button>
                ))}
              </div>
            );
          })}
          <img className="jr-rate-art" src={plannerArt.sit} alt="" aria-hidden="true" />
        </div>

        <Sticker label={labels.quotes} wide art={plannerArt.sit} className="jr-quotes">
          <textarea rows={5} value={entry.quotes} disabled={readOnly} onChange={(e) => set({ quotes: e.target.value })} />
        </Sticker>
      </div>

      <div className="wish-actions" hidden={readOnly}>
        {open.id && (
          <button
            type="button"
            className="planner-button planner-button-quiet"
            onClick={() => {
              removeRecord(open.id!, "Jurnal dihapus");
              onDone();
            }}
          >
            Hapus
          </button>
        )}
        <button type="button" className="planner-button" onClick={save}>
          Simpan
        </button>
      </div>
    </section>
  );
}

function Sticker({ label, art, icon, wide, className = "", children }: { label: string; art?: string; icon?: ReactNode; wide?: boolean; className?: string; children: ReactNode }) {
  return (
    <label className={`sticker jr-field ${className}`} data-wide={wide}>
      <span className="jr-label">
        {wide && <Heart aria-hidden="true" size={13} fill="currentColor" />}
        {label}:
      </span>
      <span className="jr-input">
        {icon}
        {children}
      </span>
      {art && <img className="jr-field-art" src={art} alt="" aria-hidden="true" loading="lazy" />}
    </label>
  );
}

function Stars({ value, onChange, readOnly }: { value: number; onChange: (n: number) => void; readOnly: boolean }) {
  return (
    <div className="jr-stars sticker" role="radiogroup" aria-label="Bintang">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} bintang`} data-on={n <= value} disabled={readOnly} onClick={() => onChange(value === n ? 0 : n)}>
          <Star aria-hidden="true" size={26} />
        </button>
      ))}
    </div>
  );
}
