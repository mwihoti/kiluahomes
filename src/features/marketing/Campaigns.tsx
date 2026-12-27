import { useState } from "react";
import {
  Check,
  Copy,
  Link2,
  ArrowUpRight,
  Pencil,
  ArrowRight,
} from "lucide-react";
import { money, villa } from "@/lib/types";
import { values } from "../staff/types";
import {
  trackingURL,
  channels,
  media,
  states,
  type Campaign,
  type Dashboard,
  type Go,
} from "./types";
import { Badge, More } from "./common";
export function CampaignForm({
  campaign: c,
  data,
  submit,
}: {
  campaign?: Campaign;
  data: Dashboard;
  submit: (b: object) => void;
}) {
  return (
    <form
      className="form"
      onSubmit={(e) => {
        const b = values(e);
        submit({
          ...b,
          budget: Number(b.budget),
          spent: Number(b.spent),
          ...(c
            ? { version: c.version }
            : {
                plot: b.plot || null,
                representative: b.representative || null,
              }),
        });
      }}
    >
      <label>
        Campaign name
        <input
          required
          minLength={2}
          maxLength={80}
          name="name"
          defaultValue={c?.name}
          placeholder="Vipingo viewing weekend"
        />
      </label>
      {!c ? (
        <>
          <div className="cols">
            <label>
              Source
              <select name="channel">
                {channels.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Medium
              <select name="medium">
                {media.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="cols">
            <label>
              Destination
              <select name="plot">
                <option value="">Property overview</option>
                {data.plots.map((x) => (
                  <option key={x} value={x}>
                    {x} · {villa(x)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Referral credit
              <select name="representative">
                <option value="">Unattributed</option>
                {data.reps.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <small>
            Source, medium, destination and referral stay fixed so your tracking
            links remain consistent.
          </small>
        </>
      ) : (
        <small>
          {c.channel} · {c.medium} · {c.plot || "Property overview"} ·{" "}
          {c.referral || "Unattributed"}
        </small>
      )}
      <div className="cols">
        <label>
          Budget (KSh)
          <input
            type="number"
            min={0}
            max={2000000000}
            name="budget"
            required
            defaultValue={c?.budget ?? 0}
          />
        </label>
        <label>
          Total spent (KSh)
          <input
            type="number"
            required
            min={0}
            max={2000000000}
            name="spent"
            defaultValue={c?.spent ?? 0}
          />
        </label>
      </div>
      <label>
        Status
        <select name="state" defaultValue={c?.state || "Draft"}>
          {states.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Message draft
        <textarea
          name="copy"
          rows={3}
          maxLength={1200}
          defaultValue={c?.copy}
          placeholder="Explore our villa walkthrough and request a visit."
        />
      </label>
      <small>
        Active campaigns provide a trackable link. Changing status does not
        disable shared links or control external ads.
      </small>
      <button className="pill">
        {c ? "Save campaign" : "Create campaign"}
      </button>
    </form>
  );
}
export function CopyText({ text, label }: { text: string; label: string }) {
  const [result, set] = useState("");
  return (
    <button
      type="button"
      className="m-soft"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Select text to copy");
        }
        setTimeout(() => set(""), 2400);
      }}
    >
      {result === "Copied" ? <Check size={16} /> : <Copy size={16} />}
      {result || label}
    </button>
  );
}
export function CampaignDetails({
  c,
  go,
  edit,
}: {
  c: Campaign;
  go: Go;
  edit: () => void;
}) {
  const url = trackingURL(c, location.origin);
  return (
    <div className="form">
      <div className="m-row">
        <Badge value={c.state} />
        <button className="m-more" onClick={edit}>
          <Pencil size={15} />
          Edit campaign
        </button>
      </div>
      <p>
        {c.channel} · {c.medium} · {c.plot || "Property overview"} ·{" "}
        {c.referral || "Unattributed"}
      </p>
      <div className="breakdown">
        {Object.entries({
          Budget: money(c.budget),
          Spent: money(c.spent),
          Leads: c.leads,
          Qualified: c.qualified,
          "Attended visits": c.attended,
          "Verified sales": c.sales,
          "Cost per lead": c.leads ? money(c.spent / c.leads) : "—",
          "Cost per visit": c.attended
            ? money(c.spent / c.attended)
            : "No visits yet",
          "Outreach logged": c.outreach,
        }).map(([k, v]) => (
          <div className="m-row" key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
      <div className="m-row">
        <More
          label="View leads"
          click={() => go("Leads", { campaign: c.tag })}
        />
        <More
          label={c.opted + " opted in"}
          click={() => go("Audience", { campaign: c.tag })}
        />
      </div>
      {c.state === "Active" ? (
        <>
          {location.hostname === "127.0.0.1" ||
          location.hostname === "localhost" ? (
            <small>Local link · Opens on this computer only.</small>
          ) : null}
          <label>
            Tracking link
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <div className="m-row">
            <CopyText label="Copy link" text={url} />
            <a className="m-more" href={url} target="_blank" rel="noreferrer">
              Preview
              <ArrowUpRight size={17} />
            </a>
          </div>
          {c.copy && (
            <>
              <label>
                Campaign message
                <textarea
                  readOnly
                  rows={4}
                  value={c.copy + "\n" + url}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <CopyText
                label="Copy message and link"
                text={c.copy + "\n" + url}
              />
            </>
          )}
        </>
      ) : (
        <small>
          Activate the campaign to copy its tracking link and message.
        </small>
      )}
    </div>
  );
}
export default function Campaigns({
  data,
  open,
}: {
  data: Dashboard;
  open: (c: Campaign) => void;
}) {
  const [state, set] = useState("All");
  const rows = data.campaigns.filter(
    (c) => state === "All" || state === c.state,
  );
  return (
    <>
      <div className="m-row m-filterline">
        <div className="tabs">
          {["All", ...states].map((s) => (
            <button key={s} aria-pressed={state === s} onClick={() => set(s)}>
              {s}
            </button>
          ))}
        </div>
        <small>
          Lifetime spend · <b>{money(rows.reduce((a, c) => a + c.spent, 0))}</b>
        </small>
      </div>
      <div className="m-campaigns">
        {rows.map((c) => (
          <article className="m-panel" key={c.id}>
            <div className="m-row">
              <span className="m-channel">
                {c.channel} · {c.plot || "All villas"}
              </span>
              <Badge value={c.state} />
            </div>
            <h3>{c.name}</h3>
            <div className="m-row m-spent">
              <b className={c.spent > c.budget ? "late" : ""}>
                {money(c.spent)} spent
              </b>
              <small>of {money(c.budget)}</small>
            </div>
            <progress
              value={Math.min(c.spent, c.budget)}
              max={c.budget || 1}
              aria-label="Budget used"
            />
            <div className="m-result">
              {Object.entries({
                Leads: c.leads,
                Qualified: c.qualified,
                Attended: c.attended,
                Sales: c.sales,
              }).map(([label, count]) => (
                <div key={label}>
                  <b>{count}</b>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <button className="m-more" onClick={() => open(c)}>
              <Link2 size={17} />
              Manage campaign <ArrowRight size={16} />
            </button>
          </article>
        ))}
      </div>
      {!rows.length && (
        <p className="m-panel m-empty">No campaigns in this view.</p>
      )}
      <small>
        Lifetime results use the first recorded campaign. Disputed outcomes are
        excluded from qualifications, visits and sales.
      </small>
    </>
  );
}
