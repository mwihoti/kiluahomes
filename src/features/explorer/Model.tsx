import { useEffect, useRef, useState } from "react";
import { asset, hasMedia } from "@/lib/client";
import { Camera, Plus, Minus, RotateCcw, Orbit } from "lucide-react";
import { presets, type View } from "./angles";
import type { createVillaViewer } from "./viewer";
export default function Model({ photos }: { photos: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    viewer = useRef<ReturnType<typeof createVillaViewer> | null>(null);
  const [open, setOpen] = useState(false);
  const [reference, compare] = useState<14 | 9>();
  function gate(value: boolean) {
    setOpen(value);
    viewer.current?.gate(value);
  }
  const [preset, choose] = useState<View>("Front");
  const [spinning, set] = useState(false),
    [state, load] = useState("loading");
  useEffect(() => {
    let alive = true;
    const fail = () => {
      if (alive) load("failed");
    };
    const timer = setTimeout(fail, 10000);
    import("./viewer")
      .then(({ createVillaViewer }) => {
        if (!alive || !canvas.current) return;
        viewer.current = createVillaViewer(canvas.current, fail);
        clearTimeout(timer);
        load("ready");
      })
      .catch(fail);
    return () => {
      alive = false;
      clearTimeout(timer);
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, []);
  function spin(v: boolean) {
    set(v);
    viewer.current?.spin(v);
  }
  function reset() {
    spin(false);
    choose("Front");
    compare(undefined);
    gate(false);
    viewer.current?.view("Front");
  }
  return (
    <>
      <div className="model">
        <canvas
          tabIndex={reference ? -1 : 0}
          aria-label="Rotate with arrow keys. Use plus and minus to zoom."
          ref={canvas}
          onKeyDown={(e) => {
            const keys: Record<string, [number, number, number?]> = {
              ArrowLeft: [-0.15, 0],
              ArrowRight: [0.15, 0],
              ArrowUp: [0, -0.12],
              ArrowDown: [0, 0.12],
              "+": [0, 0, 0.88],
              "-": [0, 0, 1.12],
            };
            if (Object.hasOwn(keys, e.key)) {
              e.preventDefault();
              viewer.current?.adjust(...keys[e.key]);
            }
            if (e.key === "Home") reset();
          }}
        />
        {state !== "ready" && (
          <div className="fallback">
            {state === "failed" ? (
              <button className="pill white" onClick={photos}>
                View photos
              </button>
            ) : (
              "Loading villa…"
            )}
          </div>
        )}
        {reference && (
          <img
            className="site-reference"
            src={asset(reference)}
            alt={
              reference === 14
                ? "Timber entrance gate"
                : "Villa front during construction"
            }
          />
        )}
        {state === "ready" && (
          <div className="arrival-options">
            {!reference && (
              <button
                aria-pressed={open}
                onClick={() => {
                  spin(false);
                  const arrival = preset === "Entrance" ? "Entrance" : "Front";
                  choose(arrival);
                  viewer.current?.view(arrival);
                  gate(!open);
                }}
              >
                {open ? "Close gate" : "Open gate"}
              </button>
            )}
            {hasMedia && (
              <>
                <button
                  onClick={() => {
                    spin(false);
                    compare(reference ? undefined : 14);
                  }}
                >
                  <Camera size={16} />
                  {reference ? "Back to 3D" : "Site photos"}
                </button>
                {reference && (
                  <button onClick={() => compare(reference === 14 ? 9 : 14)}>
                    {reference === 14 ? "House front" : "Front gate"}
                  </button>
                )}
              </>
            )}
          </div>
        )}
        <span className="caption">
          {reference === 14
            ? "Entrance gate · Site photo"
            : reference === 9
              ? "Villa front · Under construction"
              : "Illustrative model"}
        </span>
      </div>
      <div className="row controls" inert={!!reference || state !== "ready"}>
        <select
          aria-label="Camera view"
          value={preset}
          onChange={(e) => {
            spin(false);
            choose(e.target.value as View);
            gate(e.target.value === "Entrance");
            viewer.current?.view(e.target.value as View);
          }}
        >
          {Object.keys(presets).map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button aria-pressed={spinning} onClick={() => spin(!spinning)}>
          <Orbit /> Spin
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => viewer.current?.adjust(0, 0, 0.87)}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => viewer.current?.adjust(0, 0, 1.15)}
        >
          <Minus />
        </button>
        <button aria-label="Reset" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
      <small>
        Drag to orbit, pinch to zoom. Both villa types share this concept.
        Elevations, pool and landscaping are approximate.
      </small>
    </>
  );
}
