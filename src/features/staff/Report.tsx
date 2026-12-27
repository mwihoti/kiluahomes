import type { Campaign as Tracked } from "../marketing/types";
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
function Funnel({ item: c, tracked }: { item: Campaign; tracked?: Tracked }) {
  return (
    <div className="board form">
      <h3>{tracked?.name || c.campaign}</h3>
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
      {tracked && (
        <>
          <h4>Campaign lifetime</h4>
          <div className="summary">
            Recorded spend <strong>{money(tracked.spent)}</strong>
          </div>
          <div className="summary">
            Cost per lead{" "}
            <strong>
              {tracked.leads ? money(tracked.spent / tracked.leads) : "—"}
            </strong>
          </div>
          <div className="summary">
            Cost per attended visit{" "}
            <strong>
              {tracked.attended ? money(tracked.spent / tracked.attended) : "—"}
            </strong>
          </div>
        </>
      )}
    </div>
  );
}
export default function Report({
  summary,
  demo,
  campaigns,
}: {
  summary: Summary;
  demo: boolean;
  campaigns: Tracked[];
}) {
  return (
    <div className="form">
      <h3>Past seven days</h3>
      <p>
        {demo ? "Sandbox enquiries only." : "Live enquiries only."} Disputes are
        separated from outcomes.
      </p>
      {summary.alerts.map((a) => (
        <div key={a.state} className="notice">
          {a.count} alerts · {a.state}
        </div>
      ))}
      <div className="workspace">
        {summary.campaigns.map((item) => (
          <Funnel
            item={item}
            tracked={campaigns.find((c) => c.tag === item.campaign)}
            key={item.campaign}
          />
        ))}
      </div>
      {!summary.campaigns.length && <p>No enquiries in this period.</p>}
      <a className="link" href="/api/staff/reports?download=1">
        Export weekly receipts (logged)
      </a>
    </div>
  );
}
