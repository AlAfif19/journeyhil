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

type FieldProps = {
  value: string;
  onCommit: (value: string) => void;
  label: string;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
};

/** Typed into freely and saved when the field is left, so each keystroke is not a separate change. */
export function BlurField({ value, onCommit, label, multiline, placeholder, className }: FieldProps) {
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
