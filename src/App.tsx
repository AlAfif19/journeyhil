import { lazy, Suspense, useEffect } from "react";
import { BirthdayGate } from "./components/BirthdayGate";
import { enableSmoothLinks, glideTo } from "./lib/smoothScroll";
import { resolveRoute } from "./lib/routing";
import { NotFound } from "./pages/NotFound";
import { ThemePage } from "./pages/ThemePage";

// The planner and its database code load only when someone opens /planner.
const PlannerPage = lazy(() => import("./pages/PlannerPage"));

export default function App() {
  const route = resolveRoute(window.location.pathname);

  useEffect(() => {
    function scrollToHash() {
      if (!window.location.hash || window.location.hash.includes("=")) return;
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

  if (route.kind === "planner") {
    return (
      <Suspense fallback={<p className="planner-loading">Memuat planner…</p>}>
        <PlannerPage />
      </Suspense>
    );
  }

  if (route.kind === "theme") {
    return (
      <>
        <ThemePage theme={route.theme} />
        <BirthdayGate />
      </>
    );
  }
  return <NotFound />;
}
