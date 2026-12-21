import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import {
  calendarCategories,
  categoryById,
  firstHour,
  lastHour,
  layoutDay,
  plusHour,
  type CalendarCategory,
  type CalendarEvent,
} from "../../lib/calendarLogic";
import { addMonths, addYears, covers, endDateOf, isBar, monthGrid, rowSegments, sortRange } from "../../lib/calendarRange";
import { addDays, type JakartaNow } from "../../lib/jakartaTime";
import { weekDates, weekDays, type ScheduleEntry } from "../../lib/plannerLogic";
import type { PlannerRecord } from "../../lib/plannerStore";
import { PlannerDialog } from "./PlannerDialog";
import { usePlannerRecords, useSpaceView } from "./plannerHooks";
import { addRecord, removeRecord, saveRecord } from "./plannerToast";
import { plannerArt } from "./printables";
import { useRangeDrag, type Pick, type Selection } from "./useRangeDrag";
import "./calendar.css";

type Zoom = "minggu" | "bulan" | "tahun";
type Editing = { id?: string; entry: CalendarEvent };
type Timed = { id: string; title: string; start: string; end: string; category: CalendarCategory; fromSchedule: boolean; by?: string };

const zoomKey = "journeyhil:calendar-zoom";
const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
const monthName = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const asDate = (date: string) => new Date(`${date}T00:00:00Z`);
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const maxLanes = 3;

function initialZoom(): Zoom {
  const saved = window.localStorage.getItem(zoomKey);
  return saved === "bulan" || saved === "tahun" ? saved : "minggu";
}

function isSelected(selection: Selection | null, date: string) {
  if (!selection) return false;
  const [from, to] = sortRange(selection.from.date, selection.to.date);
  return from <= date && date <= to;
}

