import { Bell, Check, ChevronLeft, ChevronRight, Heart, NotebookPen, Plus, Printer, Star, X, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, formatShortDate, weekStart, type JakartaNow } from "../../lib/jakartaTime";
import {
  completeDaily,
  completeWeekly,
  noteLabels,
  sortShopping,
  type DailyPlan,
  type Note,
  type NoteLabel,
  type ShoppingItem,
  type WeeklyPlan,
} from "../../lib/notesLogic";
import { scheduleDays } from "../../lib/plannerLogic";
import { matchesQuery } from "../../lib/listSearch";
import { ListTools } from "./ListTools";
import { PlannerDialog } from "./PlannerDialog";
import { plannerStore, usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, notify, removeRecord, saveRecord } from "./plannerToast";
import { Author, BlurField, fixedIdFor, plannerArt } from "./printables";
import "./notes.css";

const labelIcons: Record<NoteLabel, LucideIcon> = { penting: Star, pengingat: Bell, todo: Check, catatan: NotebookPen };

/** Title bar with a skull at each end, as on the printables. */
function CardHead({ children }: { children: string }) {
  return (
    <h3 className="nt-head">
      <span className="print-skull" aria-hidden="true" />
      {children}
      <span className="print-skull" aria-hidden="true" />
    </h3>
  );
}

export function NotesView({ now }: { now: JakartaNow }) {
  const { readOnly, view, nameOf } = useSpaceView();
  const owner = view === "bareng" ? "kita berdua" : view === "partner" ? nameOf(plannerStore.identity.partner ?? undefined) : nameOf(plannerStore.identity.me);

  return (
    <section className="planner-sheet nt-sheet" aria-labelledby="nt-title">
      <header className="nt-title">
        <span aria-hidden="true">✦</span>
        <h2 id="nt-title">
          KUR<span className="nt-skull-o" aria-hidden="true" />
          <span className="jr-visually-hidden">O</span>MI
        </h2>
        <span aria-hidden="true">✦</span>
        <p>♥ catatan untuk sehari-hari ♥</p>
      </header>

      <div className="nt-board">
        <div className="nt-tags" aria-hidden="true">
          <div className="nt-bookmark">
            <span>BE COOL. BE YOU.</span>
            <img src={plannerArt.idle} alt="" />
          </div>
          <div className="nt-bookmark nt-bookmark-dark">
            <span>KUROMI</span>
            <img src={plannerArt.happy} alt="" />
          </div>
        </div>
        <div className="nt-belongs">
          <span>Milik:</span>
          <strong>{owner === "kamu" ? "aku" : owner}</strong>
          <img src={plannerArt.sit} alt="" aria-hidden="true" />
        </div>

        <DailyCard now={now} readOnly={readOnly} />
        <WeeklyCard now={now} readOnly={readOnly} />
        <ShoppingCard readOnly={readOnly} />
        <NotesCard readOnly={readOnly} />
      </div>

      <footer className="nt-footer">
        <strong>CETAK, GUNTING & PAKAI!</strong>
        <span>
          <Heart aria-hidden="true" size={13} /> daily plan
        </span>
        <span>
          <Heart aria-hidden="true" size={13} /> weekly plan
        </span>
        <span>
          <Heart aria-hidden="true" size={13} /> belanja
        </span>
        <span>
          <Heart aria-hidden="true" size={13} /> notes
        </span>
        <button type="button" className="planner-button" onClick={() => window.print()}>
          <Printer aria-hidden="true" size={15} />
          Cetak
        </button>
      </footer>
    </section>
  );
}

function DailyCard({ now, readOnly }: { now: JakartaNow; readOnly: boolean }) {
  const records = usePlannerRecords<DailyPlan>("daily");
  const [date, setDate] = useState(now.date);
  const id = fixedIdFor(plannerStore.space, `daily:${date}`);
  const plan = completeDaily(records.find((r) => r.id === id)?.data, date);

  function save(patch: Partial<DailyPlan>) {
    plannerStore.put("daily", { ...plan, ...patch }, id);
    notify("Daily plan disimpan");
  }

  return (
    <article className="nt-card nt-daily" aria-label="Daily plan">
      <CardHead>Daily plan</CardHead>
      <div className="nt-date">
        <button type="button" className="planner-icon-button" aria-label="Hari sebelumnya" onClick={() => setDate(addDays(date, -1))}>
          <ChevronLeft aria-hidden="true" size={16} />
        </button>
        <span>
          TANGGAL: <strong>{date === now.date ? "hari ini" : formatShortDate(date)}</strong>
        </span>
        <button type="button" className="planner-icon-button" aria-label="Hari berikutnya" onClick={() => setDate(addDays(date, 1))}>
          <ChevronRight aria-hidden="true" size={16} />
        </button>
      </div>
      <h4 className="nt-sub">Prioritas utama</h4>
      <ol className="nt-lines">
        {plan.priorities.map((value, index) => (
          <li key={`${date}-p${index}`}>
            <BlurField label={`Prioritas ${index + 1}`} value={value} disabled={readOnly} onCommit={(v) => save({ priorities: plan.priorities.map((old, i) => (i === index ? v : old)) })} />
          </li>
        ))}
      </ol>
      <h4 className="nt-sub">Jadwal</h4>
      <ul className="nt-lines nt-hearts">
        {plan.plan.map((value, index) => (
          <li key={`${date}-s${index}`}>
            <BlurField label={`Jadwal ${index + 1}`} value={value} disabled={readOnly} onCommit={(v) => save({ plan: plan.plan.map((old, i) => (i === index ? v : old)) })} />
          </li>
        ))}
      </ul>
      <label className="nt-notes-line">
        NOTES
        <BlurField key={`${date}-n`} label="Catatan hari ini" value={plan.notes} disabled={readOnly} onCommit={(v) => save({ notes: v })} />
      </label>
      <img className="nt-peek" src={plannerArt.sleep} alt="" aria-hidden="true" loading="lazy" />
    </article>
  );
}

