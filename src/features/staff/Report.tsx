import { useState } from "react";
import { money } from "@/lib/types";
type Campaign = {
  campaign: string;
  receipts: number;
  qualified: number;
  attended: number;
  sales: number;
  decisions: number;
  disputes: number;
  overdue: number;
  minutes: number | null;
};
export type Summary = {
  campaigns: Campaign[];
  alerts: { state: string; count: string }[];
};
function Funnel({ item: c }: { item: Campaign }) {
  const [spent, set] = useState("");
  return (
    <div className="board form">
      <h3>{c.campaign}</h3>
      {Object.entries({
        Receipts: c.receipts,
        Qualified: c.qualified,
        Decisions: c.decisions,
        Disputes: c.disputes,
        Attended: c.attended,
        Sales: c.sales,
        Overdue: c.overdue,
        "Median response (min)": c.minutes ?? "—",
      }).map(([name, value]) => (
        <div className="summary" key={name}>
          {name}
          <strong>{value}</strong>
        </div>
      ))}
      <label>
        Approved spend in KSh
        <input
          type="number"
          min="0"
          value={spent}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <strong>
        {!c.attended
          ? "No visits yet"
          : spent && +spent >= 0
            ? money(+spent / c.attended) + " per attended visit"
            : "Enter spend to estimate cost"}
      </strong>
    </div>
  );
}
export default function Report({ summary }: { summary: Summary }) {
  return (
    <div className="form">
      <h3>Past seven days</h3>
      <p>Test requests are excluded. Disputes are separated from outcomes.</p>
      {summary.alerts.map((a) => (
        <div key={a.state} className="notice">
          {a.count} alerts · {a.state}
        </div>
      ))}
      <div className="workspace">
        {summary.campaigns.map((item) => (
          <Funnel item={item} key={item.campaign} />
        ))}
      </div>
      {!summary.campaigns.length && <p>No live enquiries yet.</p>}
      <a className="link" href="/api/staff/reports?download=1">
        Export weekly receipts (logged)
      </a>
    </div>
  );
}