export function CalendarView({ now }: { now: JakartaNow }) {
  const events = usePlannerRecords<CalendarEvent>("calendar");
  const classes = usePlannerRecords<ScheduleEntry>("schedule");
  const { readOnly, isShared, nameOf } = useSpaceView();
  const [zoom, setZoomState] = useState<Zoom>(initialZoom);
  const [anchor, setAnchor] = useState(now.date);
  const [editing, setEditing] = useState<Editing | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  function setZoom(next: Zoom, at = anchor) {
    setZoomState(next);
    setAnchor(at);
    window.localStorage.setItem(zoomKey, next);
  }

  function blank(patch: Partial<CalendarEvent>): CalendarEvent {
    return { date: now.date, endDate: now.date, allDay: false, start: "09:00", end: "10:00", title: "", category: "pribadi", createdAt: new Date().toISOString(), ...patch };
  }

  /** A finished drag or tap: a range of days becomes an all-day event, a stretch of one hour column a timed one. */
  function picked(from: Pick, to: Pick, dragged: boolean) {
    const [first, last] = sortRange(from.date, to.date);
    if (readOnly) {
      // Someone else's planner can be browsed but not written in.
      if (zoom === "tahun" && !dragged) setZoom("bulan", from.date);
      return;
    }
    if (zoom === "tahun" && !dragged) {
      setZoom("bulan", from.date);
      return;
    }
    if (first !== last) {
      setEditing({ entry: blank({ date: first, endDate: last, allDay: true }) });
      return;
    }
    if (from.minutes !== undefined && to.minutes !== undefined) {
      const start = Math.min(from.minutes, to.minutes);
      const end = Math.max(from.minutes, to.minutes) + 30;
      setEditing({ entry: blank({ date: first, endDate: first, start: toTime(start), end: toTime(dragged ? end : start + 60) }) });
      return;
    }
    setEditing({ entry: blank({ date: first, endDate: first, allDay: zoom !== "minggu" }) });
  }

  const drag = useRangeDrag(picked, !readOnly || zoom === "tahun");

  function open(record: PlannerRecord<CalendarEvent>) {
    if (!readOnly) setEditing({ id: record.id, entry: { ...record.data, endDate: endDateOf(record.data) } });
  }

  function shift(direction: 1 | -1) {
    if (zoom === "minggu") setAnchor(addDays(anchor, 7 * direction));
    else if (zoom === "bulan") setAnchor(addMonths(anchor, direction));
    else setAnchor(addYears(anchor, direction));
  }

  const week = weekDates(anchor);
  const title =
    zoom === "tahun"
      ? anchor.slice(0, 4)
      : zoom === "bulan"
        ? monthYear.format(asDate(anchor))
        : `${dayMonth.format(asDate(week[0]))} – ${dayMonth.format(asDate(week[6]))} ${week[6].slice(0, 4)}`;
  const showsToday = zoom === "minggu" ? week.includes(now.date) : zoom === "bulan" ? anchor.slice(0, 7) === now.date.slice(0, 7) : anchor.slice(0, 4) === now.date.slice(0, 4);

  // On a phone the week scrolls sideways: start at today's column.
  useEffect(() => {
    const box = scrollRef.current;
    const today = box?.querySelector<HTMLElement>('.cal-day-head[data-today="true"]');
    if (box && today && box.scrollWidth > box.clientWidth) box.scrollLeft = today.offsetLeft - 48;
  }, [anchor, zoom]);

  function save() {
    if (!editing || !editing.entry.title.trim()) return;
    const [date, endDate] = sortRange(editing.entry.date, editing.entry.endDate || editing.entry.date);
    const entry = { ...editing.entry, title: editing.entry.title.trim(), date, endDate };
    if (!entry.allDay && date === endDate && entry.end <= entry.start) entry.end = plusHour(entry.start);
    if (editing.id) saveRecord("calendar", entry, editing.id, "Kegiatan diperbarui");
    else addRecord("calendar", entry, date === endDate ? "Kegiatan ditambahkan" : "Kegiatan beberapa hari ditambahkan");
    setEditing(null);
  }

  const update = (patch: Partial<CalendarEvent>) => setEditing((current) => current && { ...current, entry: { ...current.entry, ...patch } });

  const author = (record: PlannerRecord<CalendarEvent>) => (isShared ? ` · ✎ ${nameOf(record.createdBy)}` : "");

  return (
    <section className="planner-sheet cal-sheet" aria-labelledby="cal-title">
      <header className="cal-head">
        <span className="cal-flower" aria-hidden="true" />
        <h2 id="cal-title">kuromi</h2>
        <img src={plannerArt.idle} alt="" aria-hidden="true" />
      </header>

      <div className="cal-nav">
        <div className="cal-zoom" role="group" aria-label="Tampilan kalender">
          {(["minggu", "bulan", "tahun"] as Zoom[]).map((z) => (
            <button key={z} type="button" aria-pressed={zoom === z} onClick={() => setZoom(z)}>
              {z}
            </button>
          ))}
        </div>
        <div className="cal-step">
          <button type="button" className="planner-icon-button" aria-label="Sebelumnya" onClick={() => shift(-1)}>
            <ChevronLeft aria-hidden="true" size={18} />
          </button>
          <strong aria-live="polite">{title}</strong>
          <button type="button" className="planner-icon-button" aria-label="Berikutnya" onClick={() => shift(1)}>
            <ChevronRight aria-hidden="true" size={18} />
          </button>
          {!showsToday && (
            <button type="button" className="planner-button planner-button-quiet" onClick={() => setAnchor(now.date)}>
              Hari ini
            </button>
          )}
        </div>
        <button
          type="button"
          hidden={readOnly}
          className="planner-button cal-add"
          aria-label="Tambah kegiatan"
          onClick={() => setEditing({ entry: blank({}) })}
        >
          +
        </button>
      </div>
      {!readOnly && <p className="cal-tip">Tarik di kalender untuk memilih tanggal dari–sampai. Di HP, tahan sebentar lalu tarik.</p>}

      {zoom === "minggu" && (
        <WeekView
          week={week}
          now={now}
          events={events}
          classes={classes}
          selection={drag.selection}
          onPointerDown={drag.onPointerDown}
          scrollRef={scrollRef}
          onOpen={open}
          author={author}
        />
      )}
      {zoom === "bulan" && (
        <MonthView anchor={anchor} now={now} events={events} classes={classes} selection={drag.selection} onPointerDown={drag.onPointerDown} onOpen={open} author={author} />
      )}
      {zoom === "tahun" && (
        <YearView anchor={anchor} now={now} events={events} classes={classes} selection={drag.selection} onPointerDown={drag.onPointerDown} onMonth={(month) => setZoom("bulan", month)} />
      )}

      <div className="cal-legend">
        <h3>color code</h3>
        <p className="cal-key">
          <span className="cal-key-band" /> beberapa hari (garis di tampilan tahun)
          <span className="cal-key-dot" /> kegiatan sehari
          <span className="cal-key-ring" /> kelas dari Jadwal
        </p>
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
            <input required autoFocus value={editing.entry.title} placeholder="mis. KKN, rapat DPM" onChange={(e) => update({ title: e.target.value })} />
          </label>
          <label className="planner-check-label">
            <input type="checkbox" checked={Boolean(editing.entry.allDay)} onChange={(e) => update({ allDay: e.target.checked })} />
            Seharian (tanpa jam)
          </label>
          <div className="planner-row">
            <label>
              Dari tanggal
              <input type="date" required value={editing.entry.date} onChange={(e) => update({ date: e.target.value || editing.entry.date })} />
            </label>
            <label>
              Sampai tanggal
              <input
                type="date"
                required
                value={editing.entry.endDate || editing.entry.date}
                min={editing.entry.date}
                onChange={(e) => update({ endDate: e.target.value || editing.entry.date })}
              />
            </label>
          </div>
          {!editing.entry.allDay && (
            <div className="planner-row">
              <label>
                Jam mulai
                <input type="time" required value={editing.entry.start} onChange={(e) => update({ start: e.target.value })} />
              </label>
              <label>
                Jam selesai
                <input type="time" required value={editing.entry.end} onChange={(e) => update({ end: e.target.value })} />
              </label>
            </div>
          )}
          <fieldset className="cal-colors">
            <legend>Warna</legend>
            {calendarCategories.map((category) => (
              <label key={category.id}>
                <input type="radio" name="cal-category" checked={editing.entry.category === category.id} onChange={() => update({ category: category.id })} />
                <span style={{ background: category.color, color: category.ink }}>{category.label}</span>
              </label>
            ))}
          </fieldset>
        </PlannerDialog>
      )}
    </section>
  );
}

