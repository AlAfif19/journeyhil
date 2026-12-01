import { X } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { birthdayGift } from "../data/birthday";
import "./birthday.css";

type Phase = "closed" | "opening" | "open";

const heartCount = 16;
// Match the birthday-unwrap and birthday-fade-out durations in birthday.css.
const unwrapMs = 1600;
const fadeOutMs = 350;
// On a slow connection, open anyway after this long.
const photoWaitMs = 8000;

export function BirthdayPopup() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [isLeaving, setIsLeaving] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
  }, []);

  useEffect(() => {
    if (isDismissed) return;
    const root = document.documentElement;
    root.classList.add("birthday-lock");
    return () => root.classList.remove("birthday-lock");
  }, [isDismissed]);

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
    const timeoutId = window.setTimeout(() => setIsDismissed(true), fadeOutMs);
    return () => window.clearTimeout(timeoutId);
  }, [isLeaving]);

  useEffect(() => {
    // The gift button is gone at this point, so keep keyboard focus inside the dialog.
    if (phase === "open") dialogRef.current?.focus();
  }, [phase]);

  if (isDismissed) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`birthday-dialog ${isLeaving ? "birthday-leaving" : ""}`}
      lang="id"
      tabIndex={-1}
      aria-label="Kado ulang tahun untuk Hilfia"
      onCancel={(event) => {
        event.preventDefault();
        setIsLeaving(true);
      }}
      onClose={() => setIsDismissed(true)}
    >
      {phase === "open" ? (
        <BirthdaySurprise onClose={() => setIsLeaving(true)} />
      ) : (
        <div className="birthday-wrapped">
          <p className="birthday-tease">ada kado buat kamu</p>
          <button
            type="button"
            className="birthday-gift-button"
            aria-label="Buka kado"
            disabled={phase === "opening"}
            onClick={() => setPhase("opening")}
          >
            <span
              className={`birthday-gift ${phase === "opening" ? "birthday-gift-opening" : "birthday-gift-idle"}`}
            />
          </button>
          <p className="birthday-hint" data-hidden={phase === "opening"}>
            pencet kadonya
          </p>
        </div>
      )}
      <button type="button" className="birthday-close" aria-label="Tutup kado" onClick={() => setIsLeaving(true)}>
        <X aria-hidden="true" size={20} />
      </button>
    </dialog>
  );
}

export function BirthdaySurprise({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="birthday-hearts" aria-hidden="true">
        {Array.from({ length: heartCount }, (_, index) => (
          <svg
            key={index}
            viewBox="0 0 7 6"
            shapeRendering="crispEdges"
            style={
              {
                left: `${(index * 37 + 4) % 100}%`,
                width: `${14 + (index % 3) * 7}px`,
                animationDelay: `${-((index * 1.7) % 11)}s`,
                animationDuration: `${9 + (index % 4) * 1.5}s`,
              } as CSSProperties
            }
          >
            <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" fill="currentColor" />
          </svg>
        ))}
      </div>
      <div className="birthday-surprise">
        <span className="birthday-gift birthday-gift-opened" aria-hidden="true" />
        <h2>{birthdayGift.title}</h2>
        <p className="birthday-subtitle">{birthdayGift.subtitle}</p>
        <div className="birthday-photos">
          {birthdayGift.photos.map((photo) => (
            <figure key={photo.src}>
              <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.position }} decoding="async" />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
        <div className="birthday-letter">
          {birthdayGift.letter.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="birthday-signature">{birthdayGift.signature}</p>
          <button type="button" className="birthday-continue" onClick={onClose}>
            Lanjut lihat ceritanya
          </button>
        </div>
      </div>
    </>
  );
}
