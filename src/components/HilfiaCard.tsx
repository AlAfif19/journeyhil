import { BarChart3, NotebookPen, Cake, Flame, Gamepad2, Heart, Images, Instagram, MapPin, ThumbsUp, UserRound } from "lucide-react";
import { useState } from "react";
import { ageOn, hilfiaCard, hilfiaSeasons, type StatSeason } from "../data/hilfiaCard";
import { journeyProfile } from "../data/journey";
import "./hilfia-card.css";

const counterIcons = { flame: Flame, heart: Heart, thumb: ThumbsUp };

type View = "profile" | "stats";

export function HilfiaCardSection() {
  const [view, setView] = useState<View>("profile");

  return (
    <section className="section-wrap card-section" id="about" lang="id">
      <div className="section-heading">
        <span>Profil pemain paling lucu</span>
        <h2>{journeyProfile.name}</h2>
      </div>
      <div className="card-panel">
        <nav className="card-menu" aria-label="Menu kartu Hilfia">
          <button type="button" aria-pressed={view === "profile"} onClick={() => setView("profile")}>
            <UserRound aria-hidden="true" size={18} />
            Profil
          </button>
          <button type="button" aria-pressed={view === "stats"} onClick={() => setView("stats")}>
            <BarChart3 aria-hidden="true" size={18} />
            Statistik
          </button>
          <a href="#gallery">
            <Images aria-hidden="true" size={18} />
            Album
          </a>
          <a href="#game">
            <Gamepad2 aria-hidden="true" size={18} />
            Main
          </a>
          <a href="/planner">
            <NotebookPen aria-hidden="true" size={18} />
            Planner
          </a>
        </nav>
        {view === "profile" ? <ProfileView /> : <StatsView />}
      </div>
    </section>
  );
}

function ProfileView() {
  return (
    <div className="card-profile">
      <img className="card-hero" src={hilfiaCard.hero} alt="Hilfia selfie memakai kemeja hijau dan kerudung hitam" loading="lazy" />
      <div className="card-info">
        <header className="card-identity">
          <span className="card-avatar">
            <img src={hilfiaCard.avatar} alt="" loading="lazy" />
          </span>
          <div>
            <h3>{hilfiaCard.nickname}</h3>
            <p>ID: {hilfiaCard.id}</p>
            <p className="card-level">Lv. {ageOn(new Date())}</p>
          </div>
          <dl className="card-counters">
            {hilfiaCard.counters.map((counter) => {
              const Icon = counterIcons[counter.icon];
              return (
                <div key={counter.label}>
                  <dt>
                    <Icon aria-hidden="true" size={20} />
                    {counter.label}
                  </dt>
                  <dd>{counter.value}</dd>
                </div>
              );
            })}
          </dl>
        </header>
        <ul className="card-titles">
          {hilfiaCard.titles.map((title) => (
            <li key={title}>{title}</li>
          ))}
        </ul>
        <div className="card-about">
          <p>
            <MapPin aria-hidden="true" size={16} />
            {journeyProfile.city}
          </p>
          <p>
            <Cake aria-hidden="true" size={16} />
            {journeyProfile.birthDate}
          </p>
          <p>
            <Instagram aria-hidden="true" size={16} />
            {journeyProfile.instagram}
          </p>
        </div>
        <ul className="card-badges">
          {hilfiaCard.badges.map((badge) => (
            <li key={badge.label}>
              <span className="card-crest">
                <img src={badge.image} alt="" loading="lazy" />
              </span>
              {badge.value && <strong>{badge.value}</strong>}
              <span>{badge.label}</span>
            </li>
          ))}
        </ul>
        <div className="card-row">
          <div className="card-favorites">
            {hilfiaCard.favorites.map((favorite) => (
              <img key={favorite.label} src={favorite.image} alt={favorite.label} title={favorite.label} loading="lazy" />
            ))}
          </div>
          {hilfiaCard.ribbons.map((ribbon) => (
            <span className="card-ribbon" key={ribbon}>
              {ribbon}
            </span>
          ))}
        </div>
        <dl className="card-facts">
          <div>
            <dt>Favorit</dt>
            <dd>{journeyProfile.favorites.join(", ")}</dd>
          </div>
          <div>
            <dt>Game</dt>
            <dd>{journeyProfile.favoriteGame}</dd>
          </div>
          <div>
            <dt>Karakter</dt>
            <dd>{journeyProfile.favoriteCharacter}</dd>
          </div>
          <div>
            <dt>Hobi</dt>
            <dd>{journeyProfile.hobby}</dd>
          </div>
        </dl>
        <footer className="card-footer">
          <div className="card-visitors">
            <span>Pengunjung terakhir: kamu lagi</span>
            {hilfiaCard.visitors.map((visitor) => (
              <img key={visitor} src={visitor} alt="" loading="lazy" />
            ))}
          </div>
          <dl>
            {hilfiaCard.totals.map((total) => (
              <div key={total.label}>
                <dt>{total.label}:</dt>
                <dd>{total.value}</dd>
              </div>
            ))}
          </dl>
        </footer>
      </div>
    </div>
  );
}

