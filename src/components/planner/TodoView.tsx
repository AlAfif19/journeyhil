import { Check, Pencil, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatShortDate, type JakartaNow } from "../../lib/jakartaTime";
import { matchesQuery } from "../../lib/listSearch";
import { sortTodos, type TodoEntry, type TodoSort } from "../../lib/plannerLogic";
import { ListTools } from "./ListTools";
import { PlannerDialog } from "./PlannerDialog";
import { Author, plannerArt, PrintHead } from "./printables";
import { plannerStore, usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";

type Filter = "semua" | "belum" | "selesai" | "hari ini" | "terlambat";
type Editing = { id: string; entry: TodoEntry };

export function TodoView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<TodoEntry>("todo");
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<Filter>("belum");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TodoSort>("tenggat");
  const { readOnly, isShared, nameOf } = useSpaceView();

  const doneCount = records.filter((r) => r.data.done).length;
  const keep = (entry: TodoEntry) => {
    if (filter === "belum" || filter === "selesai") return (filter === "selesai") === entry.done;
    if (filter === "hari ini") return !entry.done && entry.due === now.date;
    if (filter === "terlambat") return !entry.done && Boolean(entry.due) && entry.due < now.date;
    return true;
  };
  const shown = sortTodos(records, sort).filter((r) => keep(r.data) && matchesQuery(query, r.data.text));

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

      <ListTools
        query={query}
        onQuery={setQuery}
        placeholder="cari tugas…"
        sort={sort}
        onSort={setSort}
        sorts={[
          { id: "tenggat", label: "Tenggat terdekat" },
          { id: "terbaru", label: "Terbaru ditambah" },
          { id: "terlama", label: "Terlama ditambah" },
          { id: "az", label: "A–Z" },
        ]}
        shown={shown.length}
        total={records.length}
      >
        <div className="planner-chips" role="group" aria-label="Saring tugas">
          {(["belum", "selesai", "semua", "hari ini", "terlambat"] as Filter[]).map((value) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {value}
            </button>
          ))}
        </div>
      </ListTools>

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
        <p className="planner-empty">{query ? `tidak ada tugas yang cocok dengan “${query}”` : filter === "belum" ? "semua beres, hebat! ♥" : "tidak ada tugas di sini"}</p>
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
