import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  House,
  UsersRound,
  UserRoundCheck,
  ChevronDown,
} from "lucide-react";
import { stages, type Counts, type Dashboard, type Go } from "./types";
import {
  dateLabel,
  title,
  LeadsTable,
  More,
  TaskList,
  type ViewLead,
} from "./common";
const metrics = [
  ["leads", "Total leads", UsersRound],
  ["qualified", "Qualified leads", UserRoundCheck],
  ["visits", "Site visits", CalendarCheck2],
  ["sales", "Verified sales", House],
] as const;
const colors = [
  "#155844",
  "#dfa758",
  "#73aa95",
  "#849bc9",
  "#c47859",
  "#b6bdb0",
];
function Metrics({ current, previous }: { current: Counts; previous: Counts }) {
  return (
    <div className="m-metrics">
      {metrics.map(([key, label, Icon], i) => {
        const diff = current[key] - previous[key],
          up = diff >= 0,
          Arrow = up ? ArrowUpRight : ArrowDownRight;
        return (
          <article key={key} className={"m-panel metric-" + i}>
            <div className="m-row">
              <span>{label}</span>
              <span className="m-symbol">
                <Icon size={19} />
              </span>
            </div>
            <strong>{current[key]}</strong>
            <div className="m-delta">
              <b className={up ? "" : "late"}>
                {diff !== 0 && <Arrow size={15} />}
                {previous[key]
                  ? Math.round((Math.abs(diff) / previous[key]) * 100) + "%"
                  : diff
                    ? "+" + diff
                    : "0"}
              </b>{" "}
              vs previous period
            </div>
          </article>
        );
      })}
    </div>
  );
}
function Trend({ data }: { data: Dashboard }) {
  const [measure, set] = useState<keyof Counts>("leads");
  const [hover, point] = useState<number>();
  const size = data.days.length === 7 ? 1 : data.days.length === 30 ? 3 : 9;
  const bins = data.days
    .filter((_, i) => i % size === 0)
    .map((day, i) => ({
      label: dateLabel(day.date),
      end: dateLabel(data.days[(i + 1) * size - 1].date),
      count: data.days
        .slice(i * size, i * size + size)
        .reduce((v, d) => v + d[measure], 0),
    }));
  const step = Math.max(
      1,
      Math.ceil(Math.max(...bins.map((b) => b.count)) / 4),
    ),
    max = step * 4;
  const points = bins.map(({ count }, i) => ({
    x: (i * 600) / (bins.length - 1),
    y: 180 - (180 * count) / max,
  }));
  const path = points
    .map(({ x, y }, i) => {
      if (!i) return "M0 " + y;
      const p = points[i - 1],
        half = (p.x + x) / 2;
      return (
        "C " + half + " " + p.y + ", " + half + " " + y + ", " + x + " " + y
      );
    })
    .join(" ");
  return (
    <article className="m-panel m-trend">
      <div className="m-row">
        <h3>Lead activity</h3>
        <div className="m-select">
          <select
            aria-label="Activity metric"
            value={measure}
            onChange={(e) => set(e.target.value as keyof Counts)}
          >
            {metrics.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </div>
      </div>
      <small>
        {size === 1 ? "Daily" : size + "-day"} totals by enquiry date
      </small>
      <div className="m-chart" onMouseLeave={() => point(undefined)}>
        {[4, 3, 2, 1, 0].map((n, i) => (
          <span key={n} style={{ top: i * 25 + "%" }} className="m-gridline">
            <span>{n * step}</span>
          </span>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="greenWash" x2="0" y2="1">
              <stop stopColor="#197253" stopOpacity=".22" />
              <stop offset="1" stopColor="#197253" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path d={path + " L600 180H0Z"} fill="url(#greenWash)" />
          <path
            d={path}
            stroke="#177252"
            fill="none"
            vectorEffect="non-scaling-stroke"
            style={{ strokeWidth: 2.7 }}
          />
        </svg>
        {points.map((p, i) => {
          const b = bins[i],
            period = b.label + (size > 1 ? " – " + b.end : "");
          return (
            <div key={i} className="m-column" style={{ left: p.x / 6 + "%" }}>
              <button
                style={{ top: p.y / 1.8 + "%" }}
                aria-label={period + ", " + b.count}
                onMouseEnter={() => point(i)}
                onClick={() => point(i)}
                onFocus={() => point(i)}
                onBlur={() => point(undefined)}
              >
                {hover === i && (
                  <span className="m-tooltip">
                    {period} · {b.count}
                  </span>
                )}
              </button>
              <small>{b.label}</small>
            </div>
          );
        })}
      </div>
    </article>
  );
}
function Sources({ data }: { data: Dashboard }) {
  const sources = data.sources.slice(0, 6);
  if (data.sources.length > 6)
    sources.splice(5, 1, {
      label: "Other",
      count: data.sources.slice(5).reduce((n, r) => n + r.count, 0),
    });
  const total = data.current.leads;
  let start = 0;
  const stops = sources
    .map(({ count }, i) => {
      const at = start;
      start += (count / total) * 100;
      return colors[i] + " " + at + "% " + start + "%";
    })
    .join(",");
  return (
    <article className="m-panel m-sources">
      <h3>Lead sources</h3>
      <div className="m-mix">
        <div
          className="m-donut"
          style={{
            background: total ? "conic-gradient(" + stops + ")" : "#e6eee8",
          }}
        >
          <div>
            <b>{total}</b>
            <small>Leads</small>
          </div>
        </div>
        <div className="m-legend">
          {sources.map((s, i) => (
            <div key={i}>
              <i style={{ background: colors[i] }} />
              <span title={title(s.label)}>{title(s.label)}</span>
              <b>{Math.round((100 * s.count) / total)}%</b>
            </div>
          ))}
          {!total && <small>No leads in this period.</small>}
        </div>
      </div>
    </article>
  );
}
export default function Overview({
  data,
  go,
  view,
}: {
  data: Dashboard;
  go: Go;
  view: ViewLead;
}) {
  return (
    <>
      <Metrics current={data.current} previous={data.previous} />
      <article className="m-panel m-pipeline">
        <div>
          <h3>Sales pipeline</h3>
          <small>All dates</small>
        </div>
        {stages.map((stage) => {
          const count =
            data.pipeline.find((p) => p.stage === stage)?.count ?? 0;
          return (
            <button
              key={stage}
              onClick={() => go("Leads", { stage })}
              aria-label={"Show " + count + " " + stage + " leads"}
            >
              <span className={"m-badge is-" + stage}>{title(stage)}</span>
              <strong>{count}</strong>
            </button>
          );
        })}
      </article>
      <div className="m-split">
        <Trend data={data} />
        <Sources data={data} />
      </div>
      <div className="m-split m-lower">
        <article className="m-panel m-recent">
          <div className="m-row">
            <h3>Recent leads</h3>
            <More label="View all" click={() => go("Leads")} />
          </div>
          <LeadsTable rows={data.recent} view={view} compact />
        </article>
        <article className="m-panel">
          <div className="m-row">
            <h3>Follow-ups</h3>
            <More label="View all" click={() => go("Follow-ups")} />
          </div>
          <TaskList rows={data.tasks} view={view} />
        </article>
      </div>
    </>
  );
}
