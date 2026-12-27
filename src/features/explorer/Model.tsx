import { useEffect, useRef, useState } from "react";
import { asset, hasMedia } from "@/lib/client";
import { rooms, type WalkState } from "./route";
import {
  ArrowLeft,
  DoorOpen,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Camera,
  Plus,
  Minus,
  RotateCcw,
  Orbit,
} from "lucide-react";
import { presets, type View } from "./angles";
import type { createVillaViewer } from "./viewer";
import { plotTypes, type PlotType } from "./plots";
export default function Model({
  photos,
  type,
}: {
  photos: () => void;
  type: PlotType;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    viewer = useRef<ReturnType<typeof createVillaViewer> | null>(null);
  const [open, setOpen] = useState(false);
  const [reference, compare] = useState<number>();
  const [walk, travel] = useState<WalkState | null>(null);
  const stop = walk ? rooms[walk.index] : undefined;
  const last = walk && !walk.travelling && walk.index === rooms.length - 1;
  function enter() {
    viewer.current?.enter();
  }
  function jump(index: number) {
    viewer.current?.jump(index);
  }
  function toggle() {
    viewer.current?.toggle();
  }
  function gate(value: boolean) {
    setOpen(value);
    viewer.current?.gate(value);
  }
  const [preset, choose] = useState<View>("Front");
  const photo = walk ? stop?.photo : preset === "Rear" ? 16 : 14;
  const views = Object.keys(presets).filter(
    (name) => name !== "Poolside" || plotTypes[type].pool,
  );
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
        viewer.current = createVillaViewer(
          canvas.current,
          fail,
          (next) => {
            if (!alive) return;
            travel(next);
            if (next) {
              set(false);
              setOpen(true);
            }
          },
          type,
        );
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
  }, [type]);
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
          aria-label={
            walk
              ? "Drag or use arrow keys to look around. Space pauses the walk."
              : "Tap the front door or press Enter to walk inside. Drag to orbit."
          }
          data-room={stop?.label}
          data-travelling={walk?.travelling}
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
            if (!reference && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              if (!e.repeat) {
                if (walk) toggle();
                else enter();
              }
            }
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
              reference === 16
                ? "Rear elevation and kitchen doorway during construction"
                : reference === 14
                  ? "Timber entrance gate"
                  : stop
                    ? stop.label + " during construction"
                    : "Villa front during construction"
            }
          />
        )}
        {state === "ready" && (
          <div className="arrival-options">
            {walk && !reference && (
              <button onClick={reset}>
                <ArrowLeft size={16} />
                Outside
              </button>
            )}
            {!reference && !walk && (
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
            {hasMedia && photo && (
              <>
                <button
                  onClick={() => {
                    spin(false);
                    if (walk?.playing) toggle();
                    compare(reference ? undefined : photo);
                  }}
                >
                  <Camera size={16} />
                  {reference
                    ? "Back to 3D"
                    : walk
                      ? "Site photo"
                      : "Site photos"}
                </button>
                {reference && !walk && reference !== 16 && (
                  <button onClick={() => compare(reference === 14 ? 9 : 14)}>
                    {reference === 14 ? "House front" : "Front gate"}
                  </button>
                )}
              </>
            )}
          </div>
        )}
        <span className="caption" aria-live="polite">
          {stop && walk
            ? reference
              ? reference === 16
                ? "Rear elevation · Site photo"
                : stop.label + " · Site photo"
              : walk.index +
                1 +
                " / " +
                rooms.length +
                " · " +
                (walk.travelling ? "To " : "") +
                stop.label
            : reference === 16
              ? "Rear elevation · Site photo"
              : reference === 14
                ? "Entrance gate · Site photo"
                : reference === 9
                  ? "Villa front · Under construction"
                  : plotTypes[type].title + " · Illustrative"}
        </span>
      </div>
      <div className="row controls" inert={!!reference || state !== "ready"}>
        {walk ? (
          <>
            <select
              aria-label="Room view"
              value={walk.index}
              onChange={(e) => jump(+e.target.value)}
            >
              {rooms.map((room, i) => (
                <option key={room.label} value={i}>
                  {room.label}
                </option>
              ))}
            </select>
            <button
              aria-label="Previous room"
              disabled={walk.index === 0 && !walk.travelling}
              onClick={() => jump(Math.max(0, walk.index - 1))}
            >
              <ChevronLeft />
            </button>
            <button
              className="walk-primary"
              onClick={toggle}
              aria-label={
                walk.playing
                  ? "Pause walk"
                  : last
                    ? "Replay walk"
                    : "Continue walk"
              }
            >
              {walk.playing ? <Pause /> : <Play />}
              {walk.playing ? "Pause" : last ? "Replay" : "Walk"}
            </button>
            <button
              aria-label="Next room"
              disabled={!!last}
              onClick={() => jump(walk.index + 1)}
            >
              <ChevronRight />
            </button>
          </>
        ) : (
          <>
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
            <button className="walk-primary" onClick={enter}>
              <DoorOpen /> Enter villa
            </button>
            <button aria-pressed={spinning} onClick={() => spin(!spinning)}>
              <Orbit /> Spin
            </button>
          </>
        )}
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
        {!walk && (
          <button aria-label="Reset" onClick={reset}>
            <RotateCcw />
          </button>
        )}
      </div>
      <small>
        {walk
          ? "Drag to look around or choose a room. The camera rises from the balcony for a rooftop view. Layout and finishes are illustrative."
          : "Tap the front door to walk inside. Drag to orbit or pinch to zoom. Both villa types share this illustrative model."}
      </small>
    </>
  );
}
