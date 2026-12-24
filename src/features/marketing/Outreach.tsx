import { useState } from "react";
import { values, type Lead, type Save } from "../staff/types";
import { trackingURL, type Campaign } from "./types";
import { CopyText } from "./Campaigns";
export default function Outreach({
  lead,
  save,
  campaigns,
}: {
  lead: Lead;
  save: Save;
  campaigns: Campaign[];
}) {
  const [selection, set] = useState("");
  const [confirm, ask] = useState(false);
  const active = campaigns.filter((c) => c.state === "Active");
  const campaign = active.find((c) => c.id === selection);
  const text = campaign
    ? [campaign.copy, trackingURL(campaign, location.origin)]
        .filter(Boolean)
        .join("\n")
    : "";
  const path = "leads/" + lead.id + "/outreach";
  return (
    <div className="board form">
      <h3>Marketing outreach</h3>
      {active.length ? (
        <form
          onSubmit={(e) =>
            save(path, { ...values(e), version: lead.version, action: "log" })
          }
        >
          <fieldset>
            <label>
              Active campaign
              <select
                required
                name="campaign"
                value={selection}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">Select campaign</option>
                {active.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            {campaign && (
              <>
                <label>
                  Message preview
                  <textarea
                    rows={4}
                    readOnly
                    value={text}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
                <CopyText label="Copy message" text={text} />
                <label>
                  Contact method
                  <select name="contact">
                    {["Call", "WhatsApp", "SMS", "In person"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Outcome
                  <textarea required name="note" maxLength={400} />
                </label>
                <button className="pill">Log outreach</button>
                <small>
                  Records a manual interaction. No message will be sent.
                </small>
              </>
            )}
          </fieldset>
        </form>
      ) : (
        <small>Activate a campaign to record outreach.</small>
      )}
      {confirm ? (
        <>
          <p>Remove this number from the marketing audience?</p>
          <div className="m-row">
            <button className="m-more" onClick={() => ask(false)}>
              Cancel
            </button>
            <button
              className="m-more late"
              onClick={() =>
                save(path, { version: lead.version, action: "withdraw" })
              }
            >
              Confirm opt-out
            </button>
          </div>
        </>
      ) : (
        <button className="m-more late" onClick={() => ask(true)}>
          Record opt-out
        </button>
      )}
    </div>
  );
}
