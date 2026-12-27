import { useState, useRef, useEffect } from "react";
import { Maximize, Minimize } from "lucide-react";
import { hasMedia } from "@/lib/client";
import type { Open } from "./Nav";
import Ring from "./Ring";
import Model from "./Model";
import Site from "./Site";
import { plotFor, plotTypes, type PlotType } from "./plots";
export default function Walkthrough({
  open,
  prefix,
  model = false,
}: {
  open: Open;
  prefix: string;
  model?: boolean;
}) {
  const enabled = process.env.NEXT_PUBLIC_MODEL !== "off";
  const [view, set] = useState<"photos" | "villa" | "site">(
      hasMedia && !(model && enabled) ? "photos" : "villa",
    ),
    [type, choose] = useState<PlotType>(plotFor(prefix)),
    [full, expand] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!full) return;
    const top = toggle.current
      ?.closest("dialog")
      ?.querySelector<HTMLElement>(".dialogTop");
    if (top) top.inert = true;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        expand(false);
      }
    };
    document.addEventListener("keydown", exit);
    return () => {
      if (top) top.inert = false;
      document.removeEventListener("keydown", exit);
      toggle.current?.focus();
    };
  }, [full]);
  if (!enabled && !hasMedia)
    return (
      <div className="form">
        <button className="pill" onClick={() => open("Gallery")}>
          View photos
        </button>
      </div>
    );
  const fallback = () => (hasMedia ? set("photos") : open("Gallery"));
  return (
    <div className={"tour " + (full ? "full" : "")}>
      <div className="row tourTop">
        <div className="tabs">
          {hasMedia && (
            <button
              aria-pressed={view === "photos"}
              onClick={() => set("photos")}
            >
              Photo tour
            </button>
          )}
          {enabled && (
            <>
              <button
                aria-pressed={view === "villa"}
                onClick={() => set("villa")}
              >
                3D exterior
              </button>
              <button
                aria-pressed={view === "site"}
                onClick={() => set("site")}
              >
                Site in 3D
              </button>
            </>
          )}
        </div>
        <button
          ref={toggle}
          className="circle"
          aria-label={full ? "Exit full screen" : "Full screen"}
          onClick={() => expand(!full)}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      {view === "villa" && (
        <div className="tabs plot-types" role="group" aria-label="Villa option">
          {(Object.keys(plotTypes) as PlotType[]).map((key) => (
            <button
              key={key}
              aria-pressed={type === key}
              onClick={() => choose(key)}
            >
              <span>{plotTypes[key].option}</span> {plotTypes[key].title}
            </button>
          ))}
        </div>
      )}
      {view === "photos" ? (
        <Ring />
      ) : view === "site" ? (
        <Site photos={fallback} />
      ) : (
        <Model key={type} type={type} photos={fallback} />
      )}
      {!full && (
        <div className="summary">
          <button className="link" onClick={() => open("Gallery")}>
            View photos
          </button>
          <button className="pill" onClick={() => open("Visit")}>
            Book a visit
          </button>
        </div>
      )}
    </div>
  );
}
