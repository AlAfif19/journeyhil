import { Check, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { sortTodos, type TodoEntry } from "../../lib/plannerLogic";
import { plannerStore, usePlannerRecords } from "./plannerHooks";

type Filter = "semua" | "belum" | "selesai";

export function TodoView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<TodoEntry>("todo");
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<Filter>("belum");

  const sorted = sortTodos(records);
  const doneCount = records.filter((r) => r.data.done).length;
  const shown = sorted.filter((r) => filter === "semua" || (filter === "selesai") === r.data.done);

  function add(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    plannerStore.put<TodoEntry>("todo", { text: text.trim(), done: false, due, createdAt: new Date().toISOString() });
    setText("");
    setDue("");
    if (filter === "selesai") setFilter("belum");
  }

  return (
    <section className="planner-sheet" aria-labelledby="todo-title">
      <header className="planner-sheet-head">
        <h2 id="todo-title">
          <span className="planner-script">To-do</span> <span className="planner-pixel">list</span>
        </h2>
        <p>
          {records.length === 0 ? "belum ada tugas, santai dulu" : `${doneCount} dari ${records.length} selesai`}
        </p>
        {records.length > 0 && (
          <div className="planner-progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${doneCount / records.length})` }} />
          </div>
        )}
      </header>

      <form className="todo-add" onSubmit={add}>
        <input aria-label="Tugas baru" placeholder="tulis tugas baru…" value={text} onChange={(e) => setText(e.target.value)} />
        <input aria-label="Tenggat" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button type="submit" className="planner-button" aria-label="Tambah tugas">
          <Plus aria-hidden="true" size={18} />
        </button>
      </form>

      <div className="planner-chips" role="group" aria-label="Saring tugas">
        {(["belum", "selesai", "semua"] as Filter[]).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {value}
          </button>
        ))}
      </div>

      <ul className="todo-list">
        {shown.map((record) => {
          const late = !record.data.done && record.data.due && record.data.due < now.date;
          return (
            <li key={record.id} data-done={record.data.done}>
              <button
                type="button"
                className="todo-check"
                aria-pressed={record.data.done}
                aria-label={record.data.done ? `Tandai belum: ${record.data.text}` : `Tandai selesai: ${record.data.text}`}
                onClick={() => plannerStore.put("todo", { ...record.data, done: !record.data.done }, record.id)}
              >
                {record.data.done && <Check aria-hidden="true" size={15} strokeWidth={3} />}
              </button>
              <span className="todo-text">{record.data.text}</span>
              {record.data.due && (
                <span className="todo-due" data-late={Boolean(late)} data-today={record.data.due === now.date}>
                  {record.data.due === now.date ? "hari ini" : formatShortDate(record.data.due)}
                </span>
              )}
              <button
                type="button"
                className="planner-icon-button"
                aria-label={`Hapus: ${record.data.text}`}
                onClick={() => plannerStore.remove(record.id)}
              >
                <X aria-hidden="true" size={16} />
              </button>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && records.length > 0 && (
        <p className="planner-empty">{filter === "belum" ? "semua beres, hebat! ♥" : "belum ada yang selesai"}</p>
      )}
    </section>
  );
}
