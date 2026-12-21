import { X } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { birthdayGift } from "../data/birthday";
import { readSharedGameStats } from "../lib/game";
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
const tapVibrations = [[70, 40, 70], [130, 40, 130, 40, 200], [320]];

export function BirthdayPopup({ autoOpen = true }: { autoOpen?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Someone opening a shared Kuromi should see that Kuromi first; the gift waits as its small icon.
  const [isVisible, setIsVisible] = useState(
    () => autoOpen && (typeof window === "undefined" || !readSharedGameStats(window.location.href)),
  );
  const [isLeaving, setIsLeaving] = useState(false);
  const [phase, setPhase] = useState<Phase>("closed");
  const [taps, setTaps] = useState(0);
  // Counts how many times the gift was brought back, so its animations play again.
  const [round, setRound] = useState(0);
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!isVisible) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
    dialog.scrollTop = 0;
    const root = document.documentElement;
    root.classList.add("birthday-lock");
    return () => root.classList.remove("birthday-lock");
  }, [isVisible]);

  useEffect(() => {
    // The envelope is only needed once the gift is open.
    if (isVisible) new Image().src = birthdayGift.envelopeSprite;
  }, [isVisible]);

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
      if (!isCurrent) return;
      setPhase("open");
      setHasOpened(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [phase]);

  useEffect(() => {
    if (!isLeaving) return;
    const timeoutId = window.setTimeout(park, shrinkMs);
    return () => window.clearTimeout(timeoutId);
  }, [isLeaving]);

  useEffect(() => {
    // The gift button is gone at this point, so keep keyboard focus inside the dialog.
    if (phase !== "open" || !dialogRef.current) return;
    dialogRef.current.focus();
    dialogRef.current.scrollTop = 0;
  }, [phase]);

  function tapGift() {
    const next = taps + 1;
    setTaps(next);
    // Phones that can vibrate get the same growing shake.
    navigator.vibrate?.(tapVibrations[next - 1] ?? 0);
    if (next >= birthdayGift.tapsToOpen) setPhase("opening");
  }

  /** Hides the popup but keeps it in the page, because removing it would stop the song. */
  function park() {
    setIsVisible(false);
    setIsLeaving(false);
    setPhase("closed");
    setTaps(0);
  }

  function reopen() {
    setRound((current) => current + 1);
    setIsVisible(true);
  }

  const isOpen = isVisible && phase === "open";
  const dialogState = !isVisible ? "birthday-parked" : isLeaving ? "birthday-leaving" : round > 0 ? "birthday-grow" : "";

  return (
    <>
      <dialog
        ref={dialogRef}
        className={`birthday-dialog ${dialogState}`}
        lang="id"
        tabIndex={-1}
        aria-label="Kado ulang tahun untuk Hilfia"
        onCancel={(event) => {
          event.preventDefault();
          setIsLeaving(true);
        }}
        onClose={park}
      >
        {isVisible && phase !== "open" && (
          <div className="birthday-wrapped" data-taps={taps}>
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
        {(hasOpened || phase === "open") && (
          <div className="birthday-stage" data-hidden={!isOpen}>
            <BirthdaySurprise round={round} isShown={isOpen} onClose={() => setIsLeaving(true)} />
          </div>
        )}
        {isVisible && phase !== "closed" && <Confetti delayMs={700} />}
        <button type="button" className="birthday-close" aria-label="Tutup kado" onClick={() => setIsLeaving(true)}>
          <X aria-hidden="true" size={20} />
        </button>
      </dialog>
      {!isVisible && (
        <button type="button" className="birthday-reopen" aria-label="Buka kado ulang tahun lagi" onClick={reopen}>
          <span className="birthday-gift" />
        </button>
      )}
    </>
  );
}
