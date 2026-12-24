import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { asset } from "@/lib/client";
import catalogue from "@/lib/media.json";
import { stops, wrap } from "./angles";
const frames = stops.map((id) => catalogue.find((m) => m.id === id)!);
export default function Ring() {
  const [pos, set] = useState(0),
    [drag, dragging] = useState(false),
    [play, spin] = useState(false),
    [zoom, scale] = useState(1);
  const origin = useRef([0, 0, 0]);
  const current = wrap(Math.round(pos), frames.length);
  const visible = Array.from({ length: 5 }, (_, i) => Math.round(pos) + i - 2);
  const pointers = useRef(new Map<number, number[]>());
  const pinch = useRef([1, 1]);
  function distance() {
    const [a, b] = Array.from(pointers.current.values());
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  }
  const move = (n: number) => {
    spin(false);
    if (Math.abs(n) > 1) {
      dragging(true);
      requestAnimationFrame(() => requestAnimationFrame(() => dragging(false)));
    }
    set(Math.round(pos) + n);
  };
  const magnify = (n: number) => scale(Math.min(2, Math.max(0.8, n)));
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") set((p) => Math.round(p) + 1);
    }, 3000);
    return () => clearInterval(id);
  }, [play]);
  function end(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) {
      dragging(false);
      set((p) => Math.round(p));
    } else {
      const [[x, y]] = pointers.current.values();
      origin.current = [x, pos, y];
    }
  }
  return (
    <>
      <div
        className="ring"
        tabIndex={0}
        aria-label="Photo circle. Drag or use left and right arrows."
        role="group"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
          if (e.key === "+") magnify(zoom + 0.1);
          if (e.key === "-") magnify(zoom - 0.1);
        }}
        onPointerDown={(e) => {
          spin(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
          origin.current = [e.clientX, pos, e.clientY];
          dragging(true);
          if (pointers.current.size === 2) pinch.current = [distance(), zoom];
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return;
          pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
          if (pointers.current.size === 2) {
            magnify((pinch.current[1] * distance()) / pinch.current[0]);
            return;
          }
          set(
            origin.current[1] +
              (origin.current[0] - e.clientX) /
                (e.currentTarget.clientWidth * 0.52),
          );
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <div
          className="wheel"
          style={{
            transform: "translateZ(var(--radius)) rotateY(" + pos * 30 + "deg)",
            transition: drag ? "none" : undefined,
          }}
        >
          {visible.map((i) => {
            const m = frames[wrap(i, frames.length)];
            return (
              <div
                className="frame"
                aria-hidden={i !== Math.round(pos)}
                key={i}
                style={{
                  backgroundImage:
                    m.height > m.width ? "url(" + asset(m.id) + ")" : undefined,
                  transform:
                    "rotateY(" +
                    -i * 30 +
                    "deg) translateZ(calc(-1 * var(--radius)))",
                }}
              >
                <img
                  src={asset(m.id)}
                  alt={m.title}
                  draggable={false}
                  style={{
                    transform: "scale(" + zoom + ")",
                    objectFit: m.height > m.width ? "contain" : "cover",
                  }}
                />
              </div>
            );
          })}
        </div>
        <span className="caption" aria-live="polite">
          {current + 1} / 12 · {frames[current].title}
        </span>
      </div>
      <div className="row controls">
        <button aria-label="Previous stop" onClick={() => move(-1)}>
          <ArrowLeft />
        </button>
        <button
          aria-label={play ? "Pause" : "Play"}
          onClick={() => spin(!play)}
        >
          {play ? <Pause /> : <Play />}
        </button>
        <button aria-label="Next stop" onClick={() => move(1)}>
          <ArrowRight />
        </button>
        <select
          aria-label="Jump to stop"
          value={current}
          onChange={(e) => {
            let d = +e.target.value - current;
            move(d > 6 ? d - 12 : d < -6 ? d + 12 : d);
          }}
        >
          {frames.map((f, i) => (
            <option key={i} value={i}>
              {f.title}
            </option>
          ))}
        </select>
        <button aria-label="Zoom out" onClick={() => magnify(zoom - 0.2)}>
          <Minus />
        </button>
        <button aria-label="Zoom in" onClick={() => magnify(zoom + 0.2)}>
          <Plus />
        </button>
        <button
          aria-label="Reset"
          onClick={() => {
            move(-Math.round(pos));
            scale(1);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <small>
        Drag to turn through linked site photos. Each image shows a separate
        viewpoint.
      </small>
    </>
  );
}
