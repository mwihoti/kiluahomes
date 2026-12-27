import { useEffect, useRef, useState } from "react";
import { Minus, Orbit, Pause, Play, Plus, Video } from "lucide-react";
import type { createSiteViewer, SiteState } from "./siteViewer";
import { videoLength } from "./siteRoute";

const source =
  "https://kiluahomes.co.ke/__l5e/assets-v1/72cd62c2-7d54-48c6-9ece-a78d76fd7c82/kilua-site-walkthrough.mp4";

export default function Site({ photos }: { photos: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null),
    viewer = useRef<ReturnType<typeof createSiteViewer> | null>(null);
  const latest = useRef(0);
  const [state, load] = useState("loading"),
    [inset, show] = useState(false),
    [missing, lose] = useState(false),
    [attempt, retry] = useState(0);
  const [{ time, playing, orbiting }, update] = useState<SiteState>({
    time: 0,
    playing: false,
    orbiting: false,
  });
  useEffect(() => {
    let alive = true;
    const fail = () => {
      if (alive) load("failed");
    };
    // Decoding video can crash some graphics drivers, which also ends the 3D
    // view. Rebuild it once without the video before giving up.
    const recover = () => {
      if (!alive) return;
      if (attempt) return fail();
      lose(true);
      latest.current = 0;
      load("loading");
      update({ time: 0, playing: false, orbiting: false });
      retry(1);
    };
    const timer = setTimeout(fail, 10000);
    import("./siteViewer")
      .then(({ createSiteViewer }) => {
        if (!alive || !canvas.current) return;
        viewer.current = createSiteViewer(
          canvas.current,
          recover,
          (next) => {
            if (!alive) return;
            latest.current = next.time;
            update(next);
            if (!next.playing) video.current?.pause();
          },
          () => {
            const clip = video.current;
            return clip && !clip.paused && clip.readyState > 2
              ? clip.currentTime
              : null;
          },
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
  }, [attempt]);
  // The original clip loads only on request and joins at the current moment.
  function join() {
    const clip = video.current;
    if (!clip) return;
    clip.currentTime = latest.current;
    if (playing) clip.play().catch(() => {});
  }
  function toggle() {
    const start = viewer.current?.play(!playing);
    const clip = video.current;
    if (!clip || playing || start === undefined) return;
    clip.currentTime = start;
    clip.play().catch(() => {});
  }
  function seek(value: number) {
    viewer.current?.seek(value);
    if (video.current) video.current.currentTime = value;
  }
  return (
    <>
      <div className="model">
        <canvas
          key={attempt}
          ref={canvas}
          tabIndex={0}
          aria-label="3D model of the villa under construction. Drag or use arrow keys to look around. Space plays the video route."
          data-time={time.toFixed(1)}
          data-playing={playing}
          onKeyDown={(e) => {
            const keys: Record<string, [number, number, number?]> = {
              ArrowLeft: [-0.12, 0],
              ArrowRight: [0.12, 0],
              ArrowUp: [0, orbiting ? -0.1 : 0.1],
              ArrowDown: [0, orbiting ? 0.1 : -0.1],
              "+": [0, 0, -6],
              "-": [0, 0, 6],
            };
            if (Object.hasOwn(keys, e.key)) {
              e.preventDefault();
              viewer.current?.adjust(...keys[e.key]);
            }
            if (e.key === " ") {
              e.preventDefault();
              if (!e.repeat) toggle();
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
              "Loading site…"
            )}
          </div>
        )}
        {!missing && inset && (
          <video
            className="site-clip"
            ref={video}
            src={source}
            muted
            playsInline
            preload="metadata"
            hidden={orbiting || state !== "ready"}
            onLoadedMetadata={join}
            aria-label="Original site video"
            onError={() => lose(true)}
          />
        )}
        {state === "ready" && !missing && !orbiting && (
          <div className="arrival-options">
            <button aria-pressed={inset} onClick={() => show(!inset)}>
              <Video size={16} />
              {inset ? "Hide video" : "Compare with video"}
            </button>
          </div>
        )}
        <span className="caption">Site under construction · 3D model</span>
      </div>
      <div className="row controls" inert={state !== "ready"}>
        <button className="walk-primary" onClick={toggle}>
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play route"}
        </button>
        <input
          className="site-time"
          type="range"
          min={0}
          max={videoLength}
          step={0.1}
          value={time}
          aria-label="Position in the video"
          aria-valuetext={Math.round(time) + " seconds"}
          onChange={(e) => seek(+e.target.value)}
        />
        <button
          aria-pressed={orbiting}
          onClick={() => viewer.current?.orbit(!orbiting)}
        >
          <Orbit /> Orbit site
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => viewer.current?.adjust(0, 0, -6)}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => viewer.current?.adjust(0, 0, 6)}
        >
          <Minus />
        </button>
      </div>
      <small>
        Modelled by eye from the site video and photos, not a laser scan. Drag
        to look around at any moment. Sizes and distances are approximate.{" "}
        {missing && (
          <a href={source} target="_blank" rel="noreferrer">
            Watch the original video
          </a>
        )}
      </small>
    </>
  );
}
