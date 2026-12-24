import { ArrowLeft, Cloud, Heart, Plus, Star } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import type { PlannerRecord } from "../../lib/plannerStore";
import {
  bestPrice,
  emptyWish,
  formatRupiah,
  reevaluateOn,
  rowTotal,
  savedBy,
  waitOptions,
  wishStatus,
  type Decision,
  type HasSpace,
  type Leaning,
  type StillWant,
  type WishEntry,
  type WishReason,
  type WishStatus,
} from "../../lib/wishLogic";
import { matchesQuery } from "../../lib/listSearch";
import { ListTools } from "./ListTools";
import { usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";
import { Author } from "./printables";
import "./wishlist.css";

const art = {
  happy: "/assets/processed/overlay3d/kuromi-2d-happy.png",
  sit: "/assets/processed/overlay3d/kuromi-2d-sit.png",
  idle: "/assets/processed/overlay3d/kuromi-2d-idle.png",
  play: "/assets/processed/overlay3d/kuromi-2d-play.png",
  angry: "/assets/processed/overlay3d/kuromi-2d-angry.png",
  sleep: "/assets/processed/overlay3d/kuromi-2d-sleep.png",
  heart: "/assets/processed/overlay3d/love-aset.png",
  ribbon: "/assets/processed/overlay3d/ribbon-aset.png",
  star: "/assets/processed/overlay3d/star-aset.png",
  moon: "/assets/processed/overlay3d/moon-aset.png",
};

const reasonOptions: { id: WishReason; label: string }[] = [
  { id: "butuh", label: "Aku butuh" },
  { id: "sering", label: "Bakal sering kupakai" },
  { id: "senang", label: "Bikin aku senang" },
  { id: "diskon", label: "Lagi diskon" },
  { id: "terbatas", label: "Edisi terbatas" },
  { id: "sosmed", label: "Lihat di media sosial" },
  { id: "lucu", label: "Lucu banget, nggak kuat ♡" },
];

const stillWantOptions: { id: Exclude<StillWant, "">; label: string; icon: typeof Heart }[] = [
  { id: "ya", label: "Ya", icon: Heart },
  { id: "mungkin", label: "Mungkin", icon: Star },
  { id: "tidak", label: "Udah nggak", icon: Cloud },
];

const spaceOptions: { id: Exclude<HasSpace, "">; label: string }[] = [
  { id: "ya", label: "Ada" },
  { id: "tidak", label: "Nggak ada" },
  { id: "tetris", label: "Secara teknis ada, kalau barang-barangku main Tetris" },
];

const leaningOptions: { id: Exclude<Leaning, "">; label: string; note: string; image: string }[] = [
  { id: "beli", label: "Beli", note: "Aku bakal beli dan beneran pakai.", image: art.happy },
  { id: "pinjam", label: "Pinjam", note: "Bisa pinjam, sewa, atau patungan.", image: art.play },
  { id: "skip", label: "Skip", note: "Aku baik-baik saja tanpanya.", image: art.angry },
  { id: "wishlist", label: "Wishlist", note: "Nanti dulu, bisa dinilai lagi.", image: art.sleep },
];

const decisionOptions: { id: Exclude<Decision, "">; label: string }[] = [
  { id: "beli", label: "Beli" },
  { id: "tunggu", label: "Tunggu" },
  { id: "pinjam", label: "Pinjam" },
  { id: "skip", label: "Skip" },
];

const statusLabel = (status: WishStatus) => {
  switch (status.kind) {
    case "menunggu":
      return status.daysLeft === 1 ? "tunggu 1 hari lagi" : `tunggu ${status.daysLeft} hari lagi`;
    case "siap":
      return "waktunya memutuskan";
    default:
      return status.kind;
  }
};

const statusArt: Record<WishStatus["kind"], string> = {
  menunggu: art.sleep,
  siap: art.idle,
  dibeli: art.happy,
  ditunda: art.sit,
  dipinjam: art.play,
  dilewati: art.angry,
};

type Open = { id?: string; draft: WishEntry; saved: string };

export function WishlistView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<WishEntry>("wish");
  const [open, setOpen] = useState<Open | null>(null);
  const { readOnly, isShared, nameOf } = useSpaceView();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"semua" | "menunggu" | "siap" | "dibeli" | "dilewati">("semua");
  const [sort, setSort] = useState<"terbaru" | "ingin" | "murah" | "segera">("terbaru");

  if (open) {
    return <WishSheet now={now} open={open} onChange={(draft) => setOpen({ ...open, draft })} onDone={() => setOpen(null)} />;
  }

  const allStatuses = records.map((record) => wishStatus(record.data, now.date));
  const waiting = allStatuses.filter((s) => s.kind === "menunggu").length;
  const ready = allStatuses.filter((s) => s.kind === "siap").length;
  const price = (r: PlannerRecord<WishEntry>) => bestPrice(r.data.prices)?.total ?? Infinity;
  const order: Record<typeof sort, (a: PlannerRecord<WishEntry>, b: PlannerRecord<WishEntry>) => number> = {
    terbaru: (a, b) => b.data.createdAt.localeCompare(a.data.createdAt),
    ingin: (a, b) => b.data.want - a.data.want,
    murah: (a, b) => price(a) - price(b),
    segera: (a, b) => reevaluateOn(a.data).localeCompare(reevaluateOn(b.data)),
  };
  const sorted = [...records]
    .filter((r) => (filter === "semua" || wishStatus(r.data, now.date).kind === filter) && matchesQuery(query, r.data.item, r.data.details, r.data.realReason))
    .sort(order[sort]);
  const statuses = sorted.map((record) => wishStatus(record.data, now.date));
  const saved = records.reduce((sum, record) => sum + savedBy(record.data), 0);

  function start(record?: PlannerRecord<WishEntry>) {
    const draft = record ? { ...emptyWish(now.date), ...record.data } : emptyWish(now.date);
    setOpen({ id: record?.id, draft, saved: JSON.stringify(draft) });
  }

  return (
    <section className="planner-sheet wish-sheet" aria-labelledby="wish-title">
      <WishTitle />
      <div className="wish-summary">
        <span>
          <strong>{waiting}</strong> masih ditahan
        </span>
        <span>
          <strong>{ready}</strong> siap diputuskan
        </span>
        <span>
          hemat <strong>{formatRupiah(saved)}</strong>
        </span>
        {!readOnly && (
          <button type="button" className="planner-button" onClick={() => start()}>
            <Plus aria-hidden="true" size={17} />
            Tambah barang
          </button>
        )}
      </div>

      {records.length > 0 && (
        <ListTools
          query={query}
          onQuery={setQuery}
          placeholder="cari barang…"
          sort={sort}
          onSort={setSort}
          sorts={[
            { id: "terbaru", label: "Terbaru ditambah" },
            { id: "ingin", label: "Paling diinginkan" },
            { id: "murah", label: "Termurah" },
            { id: "segera", label: "Segera dinilai ulang" },
          ]}
          shown={sorted.length}
          total={records.length}
        >
          <div className="planner-chips" role="group" aria-label="Saring wishlist">
            {(
              [
                ["semua", "semua"],
                ["menunggu", "ditahan"],
                ["siap", "siap diputuskan"],
                ["dibeli", "dibeli"],
                ["dilewati", "dilewati"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </ListTools>
      )}

      {records.length > 0 && sorted.length === 0 ? (
        <p className="planner-empty">tidak ada barang yang cocok</p>
      ) : sorted.length === 0 ? (
        <div className="wish-empty">
          <img src={art.sit} alt="" aria-hidden="true" />
          <p>Ada barang yang lagi bikin pengin checkout? Tulis di sini dulu, terus tahan beberapa hari.</p>
        </div>
      ) : (
        <ul className="wish-cards">
          {sorted.map((record, index) => {
            const status = statuses[index];
            const best = bestPrice(record.data.prices);
            return (
              <li key={record.id}>
                <button type="button" className="wish-card" data-status={status.kind} onClick={() => start(record)}>
                  <img src={statusArt[status.kind]} alt="" aria-hidden="true" loading="lazy" />
                  <strong>{record.data.item}</strong>
                  {isShared && <Author name={nameOf(record.createdBy)} />}
                  <span className="wish-card-stars" aria-label={`Seberapa mau: ${record.data.want} dari 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} aria-hidden="true" size={13} fill={i < record.data.want ? "currentColor" : "none"} />
                    ))}
                  </span>
                  <span className="wish-chip">{statusLabel(status)}</span>
                  <span className="wish-card-meta">
                    {best ? `${formatRupiah(best.total)}${best.store ? ` · ${best.store}` : ""}` : "harga belum dibandingkan"}
                  </span>
                  {status.kind === "menunggu" && <span className="wish-card-meta">dinilai ulang {formatShortDate(reevaluateOn(record.data))}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="wish-footer">♡ Jadi lucu itu gratis. Belanja impulsif, sayangnya, nggak.</p>
    </section>
  );
}

function WishTitle() {
  return (
    <header className="wish-title">
      <img className="wish-title-left" src={art.happy} alt="" aria-hidden="true" />
      <h2 id="wish-title">
        <span className="wish-title-big">Kuromi</span>
        <span className="wish-title-small">Tahan-Dulu Planner</span>
      </h2>
      <p className="wish-pill">Lucu boleh. Belanja tetap pintar. ♡</p>
      <img className="wish-title-right" src={art.ribbon} alt="" aria-hidden="true" />
    </header>
  );
}

type SheetProps = { now: JakartaNow; open: Open; onChange: (draft: WishEntry) => void; onDone: () => void };

function WishSheet({ now, open, onChange, onDone }: SheetProps) {
  const { readOnly } = useSpaceView();
  const wish = open.draft;
  const set = (patch: Partial<WishEntry>) => onChange({ ...wish, ...patch });
  const best = bestPrice(wish.prices);
  const isDirty = JSON.stringify(wish) !== open.saved;
  const saved = savedBy(wish);

  function leave() {
    if (isDirty && !readOnly && !window.confirm("Perubahan belum disimpan. Tetap keluar?")) return;
    onDone();
  }

  function save() {
    if (!wish.item.trim()) {
      document.getElementById("wish-item")?.focus();
      return;
    }
    const data = { ...wish, item: wish.item.trim() };
    if (open.id) saveRecord("wish", data, open.id, "Wishlist disimpan");
    else addRecord("wish", data, "Wishlist ditambahkan");
    onDone();
  }

  function toggleReason(id: WishReason) {
    set({ reasons: wish.reasons.includes(id) ? wish.reasons.filter((r) => r !== id) : [...wish.reasons, id] });
  }

  function setPrice(index: number, patch: Partial<WishEntry["prices"][number]>) {
    set({ prices: wish.prices.map((row, i) => (i === index ? { ...row, ...patch } : row)) });
  }

  return (
    <section className="planner-sheet wish-sheet" aria-labelledby="wish-title">
      <button type="button" className="planner-button planner-button-quiet wish-back" onClick={leave}>
        <ArrowLeft aria-hidden="true" size={16} />
        Semua wishlist
      </button>
      <WishTitle />

      <div className="wish-head-line">
        <span>
          Tanggal: <strong>{formatShortDate(wish.createdAt.slice(0, 10))}</strong>
        </span>
        <Heart aria-hidden="true" size={14} />
        <label htmlFor="wish-item">Barang yang dipertimbangkan:</label>
        <input id="wish-item" required value={wish.item} placeholder="mis. boneka Kuromi" onChange={(e) => set({ item: e.target.value })} />
      </div>

      <div className="wish-grid">
        <Box n={1} title="Barang yang kumau" deco={<span className="wish-deco-skull" />}>
          <label>
            Mau beli apa?
            <textarea rows={4} value={wish.details} placeholder="varian, warna, link…" onChange={(e) => set({ details: e.target.value })} />
          </label>
          <div className="wish-inner">
            <span>Seberapa mau?</span>
            <div className="wish-stars" role="radiogroup" aria-label="Seberapa mau">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={wish.want === n}
                  aria-label={`${n} dari 5`}
                  data-on={n <= wish.want}
                  onClick={() => set({ want: wish.want === n ? 0 : n })}
                >
                  <Star aria-hidden="true" size={26} />
                  <span>{n}</span>
                </button>
              ))}
            </div>
          </div>
        </Box>

        <Box n={2} title="Kenapa aku mau" deco={<img src={art.ribbon} alt="" />}>
          <span className="wish-q">Kenapa aku mau?</span>
          <div className="wish-checks">
            {reasonOptions.map((option) => (
              <Check key={option.id} checked={wish.reasons.includes(option.id)} onChange={() => toggleReason(option.id)}>
                {option.label}
              </Check>
            ))}
            <Check checked={wish.reasons.includes("lainnya")} onChange={() => toggleReason("lainnya")}>
              Lainnya:
              <input
                className="wish-line-input"
                aria-label="Alasan lainnya"
                value={wish.otherReason}
                onChange={(e) => set({ otherReason: e.target.value, reasons: wish.reasons.includes("lainnya") ? wish.reasons : [...wish.reasons, "lainnya"] })}
              />
            </Check>
          </div>
          <label>
            Alasan sebenarnya:
            <textarea rows={2} value={wish.realReason} onChange={(e) => set({ realReason: e.target.value })} />
          </label>
        </Box>

        <Box n={3} title="Yang sudah kupunya" deco={<img src={art.heart} alt="" />}>
          <label>
            Sudah punya yang mirip?
            <textarea rows={3} value={wish.ownSimilar} onChange={(e) => set({ ownSimilar: e.target.value })} />
          </label>
          <div className="wish-inner wish-inner-peek">
            <img className="wish-peek" src={art.sit} alt="" aria-hidden="true" />
            <label>
              Bisa pakai yang sudah ada?
              <textarea rows={2} value={wish.useWhatIHave} onChange={(e) => set({ useWhatIHave: e.target.value })} />
            </label>
          </div>
        </Box>

        <Box n={4} title="Masa tunggu" deco={<img src={art.moon} alt="" />}>
          <p className="wish-note">Nggak ada belanja dadakan. Kuromi pasti setuju. (Mungkin.)</p>
          <label className="wish-inline">
            Tanggal aku lihat:
            <input type="date" value={wish.seenOn} max={now.date} onChange={(e) => set({ seenOn: e.target.value || now.date })} />
          </label>
          <div className="wish-wait">
            <span className="wish-q">Aku akan tunggu:</span>
            <div className="wish-checks">
              {waitOptions.map((option) => (
                <Check key={option.days} radio checked={wish.waitDays === option.days} onChange={() => set({ waitDays: option.days })}>
                  {option.label}
                </Check>
              ))}
            </div>
            <img className="wish-wait-art" src={art.sleep} alt="" aria-hidden="true" />
          </div>
          <p className="wish-inline">
            Dinilai ulang tanggal: <strong>{formatShortDate(reevaluateOn(wish))}</strong>
          </p>
          <div className="wish-inner">
            <span>Setelah menunggu, masih mau?</span>
            <div className="wish-icons" role="radiogroup" aria-label="Masih mau?">
              {stillWantOptions.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={wish.stillWant === id}
                  data-kind={id}
                  onClick={() => set({ stillWant: wish.stillWant === id ? "" : id })}
                >
                  <Icon aria-hidden="true" size={20} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Box>

        <Box n={5} title="Bandingkan harga" deco={<span className="wish-deco-skull" />}>
          <div className="wish-table" role="table" aria-label="Perbandingan harga">
            <div role="row" className="wish-table-head">
              <span role="columnheader">Toko / Website</span>
              <span role="columnheader">Harga</span>
              <span role="columnheader">Ongkir</span>
              <span role="columnheader">Total</span>
            </div>
            {wish.prices.map((row, index) => (
              <div role="row" key={index}>
                <input aria-label={`Toko ${index + 1}`} value={row.store} onChange={(e) => setPrice(index, { store: e.target.value })} />
                <input aria-label={`Harga ${index + 1}`} inputMode="numeric" placeholder="Rp" value={row.price} onChange={(e) => setPrice(index, { price: e.target.value })} />
                <input aria-label={`Ongkir ${index + 1}`} inputMode="numeric" placeholder="Rp" value={row.shipping} onChange={(e) => setPrice(index, { shipping: e.target.value })} />
                <span role="cell" data-best={Boolean(best && rowTotal(row) === best.total)}>
                  {rowTotal(row) ? rowTotal(row).toLocaleString("id-ID") : "–"}
                </span>
              </div>
            ))}
          </div>
          <p className="wish-inline wish-best">
            Harga terbaik: <strong>{best ? `${formatRupiah(best.total)}${best.store ? ` di ${best.store}` : ""}` : "–"}</strong>
            <img src={art.heart} alt="" aria-hidden="true" />
          </p>
          <label className="wish-inner">
            Beneran murah, atau otakku cuma lihat “diskon 20%” terus lupa mikir?
            <textarea rows={2} value={wish.priceNote} onChange={(e) => set({ priceNote: e.target.value })} />
          </label>
        </Box>

        <Box n={6} title="Mau ditaruh di mana" deco={<img src={art.star} alt="" />}>
          <label>
            Bakal kusimpan di mana?
            <textarea rows={2} value={wish.storeWhere} onChange={(e) => set({ storeWhere: e.target.value })} />
          </label>
          <div className="wish-shelf" aria-hidden="true">
            <img src={art.sit} alt="" />
            <span />
            <img src={art.idle} alt="" />
          </div>
          <div className="wish-inner">
            <span className="wish-q">Masih ada tempatnya?</span>
            <div className="wish-checks">
              {spaceOptions.map((option) => (
                <Check key={option.id} radio checked={wish.hasSpace === option.id} onChange={() => set({ hasSpace: wish.hasSpace === option.id ? "" : option.id })}>
                  {option.label}
                </Check>
              ))}
            </div>
          </div>
        </Box>

        <Box n={7} title="Beli, pinjam, atau skip" wide>
          <div className="wish-leanings" role="radiogroup" aria-label="Beli, pinjam, atau skip">
            {leaningOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={wish.leaning === option.id}
                onClick={() => set({ leaning: wish.leaning === option.id ? "" : option.id })}
              >
                <img src={option.image} alt="" aria-hidden="true" loading="lazy" />
                <span className="wish-box-check" aria-hidden="true" />
                <strong>{option.label}</strong>
                <span>{option.note}</span>
              </button>
            ))}
          </div>
        </Box>

        <Box n={8} title="Keputusan akhir">
          <div className="wish-final">
            <div>
              <span className="wish-q">Keputusan akhir:</span>
              <div className="wish-checks">
                {decisionOptions.map((option) => (
                  <Check key={option.id} radio checked={wish.decision === option.id} onChange={() => set({ decision: wish.decision === option.id ? "" : option.id })}>
                    {option.label.toUpperCase()}
                  </Check>
                ))}
              </div>
            </div>
            <img src={art.happy} alt="" aria-hidden="true" />
          </div>
        </Box>
      </div>

      <div className="wish-bottom">
        <label>
          Alasan keputusanku:
          <input value={wish.decisionReason} onChange={(e) => set({ decisionReason: e.target.value })} />
        </label>
        <p className="wish-saved">
          Berapa yang kuhemat karena nggak beli?
          <strong>{saved ? formatRupiah(saved) : "–"}</strong>
        </p>
      </div>
      <div className="wish-actions" hidden={readOnly}>
        {open.id && (
          <button
            type="button"
            className="planner-button planner-button-quiet"
            onClick={() => {
              removeRecord(open.id!, "Wishlist dihapus");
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
      <p className="wish-footer">♡ Jadi lucu itu gratis. Belanja impulsif, sayangnya, nggak.</p>
    </section>
  );
}

function Box({ n, title, deco, wide, children }: { n: number; title: string; deco?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section className="wish-box" data-wide={wide} aria-labelledby={`wish-box-${n}`}>
      <h3 id={`wish-box-${n}`}>
        <span className="wish-number" aria-hidden="true">
          {n}
        </span>
        {title}
      </h3>
      {deco && (
        <span className="wish-deco" aria-hidden="true">
          {deco}
        </span>
      )}
      {children}
    </section>
  );
}

function Check({ checked, onChange, radio, children }: { checked: boolean; onChange: () => void; radio?: boolean; children: ReactNode }) {
  return (
    <label className="wish-check">
      <input type={radio ? "radio" : "checkbox"} checked={checked} onChange={onChange} />
      <span className="wish-box-check" aria-hidden="true" />
      <span className="wish-check-text">{children}</span>
    </label>
  );
}