function WeeklyCard({ now, readOnly }: { now: JakartaNow; readOnly: boolean }) {
  const records = usePlannerRecords<WeeklyPlan>("daily");
  const [week, setWeek] = useState(weekStart(now.date));
  const id = fixedIdFor(plannerStore.space, `weekly:${week}`);
  const plan = completeWeekly(records.find((r) => r.id === id)?.data, week);

  function save(days: string[]) {
    plannerStore.put("daily", { ...plan, days }, id);
    notify("Weekly plan disimpan");
  }

  return (
    <article className="nt-card nt-weekly" aria-label="Weekly plan">
      <CardHead>Weekly plan</CardHead>
      <div className="nt-date">
        <button type="button" className="planner-icon-button" aria-label="Minggu sebelumnya" onClick={() => setWeek(addDays(week, -7))}>
          <ChevronLeft aria-hidden="true" size={16} />
        </button>
        <span>
          {formatShortDate(week)} – {formatShortDate(addDays(week, 6))}
        </span>
        <button type="button" className="planner-icon-button" aria-label="Minggu berikutnya" onClick={() => setWeek(addDays(week, 7))}>
          <ChevronRight aria-hidden="true" size={16} />
        </button>
      </div>
      <div className="nt-week-rows">
        {scheduleDays.map((day, index) => (
          <label key={`${week}-${day}`} data-today={addDays(week, index) === now.date}>
            <span>{day.slice(0, 3).toUpperCase()}</span>
            <BlurField label={`Rencana ${day}`} value={plan.days[index]} disabled={readOnly} onCommit={(v) => save(plan.days.map((old, i) => (i === index ? v : old)))} />
          </label>
        ))}
      </div>
      <img className="nt-peek" src={plannerArt.happy} alt="" aria-hidden="true" loading="lazy" />
    </article>
  );
}

function ShoppingCard({ readOnly }: { readOnly: boolean }) {
  const records = usePlannerRecords<ShoppingItem>("shopping");
  const { isShared, nameOf } = useSpaceView();
  const [text, setText] = useState("");
  const items = sortShopping(records);

  function add(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    addRecord<ShoppingItem>("shopping", { text: text.trim(), done: false, createdAt: new Date().toISOString() }, "Ditambahkan ke daftar belanja");
    setText("");
  }

  return (
    <article className="nt-card nt-shopping" aria-label="Shopping list">
      <CardHead>Shopping list</CardHead>
      <ul className="nt-lines nt-hearts nt-shop">
        {items.map((item) => (
          <li key={item.id} data-done={item.data.done}>
            <button
              type="button"
              className="nt-heart-check"
              aria-pressed={item.data.done}
              aria-label={item.data.done ? `Belum dibeli: ${item.data.text}` : `Sudah dibeli: ${item.data.text}`}
              disabled={readOnly}
              onClick={() => plannerStore.put("shopping", { ...item.data, done: !item.data.done }, item.id)}
            >
              <Heart aria-hidden="true" size={15} />
            </button>
            <span>
              {item.data.text}
              {isShared && <Author name={nameOf(item.createdBy)} />}
            </span>
            <button type="button" className="planner-icon-button" hidden={readOnly} aria-label={`Hapus ${item.data.text}`} onClick={() => removeRecord(item.id, "Dihapus dari daftar belanja")}>
              <X aria-hidden="true" size={14} />
            </button>
          </li>
        ))}
      </ul>
      {!readOnly && (
        <form className="nt-add" onSubmit={add}>
          <input aria-label="Barang belanja baru" placeholder="tambah barang…" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="planner-icon-button" aria-label="Tambah">
            <Plus aria-hidden="true" size={16} />
          </button>
        </form>
      )}
      <img className="nt-peek" src={plannerArt.sit} alt="" aria-hidden="true" loading="lazy" />
    </article>
  );
}

