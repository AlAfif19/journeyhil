import { Check, Pencil, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { sortTodos, type TodoEntry } from "../../lib/plannerLogic";
import { PlannerDialog } from "./PlannerDialog";
import { Author, plannerArt, PrintHead } from "./printables";
import { plannerStore, usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";

type Filter = "semua" | "belum" | "selesai";
type Editing = { id: string; entry: TodoEntry };

export function TodoView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<TodoEntry>("todo");
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<Filter>("belum");
  const [editing, setEditing] = useState<Editing | null>(null);
  const { readOnly, isShared, nameOf } = useSpaceView();

  const sorted = sortTodos(records);
  const doneCount = records.filter((r) => r.data.done).length;
  const shown = sorted.filter((r) => filter === "semua" || (filter === "selesai") === r.data.done);

  function add(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    addRecord<TodoEntry>("todo", { text: text.trim(), done: false, due, createdAt: new Date().toISOString() }, "Tugas ditambahkan");
    setText("");
    setDue("");
    if (filter === "selesai") setFilter("belum");
  }

  function saveEdit() {
    if (!editing || !editing.entry.text.trim()) return;
    saveRecord("todo", { ...editing.entry, text: editing.entry.text.trim() }, editing.id, "Tugas diperbarui");
    setEditing(null);
  }

  return (
    <section className="planner-sheet print-sheet todo-sheet" aria-labelledby="todo-title">
      <PrintHead id="todo-title">To-do list</PrintHead>
      <div className="print-sub">
        <p>
          {records.length === 0 ? "belum ada tugas, santai dulu" : `${doneCount} dari ${records.length} selesai`}
        </p>
        {records.length > 0 && (
          <div className="planner-progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${doneCount / records.length})` }} />
          </div>
        )}
      </div>

      {!readOnly && (
      <form className="todo-add" onSubmit={add}>
        <input aria-label="Tugas baru" placeholder="tulis tugas baru…" value={text} onChange={(e) => setText(e.target.value)} />
        <input aria-label="Tenggat" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button type="submit" className="planner-button" aria-label="Tambah tugas">
          <Plus aria-hidden="true" size={18} />
        </button>
      </form>
      )}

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
                disabled={readOnly}
                aria-label={record.data.done ? `Tandai belum: ${record.data.text}` : `Tandai selesai: ${record.data.text}`}
                onClick={() => plannerStore.put("todo", { ...record.data, done: !record.data.done }, record.id)}
              >
                {record.data.done && <Check aria-hidden="true" size={15} strokeWidth={3} />}
              </button>
              <button type="button" className="todo-text" disabled={readOnly} onClick={() => setEditing({ id: record.id, entry: record.data })}>
                {record.data.text}
                {isShared && <Author name={nameOf(record.createdBy)} />}
              </button>
              {record.data.due ? (
                <span className="todo-due" data-late={Boolean(late)} data-today={record.data.due === now.date}>
                  {record.data.due === now.date ? "hari ini" : formatShortDate(record.data.due)}
                </span>
              ) : (
                <span />
              )}
              <span className="planner-item-actions" hidden={readOnly}>
                <button
                  type="button"
                  className="planner-icon-button"
                  aria-label={`Ubah: ${record.data.text}`}
                  onClick={() => setEditing({ id: record.id, entry: record.data })}
                >
                  <Pencil aria-hidden="true" size={15} />
                </button>
                <button
                  type="button"
                  className="planner-icon-button"
                  aria-label={`Hapus: ${record.data.text}`}
                  onClick={() => removeRecord(record.id, "Tugas dihapus")}
                >
                  <X aria-hidden="true" size={16} />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && records.length > 0 && (
        <p className="planner-empty">{filter === "belum" ? "semua beres, hebat! ♥" : "belum ada yang selesai"}</p>
      )}
      <div className="print-lines" aria-hidden="true" />
      <img className="print-peek print-peek-right" src={plannerArt.sit} alt="" aria-hidden="true" loading="lazy" />

      {editing && (
        <PlannerDialog
          title="Ubah tugas"
          onClose={() => setEditing(null)}
          onSubmit={saveEdit}
          onDelete={() => {
            removeRecord(editing.id, "Tugas dihapus");
            setEditing(null);
          }}
        >
          <label>
            Tugas
            <input
              required
              autoFocus
              value={editing.entry.text}
              onChange={(e) => setEditing({ ...editing, entry: { ...editing.entry, text: e.target.value } })}
            />
          </label>
          <label>
            Tenggat
            <input
              type="date"
              value={editing.entry.due}
              onChange={(e) => setEditing({ ...editing, entry: { ...editing.entry, due: e.target.value } })}
            />
          </label>
          <label className="planner-check-label">
            <input
              type="checkbox"
              checked={editing.entry.done}
              onChange={(e) => setEditing({ ...editing, entry: { ...editing.entry, done: e.target.checked } })}
            />
            Sudah selesai
          </label>
        </PlannerDialog>
      )}
    </section>
  );
}
