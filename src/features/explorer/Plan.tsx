import { useState } from "react";
import { asset, hasMedia } from "@/lib/client";
import SelectionField, {
  availability,
  offer,
  type Selection,
} from "./Selection";
import type { Open } from "./Nav";
export default function Plan(props: Selection & { open: Open }) {
  const [mode, set] = useState(hasMedia ? "Plan" : "List");
  const [zoom, level] = useState(1);
  return (
    <div className="plan">
      <div className="tabs">
        {(hasMedia ? ["Plan", "Aerial", "List"] : ["List"]).map((m) => (
          <button aria-pressed={mode === m} key={m} onClick={() => set(m)}>
            {m}
          </button>
        ))}
      </div>
      {mode === "List" ? (
        <div className="plotList">
          {props.plots.map((p) => (
            <button
              key={p.code}
              aria-pressed={props.plot === p}
              onClick={() => props.pick(p.code)}
            >
              <b>{p.code}</b>
              {offer(p)}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="map">
            <div style={{ width: zoom * 100 + "%" }}>
              <img
                src={asset(mode === "Plan" ? 2 : 0)}
                alt={
                  mode === "Plan"
                    ? "Indicative master plan"
                    : "Aerial photograph of the estate"
                }
              />
              {mode === "Plan" &&
                props.plots.map((p) => (
                  <button
                    key={p.code}
                    aria-label={p.code + " " + availability(p)}
                    title={p.code + " · " + offer(p)}
                    aria-pressed={p.code === props.plot?.code}
                    className={p.status}
                    onClick={() => props.pick(p.code)}
                    style={{ left: p.x / 16 + "%", top: p.y / 9 + "%" }}
                  >
                    {p.code}
                  </button>
                ))}
            </div>
          </div>
          <div className="row mapTools">
            <small>
              Indicative {mode.toLowerCase()} · Select from the list for current
              status.
            </small>
            <button
              className="circle"
              aria-label="Zoom out"
              onClick={() => level(Math.max(1, zoom - 0.5))}
            >
              −
            </button>
            <button
              className="circle"
              aria-label="Zoom in"
              onClick={() => level(Math.min(3, zoom + 0.5))}
            >
              +
            </button>
          </div>
        </>
      )}
      <div className="planFoot">
        <SelectionField {...props} />
        <button className="pill" onClick={() => props.open("Visit")}>
          Enquire
        </button>
      </div>
    </div>
  );
}