type Editing = { id?: string; note: Note };

function NotesCard({ readOnly }: { readOnly: boolean }) {
  const records = usePlannerRecords<Note>("note");
  const { isShared, nameOf } = useSpaceView();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [query, setQuery] = useState("");
  const [label, setLabel] = useState<NoteLabel | "semua">("semua");
  const [sort, setSort] = useState<"terbaru" | "terlama">("terbaru");
  const notes = [...records]
    .filter((r) => (label === "semua" || r.data.label === label) && matchesQuery(query, r.data.title, r.data.body))
    .sort((a, b) => (sort === "terbaru" ? -1 : 1) * a.data.createdAt.localeCompare(b.data.createdAt));

  function save() {
    if (!editing || (!editing.note.title.trim() && !editing.note.body.trim())) return;
    if (editing.id) saveRecord("note", editing.note, editing.id, "Catatan diperbarui");
    else addRecord("note", editing.note, "Catatan ditambahkan");
    setEditing(null);
  }

  return (
    <article className="nt-card nt-notes" aria-label="Notes">
      <div className="nt-notes-head">
        <img src={plannerArt.ribbon} alt="" aria-hidden="true" />
        <span className="nt-pill">Notes</span>
        {!readOnly && (
          <button type="button" className="planner-button" onClick={() => setEditing({ note: { title: "", body: "", label: "catatan", createdAt: new Date().toISOString() } })}>
            <Plus aria-hidden="true" size={15} />
            Catatan
          </button>
        )}
      </div>
      {records.length > 0 && (
        <ListTools
          query={query}
          onQuery={setQuery}
          placeholder="cari catatan…"
          sort={sort}
          onSort={setSort}
          sorts={[
            { id: "terbaru", label: "Terbaru" },
            { id: "terlama", label: "Terlama" },
          ]}
          shown={notes.length}
          total={records.length}
        >
          <div className="planner-chips" role="group" aria-label="Saring label">
            {(["semua", ...noteLabels.map((l) => l.id)] as const).map((id) => (
              <button key={id} type="button" aria-pressed={label === id} onClick={() => setLabel(id)}>
                {id === "semua" ? "semua" : noteLabels.find((l) => l.id === id)?.label}
              </button>
            ))}
          </div>
        </ListTools>
      )}
      {notes.length === 0 && <p className="planner-empty">{records.length ? "tidak ada catatan yang cocok" : "belum ada catatan"}</p>}
      <ul className="nt-note-list">
        {notes.map((record) => {
          const Icon = labelIcons[record.data.label] ?? NotebookPen;
          return (
            <li key={record.id}>
              <button type="button" className="nt-note" data-label={record.data.label} disabled={readOnly} onClick={() => setEditing({ id: record.id, note: record.data })}>
                <span className="nt-label">
                  <Icon aria-hidden="true" size={13} />
                  {noteLabels.find((l) => l.id === record.data.label)?.label ?? "Catatan"}
                  <Heart aria-hidden="true" size={11} />
                </span>
                {record.data.title && <strong>{record.data.title}</strong>}
                {record.data.body && <span className="nt-note-body">{record.data.body}</span>}
                {isShared && <Author name={nameOf(record.createdBy)} />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="nt-notes-art" aria-hidden="true">
        <img src={plannerArt.idle} alt="" />
        <img src={plannerArt.doll} alt="" />
      </div>

      {editing && (
        <PlannerDialog
          title={editing.id ? "Ubah catatan" : "Catatan baru"}
          onClose={() => setEditing(null)}
          onSubmit={save}
          onDelete={
            editing.id
              ? () => {
                  removeRecord(editing.id!, "Catatan dihapus");
                  setEditing(null);
                }
              : undefined
          }
        >
          <fieldset className="cal-colors">
            <legend>Label</legend>
            {noteLabels.map((option) => (
              <label key={option.id}>
                <input type="radio" name="note-label" checked={editing.note.label === option.id} onChange={() => setEditing({ ...editing, note: { ...editing.note, label: option.id } })} />
                <span className="nt-label-choice" data-label={option.id}>
                  {option.label}
                </span>
              </label>
            ))}
          </fieldset>
          <label>
            Judul
            <input autoFocus value={editing.note.title} onChange={(e) => setEditing({ ...editing, note: { ...editing.note, title: e.target.value } })} />
          </label>
          <label>
            Isi
            <textarea className="nt-dialog-body" rows={6} value={editing.note.body} onChange={(e) => setEditing({ ...editing, note: { ...editing.note, body: e.target.value } })} />
          </label>
        </PlannerDialog>
      )}
    </article>
  );
}
