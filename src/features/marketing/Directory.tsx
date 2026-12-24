import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import {
  type Dashboard,
  type Page,
  type Search,
  type Section,
  stages,
  channels,
} from "./types";
import Segments from "./Segments";
import { values, type Save } from "../staff/types";
import { LeadsTable, title, type ViewLead } from "./common";
import { villa } from "@/lib/types";
export function Directory({
  page,
  browse,
  change,
  data,
  section,
  view,
  save,
}: {
  save: Save;
  page?: Page;
  browse: Search;
  change: (next: Search) => void;
  data: Dashboard;
  section: Section;
  view: ViewLead;
}) {
  const [expanded, toggle] = useState(false);
  const tabs: Search["filter"][] =
    section === "Follow-ups"
      ? ["Follow-ups", "Overdue"]
      : section === "Leads"
        ? ["All", "Review", "Overdue", "Duplicates", "Unattributed"]
        : [];
  const filters = [
    ["stage", "All stages", stages],
    ["villa", "Villa type", ["S", "L"]],
    ["channel", "All sources", data.channels],
    ["assigned", "Assigned to", data.members.map((m) => m.id)],
    ...(data.me.manager
      ? [
          [
            "campaign",
            "All campaigns",
            data.campaigns.map((c) => c.tag),
          ] as const,
        ]
      : []),
  ] as const;
  const reset = () =>
    change({
      ...browse,
      stage: "",
      villa: "",
      channel: "",
      campaign: "",
      assigned: "",
      page: 0,
      query: "",
    });
  const selected = filters.some(([k]) => !!browse[k]);
  return (
    <>
      {section === "Audience" && (
        <p className="m-intro">
          One enquiry per phone number with current marketing permission. Open a
          lead to log outreach or record a withdrawal.
        </p>
      )}
      <div className="m-row m-filterline">
        {section === "Audience" && (
          <Segments data={data} browse={browse} change={change} save={save} />
        )}
        {tabs.length > 0 && (
          <div className="tabs">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={browse.filter === t}
                onClick={() => change({ ...browse, filter: t, page: 0 })}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <button
          className="m-soft"
          onClick={() => toggle(!expanded)}
          aria-expanded={expanded}
        >
          <SlidersHorizontal size={16} />
          Filters{selected ? " •" : ""}
        </button>
      </div>
      {(expanded || selected) && (
        <div className="m-filters">
          {filters.map(([key, label, choices]) => (
            <select
              key={key}
              aria-label={label}
              value={browse[key]}
              onChange={(e) =>
                change({ ...browse, [key]: e.target.value, page: 0 })
              }
            >
              <option value="">{label}</option>
              {choices.map((v) => (
                <option key={v} value={v}>
                  {key === "campaign"
                    ? data.campaigns.find((c) => c.tag === v)?.name
                    : key === "assigned"
                      ? data.members.find((m) => m.id === v)?.name
                      : key === "villa"
                        ? villa(v)
                        : title(v)}
                </option>
              ))}
            </select>
          ))}
          <button className="m-more" onClick={reset}>
            Clear
          </button>
        </div>
      )}
      <article className="m-panel m-directory">
        {page ? (
          <>
            <LeadsTable rows={page.rows} view={view} mode={section} />
            <div className="m-row m-pages">
              <small>
                {page.total ? browse.page * 20 + 1 : 0}–
                {browse.page * 20 + page.rows.length} of {page.total}
              </small>
              <div className="row">
                <button
                  aria-label="Previous page"
                  className="circle"
                  disabled={!browse.page}
                  onClick={() => change({ ...browse, page: browse.page - 1 })}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  aria-label="Next page"
                  className="circle"
                  disabled={page.total <= (browse.page + 1) * 20}
                  onClick={() => change({ ...browse, page: browse.page + 1 })}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="m-empty">Loading leads…</p>
        )}
      </article>
    </>
  );
}
export function NewLead({
  data,
  submit,
  demo,
}: {
  data: Dashboard;
  submit: (b: object) => void;
  demo: boolean;
}) {
  const retry = useRef({ key: "", fingerprint: "" });
  const [campaign, choose] = useState("");
  return (
    <form
      className="form"
      onSubmit={(e) => {
        const b = values(e),
          fingerprint = JSON.stringify(b);
        if (fingerprint !== retry.current.fingerprint)
          retry.current = { fingerprint, key: crypto.randomUUID() };
        submit({
          ...b,
          key: retry.current.key,
          permission: !!b.permission,
          marketing: !!b.marketing,
        });
      }}
    >
      {demo && (
        <div className="notice">Sandbox · Use fictional contact details.</div>
      )}
      <div className="cols">
        <label>
          Full name
          <input
            autoComplete="off"
            required
            name="name"
            minLength={2}
            maxLength={100}
          />
        </label>
        <label>
          Phone number
          <input
            type="tel"
            autoComplete="off"
            required
            name="phone"
            maxLength={26}
            placeholder="+254…"
          />
        </label>
      </div>
      <div className="cols">
        <label>
          Villa & plot
          <select name="code" required defaultValue="">
            <option value="">Choose a plot</option>
            {data.plots.map((x) => (
              <option key={x} value={x}>
                {x} · {villa(x)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Request
          <select name="kind">
            <option value="callback">Callback</option>
            <option value="visit">Site visit</option>
          </select>
        </label>
      </div>
      <label>
        Campaign
        <select
          name="campaign"
          value={campaign}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">No campaign</option>
          {data.campaigns
            .filter((c) => c.state === "Active")
            .map((c) => (
              <option key={c.id} value={c.tag}>
                {c.name} · {c.channel}
              </option>
            ))}
        </select>
      </label>
      {!campaign ? (
        <label>
          Source
          <select name="channel" defaultValue="Walk-in">
            {channels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      ) : (
        <input
          type="hidden"
          name="channel"
          value={
            data.campaigns.find((c) => c.tag === campaign)?.channel || "Other"
          }
        />
      )}
      <label>
        Enquiry notes
        <textarea rows={2} name="message" maxLength={600} />
      </label>
      <label className="check">
        <input type="checkbox" name="permission" required />
        The buyer received the notice and agreed to follow-up about this
        enquiry.
      </label>
      <label className="check">
        <input type="checkbox" name="marketing" />
        The buyer separately opted in to marketing updates.
      </label>
      <button className="pill">Save lead</button>
    </form>
  );
}
