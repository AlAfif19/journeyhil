const minMs = 800;
const maxMs = 2400;

/** A gentle curve: the middle of a long glide is not much faster than its average. */
export function easeInOutSine(progress: number) {
  return (1 - Math.cos(Math.PI * progress)) / 2;
}

export function scrollDuration(distance: number) {
  return Math.min(maxMs, Math.max(minMs, Math.abs(distance) * 0.4));
}

/**
 * Glides to an element. The target is measured again on every frame, because photos that
 * load along the way change the height of the page. Any input from the visitor cancels it.
 */
export function glideTo(target: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    target.scrollIntoView({ block: "start", behavior: "instant" });
    return;
  }

  const startY = window.scrollY;
  const targetY = () =>
    Math.max(0, Math.min(target.getBoundingClientRect().top + window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
  const duration = scrollDuration(targetY() - startY);
  const startTime = performance.now();
  let isCancelled = false;

  const cancelEvents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const cancel = () => {
    isCancelled = true;
    cancelEvents.forEach((name) => window.removeEventListener(name, cancel));
  };
  cancelEvents.forEach((name) => window.addEventListener(name, cancel, { passive: true }));

  function step(now: number) {
    if (isCancelled) return;
    const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
    const eased = easeInOutSine(progress);
    window.scrollTo({ top: startY + (targetY() - startY) * eased, behavior: "instant" });
    if (progress < 1) requestAnimationFrame(step);
    else cancel();
  }

  requestAnimationFrame(step);
}

/** Makes every `#section` link on the page glide instead of jump. */
export function enableSmoothLinks() {
  function onClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!link || !target) return;
    event.preventDefault();
    window.history.pushState(null, "", link.hash);
    glideTo(target);
  }

  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
