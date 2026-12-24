import {
  values,
  time,
  local,
  utc,
  type Lead,
  type Queue,
  type Save,
} from "./types";
import { Appointment } from "./Appointment";
import { Decision } from "./Decision";
export function LeadDetail({
  lead,
  team,
  save,
}: {
  lead: Lead;
  team: Queue;
  save: Save;
}) {
  const manager = team.me.manager;
  const name = (id?: string) =>
    team.members.find((m) => m.id === id)?.name || id;
  return (
    <div className="workspace" key={lead.version}>
      <div className="form board">
        <h3>{lead.name}</h3>
        <strong>
          {lead.ref} · {lead.code} · {lead.kind}
        </strong>
        <a href={"tel:" + lead.phone}>{lead.phone}</a>
        <p>{lead.message}</p>
        <p>Referral · {name(lead.representative) || "Unattributed"}</p>
        {(["first", "last"] as const).map((k) => (
          <small key={k}>
            {k} ·{" "}
            {Object.entries(lead.source[k])
              .map(([key, value]) => key + " = " + value)
              .join(" / ") || "Direct"}
          </small>
        ))}
        <p>Marketing · {lead.marketing ? "Opted in" : "Off"}</p>
        <strong>
          Owner · {lead.decision || "Awaiting review"} {lead.reason}
        </strong>
        {lead.deliveries.map((d, i) => (
          <small key={i}>
            {name(d.recipient)} · {d.kind} · {d.state} · attempts {d.attempts}
          </small>
        ))}
      </div>
      {manager && !lead.decision && <Decision lead={lead} save={save} />}
      {manager && <Appointment lead={lead} save={save} />}
      {(manager || team.me.id === lead.assigned) &&
        !["won", "lost"].includes(lead.stage) && (
          <form
            className="form board"
            onSubmit={(e) => {
              const b = values(e);
              save(
                "leads/" + lead.id,
                {
                  ...b,
                  assigned: b.assigned || lead.assigned,
                  version: lead.version,
                  due: utc(b.due),
                  optOut: !!b.optOut,
                },
                "PATCH",
              );
            }}
          >
            <h3>Follow-up</h3>
            <label>
              Assigned to
              <select
                name="assigned"
                disabled={!manager}
                defaultValue={lead.assigned}
              >
                {team.members.map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Stage
              <select name="stage" defaultValue={lead.stage}>
                {[
                  "new",
                  "contacted",
                  "qualified",
                  "lost",
                  ...(manager ? ["won"] : []),
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Next task
              <input name="task" required defaultValue={lead.task} />
            </label>
            <label>
              Due in Nairobi
              <input
                name="due"
                type="datetime-local"
                required
                defaultValue={local(lead.due)}
              />
            </label>
            <label>
              Notes, sale evidence or loss reason
              <textarea name="note" />
            </label>
            {manager && lead.marketing && (
              <label className="check">
                <input name="optOut" type="checkbox" />
                Record withdrawal of marketing consent
              </label>
            )}
            <button className="pill">Save follow-up</button>
          </form>
        )}
      <div className="form board">
        <h3>Timeline</h3>
        {lead.timeline.map((event, i) => (
          <div key={i}>
            <strong>{event.action}</strong>
            <p>{event.note}</p>
            <small>
              {time(event.created)} · {name(event.actor) || "Website"}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
