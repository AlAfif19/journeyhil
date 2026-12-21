import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { firstHour, lastHour } from "../../lib/calendarLogic";

export type Pick = { date: string; minutes?: number };
export type Selection = { from: Pick; to: Pick };

const holdMs = 380;
const slop = 10;

/** Finds the day under a point; in the hour grid also the time, rounded to half an hour. */
function pickAt(x: number, y: number): Pick | null {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-date]");
  if (!cell?.dataset.date) return null;
  if (cell.dataset.timed !== "true") return { date: cell.dataset.date };
  const rect = cell.getBoundingClientRect();
  const fraction = Math.min(Math.max((y - rect.top) / rect.height, 0), 0.999);
  const minutes = firstHour * 60 + Math.floor((fraction * (lastHour - firstHour) * 60) / 30) * 30;
  return { date: cell.dataset.date, minutes };
}

/**
 * Drag across days (or down an hour column) to choose a range. A mouse drags straight away; on a
 * touch screen a short hold starts the drag, so a normal swipe still scrolls the page.
 */
export function useRangeDrag(onDone: (from: Pick, to: Pick, dragged: boolean) => void, enabled: boolean) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const cleanup = useRef<() => void>(() => undefined);

  useEffect(() => () => cleanup.current(), []);

  function onPointerDown(event: ReactPointerEvent) {
    if (!enabled || event.button !== 0) return;
    // Taps on an existing event open that event instead.
    if ((event.target as HTMLElement).closest("button")) return;
    const picked = pickAt(event.clientX, event.clientY);
    if (!picked) return;
    const from: Pick = picked;

    const startX = event.clientX;
    const startY = event.clientY;
    let to = from;
    let active = event.pointerType !== "touch";
    let moved = false;

    const blockScroll = (e: TouchEvent) => {
      if (active) e.preventDefault();
    };
    const start = () => {
      active = true;
      navigator.vibrate?.(15);
      setSelection({ from, to });
    };
    const timer = event.pointerType === "touch" ? window.setTimeout(start, holdMs) : 0;
    if (active) setSelection({ from, to });

    const move = (e: PointerEvent) => {
      if (!active) {
        // Moved before the hold finished: it is a scroll, not a drag.
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > slop) finish(false);
        return;
      }
      const pick = pickAt(e.clientX, e.clientY);
      if (!pick) return;
      if (pick.date !== to.date || pick.minutes !== to.minutes) moved = true;
      to = pick;
      setSelection({ from, to });
    };

    const up = () => finish(true);

    function finish(report: boolean) {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("touchmove", blockScroll);
      setSelection(null);
      cleanup.current = () => undefined;
      if (report) done.current(from, to, moved);
    }
    const cancel = () => finish(false);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("touchmove", blockScroll, { passive: false });
    cleanup.current = () => finish(false);
  }

  return { selection, onPointerDown };
}
