import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Grid2X2 } from "lucide-react";
import catalogue from "@/lib/media.json";
import { asset, hasMedia } from "@/lib/client";
export default function Gallery() {
  const [filter, set] = useState("All"),
    [index, show] = useState(-1);
  const photos = hasMedia
    ? catalogue.filter(
        (m) => m.id !== 24 && (filter === "All" || m.category === filter),
      )
    : [{ id: -1, title: "Villa concept", category: "Concept" }];
  const move = (delta: number) =>
    show((i) => (i + delta + photos.length) % photos.length);
  useEffect(() => {
    if (index < 0) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, photos.length]);
  if (index >= 0)
    return (
      <div className="single">
        <img src={asset(photos[index].id)} alt={photos[index].title} />
        <div className="row">
          <button
            className="circle"
            aria-label="Return to grid"
            onClick={() => show(-1)}
          >
            <Grid2X2 size={18} />
          </button>
          <span>
            {photos[index].title} · {index + 1}/{photos.length}
          </span>
          <button
            className="circle"
            aria-label="Previous photo"
            onClick={() => move(-1)}
          >
            <ArrowLeft />
          </button>
          <button
            className="circle"
            aria-label="Next photo"
            onClick={() => move(1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    );
  return (
    <div className="gallery">
      {hasMedia && (
        <div className="tabs">
          {[
            "All",
            "Concept",
            "Estate",
            "Arrival",
            "Inside",
            "Construction",
          ].map((t) => (
            <button key={t} aria-pressed={t === filter} onClick={() => set(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="galleryGrid">
        {photos.map((m, i) => (
          <button key={m.id} onClick={() => show(i)}>
            <img src={asset(m.id)} alt="" loading="lazy" />
            {m.title}
          </button>
        ))}
      </div>
      <small>
        Illustrations show proposed finishes. Site photo dates are awaiting
        verification.
      </small>
    </div>
  );
}