function StatsView() {
  const [seasonIndex, setSeasonIndex] = useState(0);
  const season = hilfiaSeasons[seasonIndex];

  return (
    <div className="card-stats">
      <div className="card-tabs">
        {hilfiaSeasons.map((item, index) => (
          <button type="button" key={item.label} aria-pressed={index === seasonIndex} onClick={() => setSeasonIndex(index)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="card-stats-grid">
        <div>
          <ul className="card-circles">
            {season.circles.map((circle) => (
              <li key={circle.label}>
                <strong>{circle.value}</strong>
                <span>{circle.label}</span>
              </li>
            ))}
          </ul>
          <dl className="card-stat-rows">
            {season.rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <RadarChart radar={season.radar} />
      </div>
    </div>
  );
}

const center = { x: 180, y: 160 };
const radius = 108;

function radarPoint(index: number, count: number, reach: number) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return { x: center.x + Math.cos(angle) * reach, y: center.y + Math.sin(angle) * reach };
}

function radarPath(reaches: number[]) {
  return reaches.map((reach, index) => Object.values(radarPoint(index, reaches.length, reach)).map((n) => n.toFixed(1)).join(",")).join(" ");
}

export function RadarChart({ radar }: { radar: StatSeason["radar"] }) {
  const summary = radar.map((axis) => `${axis.label} ${axis.value}`).join(", ");

  return (
    <svg className="card-radar" viewBox="0 -6 360 336" role="img" aria-label={`Kemampuan Hilfia dari 100: ${summary}`}>
      {[0.33, 0.66, 1].map((ring) => (
        <polygon key={ring} className="card-radar-grid" points={radarPath(radar.map(() => radius * ring))} />
      ))}
      {radar.map((axis, index) => {
        const end = radarPoint(index, radar.length, radius);
        return <line key={axis.label} className="card-radar-grid" x1={center.x} y1={center.y} x2={end.x} y2={end.y} />;
      })}
      <polygon className="card-radar-area" points={radarPath(radar.map((axis) => (radius * axis.value) / 100))} />
      {radar.map((axis, index) => {
        const dot = radarPoint(index, radar.length, (radius * axis.value) / 100);
        const label = radarPoint(index, radar.length, radius + 24);
        const anchor = Math.abs(label.x - center.x) < 4 ? "middle" : label.x > center.x ? "start" : "end";
        const spot = anchor !== "middle" ? "side" : label.y < center.y ? "top" : "bottom";
        const labelX = anchor === "middle" ? label.x : label.x + (anchor === "start" ? -6 : 6);
        return (
          <g key={axis.label}>
            <circle className="card-radar-dot" cx={dot.x} cy={dot.y} r={5} />
            <text x={labelX} y={label.y - 2} textAnchor={anchor} data-spot={spot}>
              {axis.label}
              <tspan className="card-radar-value" x={labelX} dy="1.15em">
                {axis.value}
              </tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}
