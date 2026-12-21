import { ChevronLeft, ChevronRight, Flame, Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { streak, toggleCheck, weekDates, weekDays, type HabitEntry } from "../../lib/plannerLogic";
import { PlannerDialog } from "./PlannerDialog";
import { Author, plannerArt, PrintHead } from "./printables";
import { plannerStore, usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";

type Editing = { id: string; entry: HabitEntry };

export function HabitView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<HabitEntry>("habit");
  const [name, setName] = useState("");
  const [weekOf, setWeekOf] = useState(now.date);
  const [editing, setEditing] = useState<Editing | null>(null);
  const { readOnly, isShared, nameOf } = useSpaceView();
  const dates = weekDates(weekOf);
  const sorted = [...records].sort((a, b) => a.data.createdAt.localeCompare(b.data.createdAt));

  function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    addRecord<HabitEntry>("habit", { name: name.trim(), checks: [], createdAt: new Date().toISOString() }, "Habit ditambahkan");
    setName("");
  }

  function saveEdit() {
    if (!editing || !editing.entry.name.trim()) return;
    saveRecord("habit", { ...editing.entry, name: editing.entry.name.trim() }, editing.id, "Habit diperbarui");
    setEditing(null);
  }

  return (
    <section className="planner-sheet print-sheet habit-sheet" aria-labelledby="habit-title">
      <PrintHead id="habit-title">Habit tracker</PrintHead>
      <div className="print-sub">
        <p>sedikit-sedikit, lama-lama jadi kebiasaan</p>
      </div>

      <div className="habit-week">
        <button type="button" className="planner-icon-button" aria-label="Minggu sebelumnya" onClick={() => setWeekOf(addDays(weekOf, -7))}>
          <ChevronLeft aria-hidden="true" size={18} />
        </button>
        <span>
          {formatShortDate(dates[0])} – {formatShortDate(dates[6])}
        </span>
        <button
          type="button"
          className="planner-icon-button"
          aria-label="Minggu berikutnya"
          disabled={dates.includes(now.date)}
          onClick={() => setWeekOf(addDays(weekOf, 7))}
        >
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </div>

      <div className="habit-table" role="table" aria-label="Habit minggu ini">
        <div className="habit-row habit-head" role="row">
          <span role="columnheader">Habit</span>
          {dates.map((date, index) => (
            <span role="columnheader" key={date} data-today={date === now.date}>
              {weekDays[index]}
            </span>
          ))}
          <span role="columnheader" aria-label="Beruntun">
            <Flame aria-hidden="true" size={15} />
          </span>
        </div>
        {sorted.map((record) => (
          <div className="habit-row" role="row" key={record.id}>
            <span role="rowheader" className="habit-name">
              {record.data.name}
              {isShared && <Author name={nameOf(record.createdBy)} />}
              <button
                type="button"
                className="planner-icon-button"
                hidden={readOnly}
                aria-label={`Ubah habit ${record.data.name}`}
                onClick={() => setEditing({ id: record.id, entry: record.data })}
              >
                <Pencil aria-hidden="true" size={14} />
              </button>
            </span>
            {dates.map((date, index) => {
              const done = record.data.checks.includes(date);
              return (
                <span role="cell" key={date}>
                  <button
                    type="button"
                    className="habit-dot"
                    aria-pressed={done}
                    aria-label={`${record.data.name}, ${weekDays[index]} ${formatShortDate(date)}`}
                    data-today={date === now.date}
                    disabled={readOnly || date > now.date}
                    onClick={() => plannerStore.put("habit", toggleCheck(record.data, date), record.id)}
                  />
                </span>
              );
            })}
            <span role="cell" className="habit-streak">
              {streak(record.data, now.date)}
            </span>
          </div>
        ))}
      </div>
      {sorted.length === 0 && <p className="planner-empty">tambahkan habit pertama, misalnya minum air 8 gelas</p>}

      {!readOnly && (
      <form className="todo-add" onSubmit={add}>
        <input aria-label="Habit baru" placeholder="habit baru…" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="planner-button" aria-label="Tambah habit">
          <Plus aria-hidden="true" size={18} />
        </button>
      </form>
      )}
      <div className="print-corners" aria-hidden="true">
        <img src={plannerArt.sit} alt="" loading="lazy" />
        <img src={plannerArt.doll} alt="" loading="lazy" />
      </div>

      {editing && (
        <PlannerDialog
          title="Ubah habit"
          onClose={() => setEditing(null)}
          onSubmit={saveEdit}
          onDelete={() => {
            removeRecord(editing.id, "Habit dihapus");
            setEditing(null);
          }}
        >
          <label>
            Nama habit
            <input
              required
              autoFocus
              value={editing.entry.name}
              onChange={(e) => setEditing({ ...editing, entry: { ...editing.entry, name: e.target.value } })}
            />
          </label>
          <p className="planner-dialog-note">Centang hari-harinya tetap tersimpan.</p>
        </PlannerDialog>
      )}
    </section>
  );
}
