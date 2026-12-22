import { Check, Undo2, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { PlannerKind } from "../../lib/plannerStore";
import { plannerStore } from "./plannerHooks";

type Toast = { id: number; message: string; undo?: () => void };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function dismiss(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

/** Shows a short message; with `undo`, it stays longer and offers to take the change back. */
export function notify(message: string, undo?: () => void) {
  const id = nextId++;
  // One at a time: the newest replaces the last.
  toasts = [{ id, message, undo }];
  emit();
  window.setTimeout(() => dismiss(id), undo ? 6_000 : 3_000);
}

export function addRecord<T>(kind: PlannerKind, data: T, message: string) {
  if (!plannerStore.canWriteKind(kind)) return;
  plannerStore.put(kind, data);
  notify(message);
}

export function saveRecord<T>(kind: PlannerKind, data: T, id: string, message: string) {
  if (!plannerStore.canWriteKind(kind)) return;
  plannerStore.put(kind, data, id);
  notify(message);
}

export function removeRecord(id: string, message: string) {
  const before = plannerStore.get(id);
  if (!before || !plannerStore.canWriteKind(before.kind)) return;
  plannerStore.remove(id);
  notify(message, before ? () => plannerStore.put(before.kind, before.data, id) : undefined);
}

export function PlannerToasts() {
  const shown = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
  );

  return (
    <div className="planner-toasts" role="status" aria-live="polite">
      {shown.map((toast) => (
        <div className="planner-toast" key={toast.id}>
          <Check aria-hidden="true" size={16} />
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                dismiss(toast.id);
                notify("Dikembalikan");
              }}
            >
              <Undo2 aria-hidden="true" size={15} />
              Batalkan
            </button>
          )}
          <button type="button" className="planner-toast-close" aria-label="Tutup notifikasi" onClick={() => dismiss(toast.id)}>
            <X aria-hidden="true" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
