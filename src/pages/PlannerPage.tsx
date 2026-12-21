import { ArrowLeft, BookHeart, CalendarDays, CalendarRange, Gift, ListChecks, Repeat, StickyNote, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { AuthBar } from "../components/planner/AuthBar";
import { CalendarView } from "../components/planner/CalendarView";
import { HabitView } from "../components/planner/HabitView";
import { useJakartaNow, useSession } from "../components/planner/plannerHooks";
import { PlannerToasts } from "../components/planner/plannerToast";
import { ScheduleView } from "../components/planner/ScheduleView";
import { TodoView } from "../components/planner/TodoView";
import { WishlistView } from "../components/planner/WishlistView";
import "../components/planner/planner.css";
import { ThemeShell } from "../components/ThemeShell";

type TabId = "jadwal" | "todo" | "habit" | "wishlist" | "kalender";
type Tab = { id: TabId | string; label: string; icon: LucideIcon; soon?: boolean };

const tabs: Tab[] = [
  { id: "jadwal", label: "Jadwal", icon: CalendarDays },
  { id: "todo", label: "To-do", icon: ListChecks },
  { id: "habit", label: "Habit", icon: Repeat },
  { id: "wishlist", label: "Wishlist", icon: Gift },
  { id: "kalender", label: "Kalender", icon: CalendarRange },
  { id: "jurnal", label: "Jurnal", icon: BookHeart, soon: true },
  { id: "catatan", label: "Catatan", icon: StickyNote, soon: true },
];

const tabKey = "journeyhil:planner-tab";

function initialTab(): TabId {
  const saved = window.localStorage.getItem(tabKey);
  return saved === "todo" || saved === "habit" || saved === "wishlist" || saved === "kalender" ? saved : "jadwal";
}

export default function PlannerPage() {
  const [tab, setTab] = useState<TabId>(initialTab);
  const now = useJakartaNow();
  const email = useSession();

  function choose(id: TabId) {
    setTab(id);
    window.localStorage.setItem(tabKey, id);
  }

  return (
    <ThemeShell theme="magical">
      <main className="planner-page" lang="id">
        <header className="planner-top">
          <a className="planner-back" href="/#about">
            <ArrowLeft aria-hidden="true" size={16} />
            JourneyHil
          </a>
          <h1>
            <img src="/assets/processed/overlay3d/kuromi-2d-happy.png" alt="" aria-hidden="true" />
            <span className="planner-script">Kuromi</span> <span className="planner-pixel">planner</span>
          </h1>
          <AuthBar email={email} />
        </header>

        <div className="planner-panel">
          <nav className="planner-menu" aria-label="Pilih planner">
            {tabs.map(({ id, label, icon: Icon, soon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === tab}
                disabled={soon}
                onClick={() => choose(id as TabId)}
              >
                <Icon aria-hidden="true" size={18} />
                <span>{label}</span>
                {soon && <small>segera</small>}
              </button>
            ))}
          </nav>
          <div className="planner-content">
            {tab === "jadwal" && <ScheduleView now={now} />}
            {tab === "todo" && <TodoView now={now} />}
            {tab === "habit" && <HabitView now={now} />}
            {tab === "wishlist" && <WishlistView now={now} />}
            {tab === "kalender" && <CalendarView now={now} />}
          </div>
        </div>
        <PlannerToasts />
      </main>
    </ThemeShell>
  );
}
