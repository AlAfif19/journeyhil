import { X } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { birthdayGift } from "../data/birthday";
import { BirthdaySurprise, MixedText, PixelHeart } from "./BirthdaySurprise";
import { Confetti } from "./Confetti";
import "./birthday.css";

type Phase = "closed" | "opening" | "open";

// Match the birthday-unwrap and birthday-shrink durations in birthday.css.
const unwrapMs = 1500;
const shrinkMs = 750;
// On a slow connection, open anyway after this long.
const photoWaitMs = 8000;
const sparkCount = 12;

export function BirthdayPopup() {
  const [isOpen, setIsOpen] = useState(true);
  const [wasClosed, setWasClosed] = useState(false);

  if (isOpen) {
    return (
      <BirthdayDialog
        isReopened={wasClosed}
        onClosed={() => {
          setIsOpen(false);
          setWasClosed(true);
        }}
      />
    );
  }

  return (
    <button type="button" className="birthday-reopen" aria-label="Buka kado ulang tahun lagi" onClick={() => setIsOpen(true)}>
      <span className="birthday-gift" />
    </button>
  );
}

function BirthdayDialog({ isReopened, onClosed }: { isReopened: boolean; onClosed: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [taps, setTaps] = useState(0);
  const [phase, setPhase] = useState<Phase>("closed");
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
    new Image().src = birthdayGift.envelopeSprite;

    const root = document.documentElement;
    root.classList.add("birthday-lock");
    return () => root.classList.remove("birthday-lock");
  }, []);

  // Timers rather than animationend, so a throttled or skipped animation can never leave the popup stuck.
  useEffect(() => {
    if (phase !== "opening") return;
    let isCurrent = true;
    const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
    const photosReady = Promise.allSettled(
      birthdayGift.photos.map((photo) => {
        const image = new Image();
        image.src = photo.src;
        return image.decode();
      }),
    );
    void Promise.all([wait(unwrapMs), Promise.race([photosReady, wait(photoWaitMs)])]).then(() => {
      if (isCurrent) setPhase("open");
    });
    return () => {
      isCurrent = false;
    };
  }, [phase]);

  useEffect(() => {
    if (!isLeaving) return;
    const timeoutId = window.setTimeout(onClosed, shrinkMs);
    return () => window.clearTimeout(timeoutId);
  }, [isLeaving]);

  useEffect(() => {
    // The gift button is gone at this point, so keep keyboard focus inside the dialog.
    if (phase === "open") dialogRef.current?.focus();
  }, [phase]);

  function tapGift() {
    const next = taps + 1;
    setTaps(next);
    if (next >= birthdayGift.tapsToOpen) setPhase("opening");
  }

  return (
    <dialog
      ref={dialogRef}
      className={`birthday-dialog ${isReopened ? "birthday-grow" : ""} ${isLeaving ? "birthday-leaving" : ""}`}
      lang="id"
      tabIndex={-1}
      aria-label="Kado ulang tahun untuk Hilfia"
      onCancel={(event) => {
        event.preventDefault();
        setIsLeaving(true);
      }}
      onClose={onClosed}
    >
      {phase === "open" ? (
        <BirthdaySurprise onClose={() => setIsLeaving(true)} />
      ) : (
        <div className="birthday-wrapped">
          <p className="birthday-tease">
            <MixedText>ada *kado* _buat kamu_</MixedText>
          </p>
          <button
            type="button"
            className="birthday-gift-button"
            aria-label="Buka kado"
            disabled={phase === "opening"}
            onClick={tapGift}
          >
            <span key={taps} className={`birthday-gift birthday-gift-tap-${taps}`} />
            {taps > 0 && (
              <span key={`sparks-${taps}`} className="birthday-sparks" aria-hidden="true">
                {Array.from({ length: sparkCount }, (_, index) => (
                  <PixelHeart
                    key={index}
                    style={
                      {
                        "--spark-angle": `${(360 / sparkCount) * index}deg`,
                        "--spark-reach": `${130 + taps * 30 + (index % 3) * 22}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </span>
            )}
          </button>
          <div className="birthday-tap-count" aria-hidden="true">
            {Array.from({ length: birthdayGift.tapsToOpen }, (_, index) => (
              <PixelHeart key={index} className={index < taps ? "birthday-tap-done" : ""} />
            ))}
          </div>
          <p className="birthday-hint" data-hidden={phase === "opening"} aria-live="polite">
            <MixedText>{birthdayGift.tapHints[Math.min(taps, birthdayGift.tapHints.length - 1)]}</MixedText>
          </p>
        </div>
      )}
      {phase !== "closed" && <Confetti delayMs={700} />}
      <button type="button" className="birthday-close" aria-label="Tutup kado" onClick={() => setIsLeaving(true)}>
        <X aria-hidden="true" size={20} />
      </button>
    </dialog>
  );
}
