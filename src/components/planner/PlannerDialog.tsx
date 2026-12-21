import { X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef } from "react";

type Props = {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  onDelete?: () => void;
  children: ReactNode;
};

export function PlannerDialog({ title, onClose, onSubmit, onDelete, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <dialog ref={ref} className="planner-dialog" onClose={onClose} onCancel={onClose}>
      <form onSubmit={submit}>
        <header>
          <h3>{title}</h3>
          <button type="button" className="planner-icon-button" aria-label="Tutup" onClick={onClose}>
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        <div className="planner-dialog-body">{children}</div>
        <footer>
          {onDelete && (
            <button type="button" className="planner-button planner-button-quiet" onClick={onDelete}>
              Hapus
            </button>
          )}
          <button type="submit" className="planner-button">
            Simpan
          </button>
        </footer>
      </form>
    </dialog>
  );
}
