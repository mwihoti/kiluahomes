import { hasMedia } from "@/lib/client";
import { useState } from "react";
import { values, type Save, time } from "./types";
import { type Plot, localDay } from "@/lib/types";
export type Register = {
  plots: Plot[];
  history: {
    code: string;
    actor: string;
    created: string;
    reason: string;
    previous: Plot;
  }[];
};
export default function Inventory({
  register,
  save,
  demo,
}: {
  register: Register;
  save: Save;
  demo: boolean;
}) {
  const [code, set] = useState("");
  const plot = register.plots.find((p) => p.code === code);
  return (
    <div className="workspace">
      <div className="board form">
        <h3>Plot register</h3>
        <label>
          Plot
          <select value={code} onChange={(e) => set(e.target.value)}>
            <option value="">Choose a plot</option>
            {register.plots.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} · {p.status}
                {p.enquiry_only
                  ? " · enquiries only"
                  : p.published
                    ? ""
                    : " · draft"}
                {!p.expires || Date.parse(p.expires) < Date.now() + 604800000
                  ? " · review due"
                  : ""}
              </option>
            ))}
          </select>
        </label>
        {demo && hasMedia && (
          <a
            className="link"
            href="/assets/24.webp"
            target="_blank"
            rel="noreferrer"
          >
            Review source brochure
          </a>
        )}
        {register.history
          .filter((h) => h.code === code)
          .map((h, i) => (
            <div key={i}>
              <strong>
                {time(h.created)} · {h.actor}
              </strong>
              <p>{h.reason}</p>
              <small>
                Previous · {h.previous.status} · {h.previous.price} KSh · v
                {h.previous.version}
              </small>
            </div>
          ))}
      </div>
      {plot && (
        <form
          key={plot.code + plot.version}
          className="board form"
          onSubmit={(e) => {
            const b = values(e);
            save(
              "plots/" + code,
              {
                ...b,
                price: +b.price,
                minimum: +b.minimum,
                months: +b.months,
                published: !!b.published,
                version: plot.version,
              },
              "PATCH",
            );
          }}
        >
          <h3>
            {code} · Version {plot.version}
          </h3>
          <label>
            Status
            <select name="status" defaultValue={plot.status}>
              {["unverified", "available", "reserved", "sold"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Reservation receipt
            <input name="receipt" />
          </label>
          <label>
            Price in KSh
            <input
              name="price"
              type="number"
              min="1"
              required
              defaultValue={plot.price || ""}
            />
          </label>
          <div className="cols">
            <label>
              Minimum %
              <input
                type="number"
                name="minimum"
                min="1"
                max="99"
                required
                defaultValue={plot.minimum || ""}
              />
            </label>
            <label>
              Months
              <input
                name="months"
                type="number"
                min="1"
                max="120"
                required
                defaultValue={plot.months || ""}
              />
            </label>
          </div>
          <label>
            Review expiry
            <input
              type="date"
              name="expires"
              required
              defaultValue={
                plot.expires ? localDay(new Date(plot.expires)) : ""
              }
            />
          </label>
          <label>
            Evidence or reason
            <input name="reason" required />
          </label>
          <label className="check">
            <input
              type="checkbox"
              name="published"
              defaultChecked={plot.published}
            />
            Approve for listing
          </label>
          <button className="pill">Save version</button>
        </form>
      )}
    </div>
  );
}
