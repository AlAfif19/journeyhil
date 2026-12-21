import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

export const plannerArt = {
  happy: "/assets/processed/overlay3d/kuromi-2d-happy.png",
  sit: "/assets/processed/overlay3d/kuromi-2d-sit.png",
  idle: "/assets/processed/overlay3d/kuromi-2d-idle.png",
  play: "/assets/processed/overlay3d/kuromi-2d-play.png",
  sleep: "/assets/processed/overlay3d/kuromi-2d-sleep.png",
  doll: "/assets/processed/game/kuromi-doll.png",
  heart: "/assets/processed/overlay3d/love-aset.png",
  ribbon: "/assets/processed/overlay3d/ribbon-aset.png",
};

/** The lilac title bar with a skull at each end, as on the Kuromi printables. */
export function PrintHead({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="print-head">
      <span className="print-skull" aria-hidden="true" />
      <span>{children}</span>
      <span className="print-skull" aria-hidden="true" />
    </h2>
  );
}

/** "✎ Hilfia" on entries in the shared planner. */
export function Author({ name }: { name: string }) {
  return <span className="planner-author">✎ {name}</span>;
}

/** A fixed id per planner for one-off entries such as the timetable's notes. */
export function fixedIdFor(space: string, salt: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (const char of `${salt}:${space}`) {
    a = Math.imul(a ^ char.charCodeAt(0), 16777619) >>> 0;
    b = Math.imul(b ^ char.charCodeAt(0), 2246822507) >>> 0;
  }
  const hex = (a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0")).repeat(2);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

type FieldProps = {
  value: string;
  onCommit: (value: string) => void;
  label: string;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

/** Typed into freely and saved when the field is left, so each keystroke is not a separate change. */
export function BlurField({ value, onCommit, label, multiline, placeholder, className, disabled }: FieldProps) {
  const [draft, setDraft] = useState(value);
  const focused = useRef(false);

  // Take in changes from the other device, but never while someone is typing here.
  useEffect(() => {
    if (!focused.current) setDraft(value);
  }, [value]);

  const props = {
    "aria-label": label,
    className,
    placeholder,
    disabled,
    value: draft,
    onFocus: () => (focused.current = true),
    onBlur: () => {
      focused.current = false;
      if (draft !== value) onCommit(draft);
    },
  };

  return multiline ? (
    <textarea {...props} rows={4} onChange={(e) => setDraft(e.target.value)} />
  ) : (
    <input {...props} onChange={(e) => setDraft(e.target.value)} />
  );
}
