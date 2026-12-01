import { useRef, useState } from "react";
import { photoFocus, photoStage, photoStats, photoThumb, videoPoster } from "../data/hilfiaCard";
import { galleryItems } from "../data/journey";
import "./hilfia-card.css";

const tabs = [
  { label: "Semua", matches: () => true },
  { label: "Hilfia", matches: (src: string) => src.includes("/profile/") },
  { label: "Momen Bareng", matches: (src: string) => src.includes("/gallery/") },
];

export function GalleryBrowser() {
  const [tabIndex, setTabIndex] = useState(0);
  const [selectedSrc, setSelectedSrc] = useState(galleryItems[0].src);
  const stageRef = useRef<HTMLDivElement>(null);

  const visibleItems = galleryItems.filter((item) => tabs[tabIndex].matches(item.src));
  const selected = galleryItems.find((item) => item.src === selectedSrc) ?? galleryItems[0];
  const stats = photoStats(selected);
  const focus = photoFocus(selected);

  function selectPhoto(src: string) {
    setSelectedSrc(src);
    // On phones the photo sits above the cards, so bring it back into view.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: "start" });
  }

  return (
    <div className="card-panel card-gallery" lang="id">
      <div className="card-stage" ref={stageRef}>
        <img className="card-stage-backdrop" src={photoThumb(selected)} alt="" aria-hidden="true" />
        {selected.kind === "video" ? (
          <video
            key={selected.src}
            className="card-stage-photo"
            src={selected.src}
            poster={videoPoster(selected)}
            aria-label={selected.alt}
            controls
            loop
            playsInline
            preload="none"
          />
        ) : (
          <img
            key={selected.src}
            className="card-stage-photo"
            data-lifted={focus !== undefined}
            src={photoStage(selected)}
            alt={selected.alt}
            loading="lazy"
            decoding="async"
            style={{
              backgroundImage: `url("${photoThumb(selected)}")`,
              ...(focus !== undefined && { objectPosition: `50% ${focus}%`, backgroundPosition: `50% ${focus}%` }),
            }}
          />
        )}
        <div className="card-stage-info" aria-live="polite">
          <h3>{selected.caption}</h3>
          <p>
            Cute Power Tertinggi <strong>{stats.cutePower}</strong>
          </p>
        </div>
      </div>
      <div className="card-picker">
        <div className="card-tabs">
          {tabs.map((tab, index) => (
            <button type="button" key={tab.label} aria-pressed={index === tabIndex} onClick={() => setTabIndex(index)}>
              {tab.label}
            </button>
          ))}
        </div>
        <ul className="card-grid" aria-label="Pilih foto">
          {visibleItems.map((item) => {
            const itemStats = photoStats(item);
            return (
              <li key={item.src}>
                <button type="button" aria-pressed={item.src === selected.src} onClick={() => selectPhoto(item.src)}>
                  <img
                    src={photoThumb(item)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: `50% ${photoFocus(item) ?? 28}%` }}
                  />
                  <strong>{item.caption}</strong>
                  <span>
                    Cute Power <b>{itemStats.cutePower}</b>
                  </span>
                  <span>
                    Dilihatin <b>{itemStats.viewed}x</b>
                  </span>
                  <span>
                    Gemas Rate <b>{itemStats.cuteRate}%</b>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
