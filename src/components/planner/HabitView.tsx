import { ChevronLeft, ChevronRight, Flame, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { streak, toggleCheck, weekDates, weekDays, type HabitEntry } from "../../lib/plannerLogic";
import { plannerStore, usePlannerRecords } from "./plannerHooks";

export function HabitView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<HabitEntry>("habit");
  const [name, setName] = useState("");
  const [weekOf, setWeekOf] = useState(now.date);
  const dates = weekDates(weekOf);
  const sorted = [...records].sort((a, b) => a.data.createdAt.localeCompare(b.data.createdAt));

  function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    plannerStore.put<HabitEntry>("habit", { name: name.trim(), checks: [], createdAt: new Date().toISOString() });
    setName("");
  }

  return (
    <section className="planner-sheet" aria-labelledby="habit-title">
      <header className="planner-sheet-head">
        <h2 id="habit-title">
          <span className="planner-script">Habit</span> <span className="planner-pixel">tracker</span>
        </h2>
        <p>sedikit-sedikit, lama-lama jadi kebiasaan</p>
      </header>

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
              <button
                type="button"
                className="planner-icon-button"
                aria-label={`Hapus habit ${record.data.name}`}
                onClick={() => {
                  if (window.confirm(`Hapus habit "${record.data.name}"?`)) plannerStore.remove(record.id);
                }}
              >
                <X aria-hidden="true" size={14} />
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
                    disabled={date > now.date}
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

      <form className="todo-add" onSubmit={add}>
        <input aria-label="Habit baru" placeholder="habit baru…" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="planner-button" aria-label="Tambah habit">
          <Plus aria-hidden="true" size={18} />
        </button>
      </form>
    </section>
  );
}
