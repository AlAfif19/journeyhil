import { useEffect, useState } from "react";
import { birthdayGift } from "../data/birthday";
import { isBirthdayUnlocked, msUntilUnlock } from "../lib/birthdayGate";
import { BirthdayPopup } from "./BirthdayPopup";

/** The images the closed gift and the first reveal need, fetched before anything else on the page. */
export const birthdayFirstImages = [birthdayGift.sprite, ...birthdayGift.photos.map((photo) => photo.src)];

function preloadFirstImages() {
  for (const href of birthdayFirstImages) {
    if (document.head.querySelector(`link[rel="preload"][href="${href}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.setAttribute("fetchpriority", "high");
    document.head.append(link);
  }
}

/** Keeps the gift hidden until the birthday, then opens it on its own, even on a page left open overnight. */
export function BirthdayGate() {
  const [isUnlocked, setIsUnlocked] = useState(() => {
    const unlocked = isBirthdayUnlocked(Date.now(), window.location.search);
    if (unlocked) preloadFirstImages();
    return unlocked;
  });

  useEffect(() => {
    if (isUnlocked) return;
    let timeoutId = 0;
    const check = () => {
      if (isBirthdayUnlocked(Date.now())) {
        preloadFirstImages();
        setIsUnlocked(true);
        return;
      }
      timeoutId = window.setTimeout(check, msUntilUnlock(Date.now()) + 250);
    };
    // A sleeping laptop pauses timers, so check again whenever the page comes back into view.
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    timeoutId = window.setTimeout(check, msUntilUnlock(Date.now()) + 250);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isUnlocked]);

  return isUnlocked ? <BirthdayPopup /> : null;
}
