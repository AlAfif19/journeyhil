import { MapPin, Plus } from "lucide-react";
import { useState } from "react";
import type { JakartaNow } from "../../lib/jakartaTime";
import { isOngoing, scheduleDays, scheduleForDay, type ClassType, type ScheduleEntry } from "../../lib/plannerLogic";
import { PlannerDialog } from "./PlannerDialog";
import { plannerStore, usePlannerRecords, useSpaceView } from "./plannerHooks";
import { Author, BlurField, fixedIdFor, plannerArt } from "./printables";
import { addRecord, notify, removeRecord, saveRecord } from "./plannerToast";

const typeLabels: Record<ClassType, string> = { kuliah: "Kuliah", asisten: "Asisten lab", lainnya: "Lainnya" };

type Editing = { id?: string; entry: ScheduleEntry };

/** Name, semester, notes and reminders: one entry per planner with a fixed id, next to the classes. */
type ScheduleInfo = { info: true; nama: string; semester: string; tahun: string; catatan: string; ingat: string[] };
const emptyInfo: ScheduleInfo = { info: true, nama: "", semester: "", tahun: "", catatan: "", ingat: ["", "", "", ""] };

export function ScheduleView({ now }: { now: JakartaNow }) {
  const records = usePlannerRecords<ScheduleEntry>("schedule");
  const firstDay = now.weekday;
  const [shownDay, setShownDay] = useState(firstDay);
  const [editing, setEditing] = useState<Editing | null>(null);
  const { readOnly, isShared, nameOf, editedByOther } = useSpaceView("schedule");
  const infoId = fixedIdFor(plannerStore.space, "jadwal-info");
  const infoRecord = records.find((record) => record.id === infoId);
  const info: ScheduleInfo = { ...emptyInfo, ...(infoRecord?.data as unknown as Partial<ScheduleInfo>) };

  function saveInfo(patch: Partial<ScheduleInfo>) {
    plannerStore.put("schedule", { ...info, ...patch }, infoId);
    notify("Catatan jadwal disimpan");
  }

  function save() {
    if (!editing || !editing.entry.subject.trim()) return;
    const entry = { ...editing.entry, subject: editing.entry.subject.trim(), room: editing.entry.room.trim() };
    if (entry.end <= entry.start) entry.end = entry.start;
    if (editing.id) saveRecord("schedule", entry, editing.id, "Jadwal diperbarui");
    else addRecord("schedule", entry, `Jadwal ${scheduleDays[entry.day]} ditambahkan`);
    setEditing(null);
  }

  const update = (patch: Partial<ScheduleEntry>) => setEditing((current) => current && { ...current, entry: { ...current.entry, ...patch } });

  return (
    <section className="planner-sheet" aria-labelledby="schedule-title">
      <header className="jadwal-head">
        <div className="jadwal-hello" aria-hidden="true">
          <img src={plannerArt.happy} alt="" />
          <span>Kamu pasti bisa!</span>
        </div>
        <div className="jadwal-title">
          <h2 id="schedule-title">
            Jadwal
            <br />
            Kuliah
          </h2>
          <p>♥ Semangat hari ini, raih masa depan yang cerah! ♥</p>
        </div>
        <div className="jadwal-info">
          <img className="jadwal-bow" src={plannerArt.ribbon} alt="" aria-hidden="true" />
          {(
            [
              ["nama", "Nama"],
              ["semester", "Semester"],
              ["tahun", "Tahun ajaran"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <span aria-hidden="true">:</span>
              <BlurField label={label} value={info[key]} disabled={readOnly} onCommit={(value) => saveInfo({ [key]: value })} />
            </label>
          ))}
          {infoRecord && editedByOther(infoRecord) && <p className="planner-edited">terakhir diubah {nameOf(editedByOther(infoRecord)!)}</p>}
        </div>
      </header>

      <div className="schedule-tabs" role="tablist" aria-label="Pilih hari">
        {scheduleDays.map((name, day) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={day === shownDay}
            data-today={day === now.weekday}
            onClick={() => setShownDay(day)}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>

      <div className="schedule-grid">
        {scheduleDays.map((name, day) => {
          const entries = scheduleForDay(records, day);
          return (
            <div className="schedule-col" key={name} data-today={day === now.weekday} data-shown={day === shownDay}>
              <h3>
                {name}
                {day === now.weekday && <span>hari ini</span>}
              </h3>
              <ul>
                {entries.map((record) => {
                  const ongoing = isOngoing(record.data, now.weekday, now.minutes);
                  return (
                    <li key={record.id}>
                      <button
                        type="button"
                        className="schedule-card"
                        data-type={record.data.type}
                        data-now={ongoing}
                        onClick={() => !readOnly && setEditing({ id: record.id, entry: record.data })}
                      >
                        <span className="schedule-time">
                          {record.data.start}–{record.data.end}
                          {ongoing && <em>sekarang</em>}
                        </span>
                        <strong>{record.data.subject}</strong>
                        {record.data.room && (
                          <span className="schedule-room">
                            <MapPin aria-hidden="true" size={12} />
                            {record.data.room}
                          </span>
                        )}
                        {isShared && <Author name={nameOf(record.createdBy)} />}
                        {editedByOther(record) && <span className="planner-edited">diubah {nameOf(editedByOther(record)!)}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {entries.length === 0 && <p className="planner-empty">kosong, waktunya istirahat</p>}
              {!readOnly && (
              <button
                type="button"
                className="planner-add"
                onClick={() => setEditing({ entry: { day, start: "07:30", end: "09:10", subject: "", room: "", type: "kuliah" } })}
              >
                <Plus aria-hidden="true" size={15} />
                tambah
              </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="jadwal-bottom">
        <img className="jadwal-corner" src={plannerArt.sit} alt="" aria-hidden="true" loading="lazy" />
        <div className="jadwal-box">
          <h3>Catatan</h3>
          <BlurField label="Catatan" multiline disabled={readOnly} value={info.catatan} onCommit={(value) => saveInfo({ catatan: value })} />
        </div>
        <div className="jadwal-box">
          <h3>Jangan lupa!</h3>
          <ul>
            {info.ingat.map((line, index) => (
              <li key={index}>
                <BlurField
                  label={`Jangan lupa ${index + 1}`}
                  disabled={readOnly}
                  value={line}
                  onCommit={(value) => saveInfo({ ingat: info.ingat.map((old, i) => (i === index ? value : old)) })}
                />
              </li>
            ))}
          </ul>
        </div>
        <img className="jadwal-corner" src={plannerArt.sleep} alt="" aria-hidden="true" loading="lazy" />
      </div>

      <ul className="schedule-legend" aria-label="Keterangan warna">
        {(Object.keys(typeLabels) as ClassType[]).map((type) => (
          <li key={type} data-type={type}>
            {typeLabels[type]}
          </li>
        ))}
      </ul>

      {editing && (
        <PlannerDialog
          title={editing.id ? "Ubah jadwal" : `Jadwal ${scheduleDays[editing.entry.day]}`}
          onClose={() => setEditing(null)}
          onSubmit={save}
          onDelete={
            editing.id
              ? () => {
                  removeRecord(editing.id!, "Jadwal dihapus");
                  setEditing(null);
                }
              : undefined
          }
        >
          <label>
            Mata kuliah / kegiatan
            <input required autoFocus value={editing.entry.subject} onChange={(e) => update({ subject: e.target.value })} />
          </label>
          <div className="planner-row">
            <label>
              Mulai
              <input type="time" required value={editing.entry.start} onChange={(e) => update({ start: e.target.value })} />
            </label>
            <label>
              Selesai
              <input type="time" required value={editing.entry.end} onChange={(e) => update({ end: e.target.value })} />
            </label>
          </div>
          <div className="planner-row">
            <label>
              Hari
              <select value={editing.entry.day} onChange={(e) => update({ day: Number(e.target.value) })}>
                {scheduleDays.map((name, day) => (
                  <option key={name} value={day}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Jenis
              <select value={editing.entry.type} onChange={(e) => update({ type: e.target.value as ClassType })}>
                {(Object.keys(typeLabels) as ClassType[]).map((type) => (
                  <option key={type} value={type}>
                    {typeLabels[type]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Ruang
            <input value={editing.entry.room} placeholder="mis. Lab Lingkungan" onChange={(e) => update({ room: e.target.value })} />
          </label>
        </PlannerDialog>
      )}
    </section>
  );
}
