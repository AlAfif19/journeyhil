import { useEffect } from "react";
import { BirthdayPopup } from "./components/BirthdayPopup";
import { enableSmoothLinks, glideTo } from "./lib/smoothScroll";
import { resolveRoute } from "./lib/routing";
import { NotFound } from "./pages/NotFound";
import { ThemePage } from "./pages/ThemePage";

export default function App() {
  const route = resolveRoute(window.location.pathname);

  useEffect(() => {
    function scrollToHash() {
      if (!window.location.hash) return;
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) glideTo(target);
    }

    const timeoutId = window.setTimeout(scrollToHash, 60);
    window.addEventListener("hashchange", scrollToHash);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  useEffect(() => enableSmoothLinks(), []);

  if (route.kind === "theme") {
    return (
      <>
        <ThemePage theme={route.theme} />
        <BirthdayPopup />
      </>
    );
  }
  return <NotFound />;
}
