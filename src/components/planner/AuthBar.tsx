import { Cloud, CloudOff, HardDrive, KeyRound, LogIn, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { useSyncState } from "./plannerHooks";
import { notify } from "./plannerToast";

type SendState = { kind: "idle" | "sending" | "sent" | "error"; message?: string };
type Method = "password" | "link";

const minPassword = 8;

export function AuthBar({ email }: { email: string | null }) {
  const { status, pending } = useSyncState();
  const [isOpen, setIsOpen] = useState(false);
  const [method, setMethod] = useState<Method>("password");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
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

  async function signIn(event: FormEvent) {
    event.preventDefault();
    const target = address.trim().toLowerCase();
    setSend({ kind: "sending" });

    if (method === "password") {
      const { error } = await client.auth.signInWithPassword({ email: target, password });
      if (!error) {
        setPassword("");
        setIsOpen(false);
        setSend({ kind: "idle" });
        notify("Berhasil masuk");
        return;
      }
      setSend({
        kind: "error",
        message:
          error.status === 429
            ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
            : "Email atau password salah. Belum punya password? Masuk sekali lewat link email, lalu tekan “Atur password”.",
      });
      return;
    }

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
      setSend({
        kind: "error",
        message: "Batas email login sedang habis (sekitar 2 email per jam). Coba lagi nanti, atau masuk dengan password.",
      });
    } else {
      setSend({ kind: "error", message: "Link belum terkirim. Cek koneksi lalu coba lagi." });
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    if (password.length < minPassword) return;
    setSend({ kind: "sending" });
    const { error } = await client.auth.updateUser({ password });
    if (error) {
      setSend({ kind: "error", message: "Password belum tersimpan. Coba password lain atau periksa koneksi." });
      return;
    }
    setPassword("");
    setIsOpen(false);
    setSend({ kind: "idle" });
    notify("Password tersimpan. Perangkat lain bisa masuk dengan password ini.");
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
        <button type="button" className="planner-button planner-button-quiet" aria-expanded={isOpen} onClick={() => setIsOpen((v) => !v)}>
          <KeyRound aria-hidden="true" size={15} />
          Atur password
        </button>
        <button type="button" className="planner-button planner-button-quiet" onClick={() => void client.auth.signOut()}>
          <LogOut aria-hidden="true" size={15} />
          Keluar
        </button>
        {isOpen && (
          <form className="planner-login" onSubmit={savePassword}>
            <p>Buat password untuk {email}, supaya perangkat lain bisa masuk tanpa menunggu email.</p>
            <label>
              Password baru
              <input
                type="password"
                required
                minLength={minPassword}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button type="submit" className="planner-button" disabled={send.kind === "sending" || password.length < minPassword}>
              {send.kind === "sending" ? "Menyimpan…" : "Simpan password"}
            </button>
            {password.length > 0 && password.length < minPassword && <p className="planner-hint">Minimal {minPassword} karakter.</p>}
            {send.kind === "error" && <p className="planner-error">{send.message}</p>}
          </form>
        )}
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
        <form className="planner-login" onSubmit={signIn}>
          <div className="planner-login-tabs" role="tablist" aria-label="Cara masuk">
            {(
              [
                ["password", "Password"],
                ["link", "Link email"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={method === id}
                onClick={() => {
                  setMethod(id);
                  setSend({ kind: "idle" });
                }}
              >
                {label}
              </button>
            ))}
          </div>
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
              {method === "password" ? (
                <label>
                  Password
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
              ) : (
                <p className="planner-hint">Untuk masuk pertama kali. Supabase hanya mengirim sekitar 2 email login per jam.</p>
              )}
              <button type="submit" className="planner-button" disabled={send.kind === "sending"}>
                {send.kind === "sending" ? "Memproses…" : method === "password" ? "Masuk" : "Kirim link masuk"}
              </button>
              {send.kind === "error" && <p className="planner-error">{send.message}</p>}
            </>
          )}
        </form>
      )}
    </div>
  );
}
