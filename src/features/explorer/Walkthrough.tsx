import { useState, useRef, useEffect } from "react";
import { Maximize, Minimize } from "lucide-react";
import { hasMedia } from "@/lib/client";
import type { Open } from "./Nav";
import Ring from "./Ring";
import Model from "./Model";
export default function Walkthrough({ open }: { open: Open }) {
  const enabled = process.env.NEXT_PUBLIC_MODEL !== "off";
  const [photos, set] = useState(hasMedia),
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
  return (
    <div className={"tour " + (full ? "full" : "")}>
      <div className="row tourTop">
        <div className="tabs">
          {hasMedia && (
            <button aria-pressed={photos} onClick={() => set(true)}>
              Photo tour
            </button>
          )}
          {enabled && (
            <button aria-pressed={!photos} onClick={() => set(false)}>
              3D exterior
            </button>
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
      {photos ? (
        <Ring />
      ) : (
        <Model photos={() => (hasMedia ? set(true) : open("Gallery"))} />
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
