import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { birthdayGift } from "../data/birthday";
import { parseMixedText } from "../lib/mixedText";

const heartCount = 14;
// Matches birthday-envelope-open in birthday.css.
const envelopeMs = 1700;

export function MixedText({ children }: { children: string }) {
  return (
    <>
      {parseMixedText(children).map((segment, index) =>
        segment.style === "plain" ? (
          segment.text
        ) : (
          <span key={index} className={`birthday-${segment.style}`}>
            {segment.text}
          </span>
        ),
      )}
    </>
  );
}

export function PixelHeart({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 7 6" shapeRendering="crispEdges" style={style} className={className} aria-hidden="true">
      <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" fill="currentColor" />
    </svg>
  );
}

export function BirthdaySurprise({ onClose }: { onClose: () => void }) {
  const [letterPhase, setLetterPhase] = useState<"sealed" | "opening" | "open">("sealed");
  const letterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.dispatchEvent(new Event("birthday:music"));
    for (const src of birthdayGift.paper) new Image().src = src;
  }, []);

  useEffect(() => {
    if (letterPhase !== "opening") return;
    const timeoutId = window.setTimeout(() => setLetterPhase("open"), envelopeMs);
    return () => window.clearTimeout(timeoutId);
  }, [letterPhase]);

  useEffect(() => {
    if (letterPhase !== "open") return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    letterRef.current?.focus({ preventScroll: true });
    letterRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [letterPhase]);

  return (
    <>
      <div className="birthday-hearts" aria-hidden="true">
        {Array.from({ length: heartCount }, (_, index) => (
          <PixelHeart
            key={index}
            style={{
              left: `${(index * 37 + 4) % 100}%`,
              width: `${14 + (index % 3) * 7}px`,
              animationDelay: `${-((index * 1.7) % 11)}s`,
              animationDuration: `${9 + (index % 4) * 1.5}s`,
            }}
          />
        ))}
      </div>
      <div className="birthday-surprise">
        <header className="birthday-header">
          <div className="birthday-headline">
            <span className="birthday-gift birthday-gift-opened" aria-hidden="true" />
            <h2 aria-label={birthdayGift.title}>
              <span aria-hidden="true" className="birthday-title-hbd">
                hbd
              </span>
              <span aria-hidden="true" className="birthday-title-lop">
                lop
              </span>
              <span aria-hidden="true" className="birthday-title-baby">
                baby
              </span>
            </h2>
            <p className="birthday-subtitle">
              <MixedText>{birthdayGift.subtitle}</MixedText>
            </p>
          </div>
          <figure className="birthday-song">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${birthdayGift.song.youtubeId}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${birthdayGift.song.youtubeId}`}
              title={birthdayGift.song.title}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
            <figcaption>
              <MixedText>*lagu* _buat kamu_</MixedText>
            </figcaption>
          </figure>
        </header>

        <div className="birthday-photos">
          {birthdayGift.photos.map((photo) => (
            <figure key={photo.src}>
              <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.position }} />
              <figcaption>
                <MixedText>{photo.caption}</MixedText>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="birthday-mail">
          {letterPhase === "sealed" && (
            <p className="birthday-mail-title">
              <MixedText>ada *surat* _juga_</MixedText>
            </p>
          )}
          <button
            type="button"
            className="birthday-envelope-button"
            aria-label="Buka surat"
            disabled={letterPhase !== "sealed"}
            onClick={() => setLetterPhase("opening")}
          >
            <span className={`birthday-envelope birthday-envelope-${letterPhase}`} />
          </button>
          {letterPhase === "open" ? (
            <div className="birthday-letter-anchor" ref={letterRef} tabIndex={-1}>
              <BirthdayLetter />
            </div>
          ) : (
            <p className="birthday-hint" data-hidden={letterPhase === "opening"}>
              <MixedText>pencet *amplopnya*</MixedText>
            </p>
          )}
        </div>

        <button type="button" className="birthday-continue" onClick={onClose}>
          Lanjut lihat ceritanya
        </button>
      </div>
    </>
  );
}

export function BirthdayLetter() {
  return (
    <article className="birthday-paper" aria-label="Surat ulang tahun">
      <div className="birthday-paper-top" />
      <div className="birthday-paper-body">
        <span className="birthday-paper-bow" />
        <span className="birthday-paper-skull" />
        <div className="birthday-paper-lines">
          <p className="birthday-greeting">
            {birthdayGift.greeting.map((line, index) => (
              <span key={line}>
                {index > 0 && " "}
                <MixedText>{line}</MixedText>
              </span>
            ))}
          </p>
          {birthdayGift.letter.map((paragraph) => (
            <p key={paragraph}>
              <MixedText>{paragraph}</MixedText>
            </p>
          ))}
          <p className="birthday-signature">
            {birthdayGift.signature.map((line, index) => (
              <span key={line}>
                {index > 0 && " "}
                <MixedText>{line}</MixedText>
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="birthday-paper-bottom" />
    </article>
  );
}
