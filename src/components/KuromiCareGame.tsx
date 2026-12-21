import { Bath, Bed, Copy, Gamepad2, Heart, RotateCcw, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { assetPaths, kuromiMoodSprites } from "../data/assets";
import type { ThemeKey } from "../data/journey";
import {
  applyFoodItem,
  applyStationAction,
  foodItems,
  gameStations,
  moodForStats,
  moodLabels,
  readSharedGameStats,
  resolveKuromiSprite,
  sharedGameUrl,
  stateFromStats,
  withoutSharedStats,
  type FoodItemId,

  type GameState,
  type GameStationActionId,
  type GameStationId,
  type GameStats,
} from "../lib/game";
import {
  careFor,
  clearStoredCare,
  freshCare,
  isNewerCare,
  readStoredCare,
  statsAt,
  writeStoredCare,
  type CareSnapshot,
} from "../lib/kuromiCare";
import { startKuromiSync, type KuromiSync } from "../lib/kuromiSync";
import { spotFor, walkDirection, walkDuration, type Point } from "../lib/gameMotion";
import "./kuromi-game.css";

const actionIcon = {
  sleep: Bed,
  bath: Bath,
  play: Gamepad2,
} satisfies Record<GameStationActionId, typeof Sparkles>;

const statLabels: { key: keyof Omit<GameStats, "experience">; label: string }[] = [
  { key: "hunger", label: "Hunger" },
  { key: "energy", label: "Energy" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "happiness", label: "Happiness" },
];

// Every pose stays in the page, so switching never waits for a download.
const poses = [
  ...new Set([
    ...Object.values(kuromiMoodSprites),
    assetPaths.game.kuromiRunLeft,
    assetPaths.game.kuromiRunRight,
  ]),
];

const actMs = 1_350;
const restMs = 1_250;
// How often the falling stats are redrawn.
const tickMs = 30_000;
const compactQuery = "(max-width: 1179px)";

type Walk = { to: Point; ms: number; facing: "left" | "right" | null };

type Activity = Pick<GameState, "activeAction" | "activeStation">;

function getInitialGame() {
  const now = Date.now();
  // A shared link shows Kuromi frozen exactly as she was sent.
  const shared = readSharedGameStats(window.location.href);
  if (shared) return { care: freshCare(now, shared), isShared: true };
  return { care: readStoredCare(window.localStorage, now) ?? freshCare(now), isShared: false };
}

export function KuromiCareGame({ theme }: { theme: ThemeKey }) {
  const [initial] = useState(getInitialGame);
  const [care, setCare] = useState<CareSnapshot>(initial.care);
  const [clock, setClock] = useState(() => Date.now());
  const [activity, setActivity] = useState<Activity>({ activeAction: null, activeStation: null });
  const [isTogether, setIsTogether] = useState(false);
  const careRef = useRef(care);
  const syncRef = useRef<KuromiSync | null>(null);
  // A shared Kuromi stays exactly as it was sent until the visitor starts caring for it.
  const [isShared, setIsShared] = useState(initial.isShared);
  const [phase, setPhase] = useState<"idle" | "walking" | "acting">("idle");
  const [walk, setWalk] = useState<Walk>(() => ({ to: spotFor("home", isCompactScreen()), ms: 0, facing: null }));
  const [target, setTarget] = useState<GameStationId | "home">("home");
  const [feeding, setFeeding] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState("Salin link");
  const stageRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  // Each new action gets a number; an older action stops as soon as it is no longer the latest.
  const runRef = useRef(0);

  const stats = isShared ? care.stats : statsAt(care, clock);
  const state: GameState = { stats, mood: moodForStats(stats), ...activity };

  useEffect(() => {
    if (isShared) return;
    const intervalId = window.setInterval(() => setClock(Date.now()), tickMs);
    return () => window.clearInterval(intervalId);
  }, [isShared]);

  /** Adopts a Kuromi, from this page or from the other device, and saves it here. */
  function adoptCare(next: CareSnapshot) {
    careRef.current = next;
    setCare(next);
    setClock(Date.now());
    writeStoredCare(window.localStorage, next);
  }

  function changeStats(change: (stats: GameStats) => GameStats) {
    const next = careFor(careRef.current, Date.now(), change);
    adoptCare(next);
    syncRef.current?.push(next);
  }

  // Members who signed in on the planner share one Kuromi; everyone else keeps their own.
  useEffect(() => {
    if (isShared) return;
    let cancelled = false;
    void startKuromiSync(
      () => careRef.current,
      (remote) => {
        if (isNewerCare(remote, careRef.current)) adoptCare(remote);
      },
    ).then((sync) => {
      if (cancelled) {
        sync?.stop();
        return;
      }
      syncRef.current = sync;
      setIsTogether(Boolean(sync));
    });
    return () => {
      cancelled = true;
      syncRef.current?.stop();
      syncRef.current = null;
      setIsTogether(false);
    };
  }, [isShared]);

  useEffect(() => {
    const query = window.matchMedia(compactQuery);
    const onChange = () => setWalk({ to: spotFor(target, query.matches), ms: 0, facing: null });
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [target]);

  useEffect(
    () => () => {
      runRef.current += 1;
    },
    [],
  );

  /** Where Kuromi is on screen right now, even halfway through a walk. */
  function currentPoint(): Point {
    const stage = stageRef.current;
    const walker = walkerRef.current;
    if (!stage || !walker || !stage.clientWidth || !stage.clientHeight) return walk.to;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(walker).transform);
    return { x: (matrix.m41 / stage.clientWidth) * 100, y: (matrix.m42 / stage.clientHeight) * 100 };
  }

  async function walkTo(destination: GameStationId | "home") {
    const from = currentPoint();
    const to = spotFor(destination, isCompactScreen());
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : walkDuration(from, to);
    setTarget(destination);
    setWalk({ to, ms, facing: walkDirection(from, to) });
    if (ms === 0) return;
    setPhase("walking");
    await wait(ms);
  }

  function keepSharedKuromi() {
    if (!isShared) return;
    adoptCare(freshCare(Date.now(), careRef.current.stats));
    setIsShared(false);
    window.history.replaceState({}, "", withoutSharedStats(window.location.href));
  }

  async function handleStation(stationId: GameStationId) {
    const station = gameStations.find((item) => item.id === stationId);
    if (!station) return;

    keepSharedKuromi();
    const run = ++runRef.current;
    setFeeding(null);
    setActivity({ activeAction: station.action, activeStation: stationId });

    await walkTo(stationId);
    if (runRef.current !== run) return;
    setPhase("acting");

    await wait(actMs);
    if (runRef.current !== run) return;
    changeStats((current) => applyStationAction(stateFromStats(current), stationId).stats);

    await wait(restMs);
    if (runRef.current !== run) return;
    setActivity({ activeAction: null, activeStation: null });
    await walkTo("home");
    if (runRef.current === run) setPhase("idle");
  }

  async function handleFood(foodId: FoodItemId) {
    const food = foodItems.find((item) => item.id === foodId);
    if (!food) return;

    keepSharedKuromi();
    const run = ++runRef.current;
    setFeeding(null);
    setActivity({ activeAction: "eat", activeStation: null });

    await walkTo("home");
    if (runRef.current !== run) return;
    setPhase("acting");
    setFeeding(food.asset);

    await wait(actMs);
    if (runRef.current !== run) return;
    setFeeding(null);
    changeStats((current) => applyFoodItem(stateFromStats(current), foodId).stats);

    await wait(restMs / 2);
    if (runRef.current !== run) return;
    setActivity({ activeAction: null, activeStation: null });
    setPhase("idle");
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(sharedGameUrl(window.location.href, state.stats));
      setShareStatus("Tersalin");
    } catch {
      setShareStatus("Gagal salin");
    }
    window.setTimeout(() => setShareStatus("Salin link"), 1_800);
  }

  function handleReset() {
    if (isTogether && !window.confirm("Reset Kuromi bersama? Stat di HP satunya juga ikut kembali ke awal.")) return;
    keepSharedKuromi();
    const run = ++runRef.current;
    clearStoredCare(window.localStorage);
    setFeeding(null);
    setActivity({ activeAction: null, activeStation: null });
    changeStats(() => freshCare(Date.now()).stats);
    void walkTo("home").then(() => {
      if (runRef.current === run) setPhase("idle");
    });
  }

  const pose =
    phase === "walking"
      ? walk.facing === "left"
        ? assetPaths.game.kuromiRunLeft
        : assetPaths.game.kuromiRunRight
      : phase === "acting"
        ? resolveKuromiSprite(state)
        : resolveKuromiSprite({ mood: state.mood, activeAction: null });
  // On a slow connection, keep the last pose on screen until the next one has arrived.
  const [loadedPoses, setLoadedPoses] = useState<ReadonlySet<string>>(() => new Set());
  const shownPose = useRef(pose);
  if (loadedPoses.has(pose) || !loadedPoses.has(shownPose.current)) shownPose.current = pose;
  const motion = phase === "acting" ? (state.activeAction ?? "idle") : phase;

  return (
    <div className={`kuromi-game kuromi-game-${theme}`}>
      <div className="game-heading">
        <span>Kuromi Care</span>
        <div className="game-heading-actions">
          {isTogether && (
            <span className="game-together" lang="id" title="Tersinkron dengan HP satunya">
              <Heart aria-hidden="true" size={14} />
              Kuromi bersama
            </span>
          )}
          <strong lang="id">{moodLabels[state.mood]}</strong>
          <button className="game-utility-button" type="button" onClick={handleShare} aria-label="Salin link kondisi Kuromi">
            <Copy aria-hidden="true" size={16} />
            <span aria-live="polite">{shareStatus}</span>
          </button>
          <button className="game-utility-button icon-only" type="button" onClick={handleReset} aria-label="Reset saved game stats">
            <RotateCcw aria-hidden="true" size={16} />
          </button>
        </div>
      </div>

      {isShared && (
        <div className="game-shared" lang="id">
          <p>
            Ini Kuromi yang dibagikan ke kamu. Dia lagi <strong>{moodLabels[state.mood]}</strong>.
          </p>
          <button type="button" onClick={keepSharedKuromi}>
            Rawat Kuromi ini
          </button>
        </div>
      )}

      <div className="game-stage" aria-label="Kuromi room game area" ref={stageRef}>
        <img className="room-art" src={assetPaths.game.room} loading="lazy" alt="" aria-hidden="true" />
        <div
          className="kuromi-walker"
          ref={walkerRef}
          role="img"
          aria-label={`Kuromi is ${state.mood}`}
          style={{ transform: `translate(${walk.to.x}%, ${walk.to.y}%)`, "--walk-ms": `${walk.ms}ms` } as CSSProperties}
        >
          <span className="kuromi-shadow" />
          <div className="kuromi-body" data-motion={motion}>
            {poses.map((src) => (
              <img
                className="kuromi-pose"
                key={src}
                src={src}
                data-active={src === shownPose.current}
                alt=""
                loading={src === pose ? "eager" : "lazy"}
                onLoad={() => setLoadedPoses((current) => new Set(current).add(src))}
              />
            ))}
          </div>
          {feeding && <img className="kuromi-extra" src={feeding} alt="" />}
          {motion === "sleep" && (
            <>
              <span className="kuromi-float">z</span>
              <span className="kuromi-float">Z</span>
            </>
          )}
          {motion === "play" && (
            <>
              <span className="kuromi-float">♥</span>
              <span className="kuromi-float">♥</span>
            </>
          )}
        </div>
        {gameStations.map((station) => (
          <button
            className={`station-title station-${station.id} ${state.activeStation === station.id ? "active" : ""}`}
            key={station.id}
            type="button"
            onClick={() => handleStation(station.id)}
            style={{ left: `${station.position.x}%`, top: `${station.position.y}%` }}
          >
            <img src={station.titleAsset} alt={station.label} loading="lazy" />
          </button>
        ))}
      </div>

      <div className="food-shelf" aria-label="Food item choices">
        {foodItems.map((food) => (
          <button key={food.id} type="button" onClick={() => handleFood(food.id)}>
            <img src={food.asset} alt="" loading="lazy" />
            <span>{food.label}</span>
          </button>
        ))}
      </div>

      <div className="stat-grid" aria-label="Kuromi care stats">
        {statLabels.map((stat) => (
          <div className="stat-row" key={stat.key}>
            <span>{stat.label}</span>
            <div className="stat-track" aria-hidden="true">
              <span style={{ transform: `scaleX(${state.stats[stat.key] / 100})` }} />
            </div>
            <strong>{state.stats[stat.key]}</strong>
          </div>
        ))}
      </div>

      <div className="action-grid">
        {gameStations.map((station) => {
          const Icon = actionIcon[station.action];
          return (
            <button
              className={state.activeStation === station.id ? "active" : ""}
              key={station.id}
              type="button"
              onClick={() => handleStation(station.id)}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{station.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function isCompactScreen() {
  return window.matchMedia(compactQuery).matches;
}

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}