type Shared = {
  now: JakartaNow;
  events: PlannerRecord<CalendarEvent>[];
  selection: Selection | null;
  onPointerDown: ReturnType<typeof useRangeDrag>["onPointerDown"];
};

function Bars({ days, events, onOpen, author }: { days: string[]; events: PlannerRecord<CalendarEvent>[]; onOpen: (r: PlannerRecord<CalendarEvent>) => void; author: (r: PlannerRecord<CalendarEvent>) => string }) {
  const byId = new Map(events.map((r) => [r.id, r]));
  const segments = rowSegments(
    events.map((r) => ({ id: r.id, date: r.data.date, endDate: r.data.endDate })),
    days,
  );
  const hidden = new Map<number, number>();
  return (
    <>
      {segments.map((segment) => {
        const record = byId.get(segment.id)!;
        if (segment.lane >= maxLanes) {
          for (let col = segment.from; col <= segment.to; col += 1) hidden.set(col, (hidden.get(col) ?? 0) + 1);
          return null;
        }
        const category = categoryById[record.data.category] ?? categoryById.lainnya;
        const timed = !isBar(record.data);
        return (
          <button
            key={segment.id}
            type="button"
            className="cal-bar"
            data-before={segment.continuesBefore}
            data-after={segment.continuesAfter}
            title={`${record.data.title}${author(record)}`}
            style={{ gridColumn: `${segment.from + 1} / ${segment.to + 2}`, gridRow: segment.lane + 1, background: category.color, color: category.ink }}
            onClick={() => onOpen(record)}
          >
            {timed && <span>{record.data.start}</span>}
            {record.data.title}
          </button>
        );
      })}
      {[...hidden].map(([col, count]) => (
        <span key={`more-${col}`} className="cal-more" style={{ gridColumn: col + 1, gridRow: maxLanes + 1 }}>
          +{count} lagi
        </span>
      ))}
    </>
  );
}

