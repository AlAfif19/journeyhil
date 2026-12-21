import { Cloud, CloudOff, HardDrive, LogIn, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { useSyncState } from "./plannerHooks";

type SendState = { kind: "idle" | "sending" | "sent" | "error"; message?: string };

export function AuthBar({ email }: { email: string | null }) {
  const { status, pending } = useSyncState();
  const [isOpen, setIsOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [send, setSend] = useState<SendState>({ kind: "idle" });

  if (!supabase) {
    return (
      <p className="planner-status">
        <HardDrive aria-hidden="true" size={15} />
        tersimpan di perangkat ini
      </p>
    );
  }
  const client = supabase;

  async function requestLink(event: FormEvent) {
    event.preventDefault();
    const target = address.trim().toLowerCase();
    setSend({ kind: "sending" });
    const { error } = await client.auth.signInWithOtp({
      email: target,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/planner` },
    });
    if (!error) {
      setSend({ kind: "sent", message: target });
      return;
    }
    const text = error.message.toLowerCase();
    if (text.includes("signup") || text.includes("not found") || text.includes("not allowed")) {
      setSend({ kind: "error", message: "Email ini belum terdaftar di planner." });
    } else if (error.status === 429 || text.includes("rate")) {
      setSend({ kind: "error", message: "Terlalu sering minta link. Tunggu sebentar lalu coba lagi." });
    } else {
      setSend({ kind: "error", message: "Link belum terkirim. Cek koneksi lalu coba lagi." });
    }
  }

  if (email) {
    const label =
      status === "synced"
        ? "tersinkron"
        : status === "syncing"
          ? "menyinkron…"
          : status === "denied"
            ? "akun ini tidak punya akses"
            : `offline, ${pending} menunggu`;
    const Icon = status === "synced" ? Cloud : status === "syncing" ? RefreshCw : status === "denied" ? ShieldAlert : CloudOff;
    return (
      <div className="planner-auth">
        <p className="planner-status" data-status={status} title={email} aria-live="polite">
          <Icon aria-hidden="true" size={15} />
          {label}
        </p>
        <button type="button" className="planner-button planner-button-quiet" onClick={() => void client.auth.signOut()}>
          <LogOut aria-hidden="true" size={15} />
          Keluar
        </button>
      </div>
    );
  }

  return (
    <div className="planner-auth">
      <p className="planner-status">
        <HardDrive aria-hidden="true" size={15} />
        {pending > 0 ? `${pending} perubahan di perangkat ini` : "tersimpan di perangkat ini"}
      </p>
      <button type="button" className="planner-button" aria-expanded={isOpen} onClick={() => setIsOpen((v) => !v)}>
        <LogIn aria-hidden="true" size={15} />
        Masuk untuk sinkron
      </button>
      {isOpen && (
        <form className="planner-login" onSubmit={requestLink}>
          {send.kind === "sent" ? (
            <p>
              Link masuk sudah dikirim ke <strong>{send.message}</strong>. Buka emailnya di perangkat ini, lalu ketuk linknya.
            </p>
          ) : (
            <>
              <label>
                Email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="nama@gmail.com"
                />
              </label>
              <button type="submit" className="planner-button" disabled={send.kind === "sending"}>
                {send.kind === "sending" ? "Mengirim…" : "Kirim link masuk"}
              </button>
              {send.kind === "error" && <p className="planner-error">{send.message}</p>}
            </>
          )}
        </form>
      )}
    </div>
  );
}
