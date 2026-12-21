import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties, MouseEvent } from "react";
import { useEffect, useRef, useState } from "react";
import {
  calendarCategories,
  categoryById,
  firstHour,
  hourAt,
  lastHour,
  layoutDay,
  plusHour,
  type CalendarCategory,
  type CalendarEvent,
} from "../../lib/calendarLogic";
import { addDays, type JakartaNow } from "../../lib/jakartaTime";
import { weekDates, weekDays, type ScheduleEntry } from "../../lib/plannerLogic";
import { PlannerDialog } from "./PlannerDialog";
import { usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";
import { plannerArt } from "./printables";
import "./calendar.css";

type Editing = { id?: string; entry: CalendarEvent };
type Block = { id: string; title: string; start: string; end: string; category: CalendarCategory; fromSchedule: boolean; by?: string };

const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
const monthDay = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export function CalendarView({ now }: { now: JakartaNow }) {
  const events = usePlannerRecords<CalendarEvent>("calendar");
  const classes = usePlannerRecords<ScheduleEntry>("schedule");
  const [weekOf, setWeekOf] = useState(now.date);
  const [editing, setEditing] = useState<Editing | null>(null);
  const { readOnly, isShared, nameOf } = useSpaceView();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dates = weekDates(weekOf);

  // On a phone the week scrolls sideways: start at today's column.
  useEffect(() => {
    const box = scrollRef.current;
    const today = box?.querySelector<HTMLElement>('[data-today="true"]');
    if (box && today && box.scrollWidth > box.clientWidth) box.scrollLeft = today.offsetLeft - 48;
  }, [weekOf]);

  function blocksFor(date: string, index: number): Block[] {
    const own = events
      .filter((r) => r.data.date === date)
      .map((r) => ({ id: r.id, title: r.data.title, start: r.data.start, end: r.data.end, category: r.data.category, fromSchedule: false, by: r.createdBy }));
    // Classes from the Jadwal tab repeat every week, Monday to Saturday.
    const weekly = classes
      .filter((r) => typeof r.data.day === "number" && r.data.day === index)
      .map((r) => ({ id: `jadwal-${r.id}`, title: r.data.subject, start: r.data.start, end: r.data.end, category: "kuliah" as const, fromSchedule: true }));
    return [...weekly, ...own];
  }

  function openNew(date: string, event: MouseEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || readOnly) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const start = hourAt((event.clientY - rect.top) / rect.height);
    setEditing({ entry: { date, start, end: plusHour(start), title: "", category: "pribadi", createdAt: new Date().toISOString() } });
  }

  function save() {
    if (!editing || !editing.entry.title.trim()) return;
    const entry = { ...editing.entry, title: editing.entry.title.trim() };
    if (entry.end <= entry.start) entry.end = plusHour(entry.start);
    if (editing.id) saveRecord("calendar", entry, editing.id, "Kegiatan diperbarui");
    else addRecord("calendar", entry, "Kegiatan ditambahkan");
    setEditing(null);
  }

  const update = (patch: Partial<CalendarEvent>) => setEditing((current) => current && { ...current, entry: { ...current.entry, ...patch } });

  return (
    <section className="planner-sheet cal-sheet" aria-labelledby="cal-title">
      <header className="cal-head">
        <span className="cal-flower" aria-hidden="true" />
        <h2 id="cal-title">kuromi</h2>
        <img src={plannerArt.idle} alt="" aria-hidden="true" />
      </header>

      <div className="cal-nav">
        <button type="button" className="planner-icon-button" aria-label="Minggu sebelumnya" onClick={() => setWeekOf(addDays(weekOf, -7))}>
          <ChevronLeft aria-hidden="true" size={18} />
        </button>
        <strong>{monthDay.format(new Date(`${dates[0]}T00:00:00Z`))}</strong>
        <button type="button" className="planner-icon-button" aria-label="Minggu berikutnya" onClick={() => setWeekOf(addDays(weekOf, 7))}>
          <ChevronRight aria-hidden="true" size={18} />
        </button>
        {!dates.includes(now.date) && (
          <button type="button" className="planner-button planner-button-quiet" onClick={() => setWeekOf(now.date)}>
            Hari ini
          </button>
        )}
        <button
          type="button"
          hidden={readOnly}
          className="planner-button cal-add"
          aria-label="Tambah kegiatan"
          onClick={() =>
            setEditing({ entry: { date: dates.includes(now.date) ? now.date : dates[0], start: "09:00", end: "10:00", title: "", category: "pribadi", createdAt: new Date().toISOString() } })
          }
        >
          +
        </button>
      </div>

      <div className="cal-scroll" ref={scrollRef}>
        <div className="cal-grid" style={{ "--hours": hours.length } as CSSProperties}>
          <div className="cal-corner">GMT+07</div>
          {dates.map((date, index) => (
            <div key={date} className="cal-day-head" data-today={date === now.date}>
              <span>{weekDays[index]}</span>
              <strong>{Number(date.slice(8))}</strong>
            </div>
          ))}

          <div className="cal-hours" aria-hidden="true">
            {hours.map((hour) => (
              <span key={hour}>{hour === 12 ? "12 PM" : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}</span>
            ))}
          </div>

          {dates.map((date, index) => {
            const blocks = blocksFor(date, index);
            const placed = new Map(layoutDay(blocks).map((p) => [p.id, p]));
            return (
              <div
                key={date}
                className="cal-day"
                data-today={date === now.date}
                role="group"
                aria-label={`${weekDays[index]} ${Number(date.slice(8))}`}
                onClick={(event) => openNew(date, event)}
              >
                {date === now.date && (
                  <span className="cal-now" style={{ top: `${((now.minutes - firstHour * 60) / ((lastHour - firstHour) * 60)) * 100}%` }} />
                )}
                {blocks.map((block) => {
                  const spot = placed.get(block.id);
                  if (!spot) return null;
                  const category = categoryById[block.category] ?? categoryById.lainnya;
                  return (
                    <button
                      key={block.id}
                      type="button"
                      className="cal-event"
                      data-from-schedule={block.fromSchedule}
                      title={block.fromSchedule ? "Dari jadwal kuliah; ubah di tab Jadwal" : isShared ? `Ditulis ${nameOf(block.by)}` : undefined}
                      style={{
                        top: `${spot.top}%`,
                        height: `${spot.height}%`,
                        left: `${(spot.lane / spot.lanes) * 100}%`,
                        width: `${100 / spot.lanes}%`,
                        background: category.color,
                        color: category.ink,
                      }}
                      onClick={() => {
                        if (block.fromSchedule || readOnly) return;
                        const record = events.find((r) => r.id === block.id);
                        if (record) setEditing({ id: record.id, entry: record.data });
                      }}
                    >
                      <strong>{block.title}</strong>
                      <span>
                        {block.start} – {block.end}
                      </span>
                      {isShared && !block.fromSchedule && <em className="cal-by">✎ {nameOf(block.by)}</em>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="cal-legend">
        <h3>color code</h3>
        <ul>
          {calendarCategories.map((category) => (
            <li key={category.id}>
              <span className="cal-star" style={{ color: category.color }} aria-hidden="true">
                ✱
              </span>
              {category.label}
            </li>
          ))}
        </ul>
        <img src={plannerArt.sit} alt="" aria-hidden="true" loading="lazy" />
      </div>

      {editing && (
        <PlannerDialog
          title={editing.id ? "Ubah kegiatan" : "Kegiatan baru"}
          onClose={() => setEditing(null)}
          onSubmit={save}
          onDelete={
            editing.id
              ? () => {
                  removeRecord(editing.id!, "Kegiatan dihapus");
                  setEditing(null);
                }
              : undefined
          }
        >
          <label>
            Kegiatan
            <input required autoFocus value={editing.entry.title} placeholder="mis. rapat DPM" onChange={(e) => update({ title: e.target.value })} />
          </label>
          <label>
            Tanggal
            <input type="date" required value={editing.entry.date} onChange={(e) => update({ date: e.target.value || editing.entry.date })} />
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
          <fieldset className="cal-colors">
            <legend>Warna</legend>
            {calendarCategories.map((category) => (
              <label key={category.id}>
                <input
                  type="radio"
                  name="cal-category"
                  checked={editing.entry.category === category.id}
                  onChange={() => update({ category: category.id })}
                />
                <span style={{ background: category.color, color: category.ink }}>{category.label}</span>
              </label>
            ))}
          </fieldset>
        </PlannerDialog>
      )}
    </section>
  );
}