function WeekView({
  week,
  now,
  events,
  classes,
  selection,
  onPointerDown,
  scrollRef,
  onOpen,
  author,
}: Shared & {
  week: string[];
  classes: PlannerRecord<ScheduleEntry>[];
  scrollRef: React.RefObject<HTMLDivElement>;
  onOpen: (r: PlannerRecord<CalendarEvent>) => void;
  author: (r: PlannerRecord<CalendarEvent>) => string;
}) {
  const bars = events.filter((r) => isBar(r.data) && r.data.date <= week[6] && endDateOf(r.data) >= week[0]);
  const lanes = Math.min(maxLanes + 1, Math.max(1, ...rowSegments(bars.map((r) => ({ id: r.id, date: r.data.date, endDate: r.data.endDate })), week).map((s) => s.lane + 1)));

  return (
    <div className="cal-scroll" ref={scrollRef}>
      <div className="cal-grid" style={{ "--hours": hours.length, "--lanes": lanes } as CSSProperties} onPointerDown={onPointerDown}>
        <div className="cal-corner">GMT+07</div>
        {week.map((date, index) => (
          <div key={date} className="cal-day-head" data-today={date === now.date}>
            <span>{weekDays[index]}</span>
            <strong>{Number(date.slice(8))}</strong>
          </div>
        ))}

        <div className="cal-allday-label">sehari / lebih</div>
        <div className="cal-allday">
          {week.map((date, index) => (
            <span key={date} className="cal-allday-cell" data-date={date} data-selected={isSelected(selection, date)} style={{ gridColumn: index + 1 }} />
          ))}
          <Bars days={week} events={bars} onOpen={onOpen} author={author} />
        </div>

        <div className="cal-hours" aria-hidden="true">
          {hours.map((hour) => (
            <span key={hour}>{hour === 12 ? "12 PM" : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}</span>
          ))}
        </div>

        {week.map((date, index) => {
          const timed: Timed[] = [
            ...classes
              .filter((r) => typeof r.data.day === "number" && r.data.day === index)
              .map((r) => ({ id: `jadwal-${r.id}`, title: r.data.subject, start: r.data.start, end: r.data.end, category: "kuliah" as const, fromSchedule: true })),
            ...events
              .filter((r) => !isBar(r.data) && r.data.date === date)
              .map((r) => ({ id: r.id, title: r.data.title, start: r.data.start, end: r.data.end, category: r.data.category, fromSchedule: false, by: r.createdBy })),
          ];
          const placed = new Map(layoutDay(timed).map((p) => [p.id, p]));
          const pickingHere = selection && selection.from.date === date && selection.to.date === date && selection.from.minutes !== undefined;
          return (
            <div key={date} className="cal-day" data-date={date} data-timed="true" data-today={date === now.date} data-selected={isSelected(selection, date) && !pickingHere}>
              {date === now.date && <span className="cal-now" style={{ top: `${((now.minutes - firstHour * 60) / ((lastHour - firstHour) * 60)) * 100}%` }} />}
              {pickingHere && (
                <span
                  className="cal-picking"
                  style={{
                    top: `${((Math.min(selection.from.minutes!, selection.to.minutes!) - firstHour * 60) / ((lastHour - firstHour) * 60)) * 100}%`,
                    height: `${((Math.abs(selection.to.minutes! - selection.from.minutes!) + 30) / ((lastHour - firstHour) * 60)) * 100}%`,
                  }}
                />
              )}
              {timed.map((block) => {
                const spot = placed.get(block.id);
                if (!spot) return null;
                const category = categoryById[block.category] ?? categoryById.lainnya;
                const record = events.find((r) => r.id === block.id);
                return (
                  <button
                    key={block.id}
                    type="button"
                    className="cal-event"
                    data-from-schedule={block.fromSchedule}
                    title={block.fromSchedule ? "Dari jadwal kuliah; ubah di tab Jadwal" : record ? `${block.title}${author(record)}` : undefined}
                    style={{
                      top: `${spot.top}%`,
                      height: `${spot.height}%`,
                      left: `${(spot.lane / spot.lanes) * 100}%`,
                      width: `${100 / spot.lanes}%`,
                      background: category.color,
                      color: category.ink,
                    }}
                    onClick={() => record && onOpen(record)}
                  >
                    <strong>{block.title}</strong>
                    <span>
                      {block.start} – {block.end}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const classColor = { kuliah: "#2b1e3d", asisten: "#f49ac2", lainnya: "#a38fbe" } as const;
const monthLanes = 4;

type MonthItem = {
  id: string;
  date: string;
  endDate: string;
  title: string;
  time?: string;
  color: string;
  ink: string;
  kind: "bar" | "chip" | "class";
  record?: PlannerRecord<CalendarEvent>;
};

/** Weekly classes from the Jadwal tab that fall on `date`. */
function classesOn(classes: PlannerRecord<ScheduleEntry>[], weekday: number) {
  return classes.filter((r) => typeof r.data.day === "number" && r.data.day === weekday);
}

function MonthView({
  anchor,
  now,
  events,
  classes,
  selection,
  onPointerDown,
  onOpen,
  author,
}: Shared & {
  anchor: string;
  classes: PlannerRecord<ScheduleEntry>[];
  onOpen: (r: PlannerRecord<CalendarEvent>) => void;
  author: (r: PlannerRecord<CalendarEvent>) => string;
}) {
  const weeks = monthGrid(anchor);
  const month = anchor.slice(0, 7);

  return (
    <div className="cal-month" onPointerDown={onPointerDown}>
      {weekDays.map((day) => (
        <span key={day} className="cal-month-head">
          {day}
        </span>
      ))}
      {weeks.map((days) => {
        // Long events first so their bars sit on top, then each day's items by time.
        const items: MonthItem[] = [
          ...events
            .filter((r) => r.data.date <= days[6] && endDateOf(r.data) >= days[0])
            .map((r) => {
              const category = categoryById[r.data.category] ?? categoryById.lainnya;
              const bar = isBar(r.data);
              return {
                id: r.id,
                date: r.data.date,
                endDate: endDateOf(r.data),
                title: r.data.title,
                time: bar ? undefined : r.data.start,
                color: category.color,
                ink: category.ink,
                kind: bar ? ("bar" as const) : ("chip" as const),
                record: r,
              };
            }),
          ...days.flatMap((date, index) =>
            classesOn(classes, index).map((r) => ({
              id: `kelas-${r.id}-${date}`,
              date,
              endDate: date,
              title: r.data.subject,
              time: r.data.start,
              color: classColor[r.data.type] ?? classColor.kuliah,
              ink: "#2b1e3d",
              kind: "class" as const,
            })),
          ),
        ].sort((a, b) => {
          if ((a.kind === "bar") !== (b.kind === "bar")) return a.kind === "bar" ? -1 : 1;
          return a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");
        });
        const byId = new Map(items.map((item) => [item.id, item]));
        const segments = rowSegments(items, days);
        const hidden = new Map<number, number>();

        return (
          <div key={days[0]} className="cal-month-week">
            {days.map((date, index) => (
              <span
                key={date}
                className="cal-month-cell"
                data-date={date}
                data-other={date.slice(0, 7) !== month}
                data-today={date === now.date}
                data-selected={isSelected(selection, date)}
                style={{ gridColumn: index + 1 }}
              >
                <b>{Number(date.slice(8))}</b>
              </span>
            ))}
            <div className="cal-month-bars">
              {segments.map((segment) => {
                const item = byId.get(segment.id)!;
                if (segment.lane >= monthLanes) {
                  for (let col = segment.from; col <= segment.to; col += 1) hidden.set(col, (hidden.get(col) ?? 0) + 1);
                  return null;
                }
                const place = { gridColumn: `${segment.from + 1} / ${segment.to + 2}`, gridRow: segment.lane + 1 };
                const label = `${item.time ? `${item.time} ` : ""}${item.title}`;
                if (item.kind === "bar") {
                  return (
                    <button
                      key={segment.id}
                      type="button"
                      className="cal-bar"
                      data-before={segment.continuesBefore}
                      data-after={segment.continuesAfter}
                      title={`${item.title}${item.record ? author(item.record) : ""}`}
                      style={{ ...place, background: item.color, color: item.ink }}
                      onClick={() => item.record && onOpen(item.record)}
                    >
                      {item.title}
                    </button>
                  );
                }
                return (
                  <button
                    key={segment.id}
                    type="button"
                    className="cal-chip"
                    data-kind={item.kind}
                    title={item.kind === "class" ? `${label} (dari Jadwal)` : `${label}${item.record ? author(item.record) : ""}`}
                    style={{ ...place, "--dot": item.color } as CSSProperties}
                    onClick={() => item.record && onOpen(item.record)}
                  >
                    {item.time && <span>{item.time}</span>}
                    {item.title}
                  </button>
                );
              })}
              {[...hidden].map(([col, count]) => (
                <span key={`more-${col}`} className="cal-more" style={{ gridColumn: col + 1, gridRow: monthLanes + 1 }}>
                  +{count} lagi
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function YearView({
  anchor,
  now,
  events,
  classes,
  selection,
  onPointerDown,
  onMonth,
}: Shared & { anchor: string; classes: PlannerRecord<ScheduleEntry>[]; onMonth: (month: string) => void }) {
  const year = anchor.slice(0, 4);
  const longEvents = events.filter((r) => isBar(r.data));
  return (
    <div className="cal-year" onPointerDown={onPointerDown}>
      {Array.from({ length: 12 }, (_, m) => {
        const first = `${year}-${String(m + 1).padStart(2, "0")}-01`;
        const days = monthGrid(first).flat();
        return (
          <div key={first} className="cal-mini">
            <button type="button" className="cal-mini-title" onClick={() => onMonth(first)}>
              {monthName.format(asDate(first))}
            </button>
            <div className="cal-mini-grid">
              {weekDays.map((d) => (
                <span key={d} className="cal-mini-head">
                  {d[0]}
                </span>
              ))}
              {days.map((date, index) => {
                const outside = date.slice(0, 7) !== first.slice(0, 7);
                if (outside) return <span key={date} className="cal-mini-day" data-outside="true" />;
                // Longer events are a line under the days they cover; one-day events and classes are dots.
                const lines = longEvents.filter((r) => covers(r.data, date)).slice(0, 2);
                const dots = events.filter((r) => !isBar(r.data) && r.data.date === date);
                const lessons = classesOn(classes, index % 7);
                const titles = [
                  ...lines.map((r) => r.data.title),
                  ...dots.map((r) => `${r.data.start} ${r.data.title}`),
                  ...lessons.map((r) => `${r.data.start} ${r.data.subject} (kelas)`),
                ].join("\n");
                return (
                  <span
                    key={date}
                    className="cal-mini-day"
                    data-date={date}
                    data-today={date === now.date}
                    data-selected={isSelected(selection, date)}
                    title={titles || undefined}
                  >
                    {Number(date.slice(8))}
                    {(dots.length > 0 || lessons.length > 0) && (
                      <span className="cal-dots" aria-hidden="true">
                        {dots.slice(0, 3).map((r) => (
                          <i key={r.id} style={{ background: (categoryById[r.data.category] ?? categoryById.lainnya).color }} />
                        ))}
                        {dots.length === 0 && <i className="cal-dot-class" style={{ borderColor: classColor[lessons[0].data.type] ?? classColor.kuliah }} />}
                      </span>
                    )}
                    {lines.map((r, lane) => {
                      const category = categoryById[r.data.category] ?? categoryById.lainnya;
                      return (
                        <span
                          key={r.id}
                          className="cal-line"
                          data-start={!covers(r.data, addDays(date, -1))}
                          data-end={!covers(r.data, addDays(date, 1))}
                          style={{ background: category.color, bottom: `${1 + lane * 4}px` }}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
