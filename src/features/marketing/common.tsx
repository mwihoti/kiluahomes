import { ArrowRight, ChevronRight } from "lucide-react";
import { localDay } from "@/lib/types";
import type { Prospect } from "./types";
export const title = (v: string) =>
  v.toLowerCase() === "whatsapp"
    ? "WhatsApp"
    : v.charAt(0).toUpperCase() + v.slice(1);
export function Avatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={"m-avatar tone-" + (name.charCodeAt(0) % 5)}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={"m-badge is-" + value.toLowerCase()}>{title(value)}</span>
  );
}
export function More({ label, click }: { label: string; click: () => void }) {
  return (
    <button className="m-more" onClick={click}>
      {label}
      <ArrowRight size={16} />
    </button>
  );
}
export const dateLabel = (str: string) =>
  new Date(str).toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    timeZone: "Africa/Nairobi",
  });
export function dueLabel(str: string) {
  const d = new Date(str),
    time = d.toLocaleTimeString("en-GB", {
      timeZone: "Africa/Nairobi",
      hour: "2-digit",
      minute: "2-digit",
    });
  return (localDay(d) === localDay() ? "Today" : dateLabel(str)) + " · " + time;
}
export type ViewLead = (id: string) => void;
export function TaskList({ rows, view }: { rows: Prospect[]; view: ViewLead }) {
  return (
    <div className="m-tasks">
      {!rows.length && <p className="m-empty">No open follow-ups.</p>}
      {rows.map((r) => (
        <button key={r.id} onClick={() => view(r.id)}>
          <Avatar name={r.name} />
          <span>
            <b>{r.name}</b>
            <small>{r.task}</small>
          </span>
          <time className={Date.parse(r.due) < Date.now() ? "late" : ""}>
            {dueLabel(r.due)}
          </time>
        </button>
      ))}
    </div>
  );
}
export function LeadsTable({
  rows,
  view,
  compact = false,
  mode = "Leads",
}: {
  rows: Prospect[];
  view: ViewLead;
  compact?: boolean;
  mode?: string;
}) {
  const task = mode === "Follow-ups",
    visit = mode === "Visits";
  return (
    <div
      className={"m-leads " + (compact ? "compact" : "")}
      role="table"
      aria-label="Enquiries"
    >
      <div className="m-fields" role="row">
        <span role="columnheader">Lead</span>
        <span role="columnheader">
          {task ? "Next action" : visit ? "Visit status" : "Source"}
        </span>
        <span role="columnheader">Plot</span>
        <span role="columnheader">Stage</span>
        <span role="columnheader">
          {task ? "Due" : visit ? "Visit date" : "Added"}
        </span>
        <span />
      </div>
      {!rows.length && <p className="m-empty">No matching leads.</p>}
      {rows.map((r) => (
        <div key={r.id} role="row" className="m-fields m-lead">
          <span role="cell" className="m-person">
            <Avatar name={r.name} />
            <span>
              <button onClick={() => view(r.id)}>
                {r.name}
                <small>{r.ref}</small>
              </button>
            </span>
          </span>
          <span role="cell" className="m-source">
            {task ? r.task : visit ? r.status : title(r.channel)}
            {!compact && !task && !visit && (
              <small>
                {r.duplicate
                  ? "Possible duplicate"
                  : r.eligible
                    ? "Opted in"
                    : r.kind}
              </small>
            )}
          </span>
          <span role="cell">{r.code}</span>
          <span role="cell">
            <Badge value={r.stage} />
          </span>
          <span
            role="cell"
            className={task && Date.parse(r.due) < Date.now() ? "late" : ""}
          >
            {task
              ? dueLabel(r.due)
              : visit
                ? r.starts
                  ? dueLabel(r.starts)
                  : r.preferred || "Flexible"
                : dateLabel(r.created)}
          </span>
          <ChevronRight size={16} />
        </div>
      ))}
    </div>
  );
}
