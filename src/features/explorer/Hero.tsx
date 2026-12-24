import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Images, MapPin } from "lucide-react";
import { asset, hasMedia } from "@/lib/client";
import type { Open } from "./Nav";
const slides = hasMedia ? [-1, 9, 10, 11, 0] : [-1];
const labels = [
  "Artist’s impression",
  "Front elevation",
  "Living area",
  "Rooftop terrace",
  "Aerial view",
];
export function SpinIcon() {
  return (
    <svg
      width="28"
      height="26"
      viewBox="0 0 32 28"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 14c0 4 5 7 13 7m-3-3 3 3-3 3M21 20.5c5-1 9-3 9-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 10c7-5 24-3 24 4M7 6l-1 4 5 1"
        stroke="currentColor"
        strokeWidth="1.7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export default function Hero({ open }: { open: Open }) {
  const [index, set] = useState(0),
    start = useRef(0);
  const move = (d: number) =>
    set((i) => (i + d + slides.length) % slides.length);
  return (
    <section
      className="hero"
      aria-label="Kilua Homes highlights"
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = start.current - e.changedTouches[0].clientX;
        if (Math.abs(dx) > 65) move(Math.sign(dx));
      }}
    >
      <img
        key={index}
        className="scene"
        fetchPriority="high"
        src={asset(slides[index])}
        alt={labels[index]}
      />
      <div className="wrap heroInner">
        <div className="heroCopy">
          <div className="location">
            <MapPin size={18} />
            Kuruwitu, Vipingo
          </div>
          <h1>Kilua Homes</h1>
          <p>Three-bedroom villas on the Kenyan coast</p>
          <div className="row heroButtons">
            <button className="pill white" onClick={() => open("Walkthrough")}>
              <SpinIcon />
              360° walkthrough
            </button>
            {hasMedia && (
              <button className="pill glass" onClick={() => open("Gallery")}>
                <Images size={19} />
                View gallery
              </button>
            )}
          </div>
        </div>
        <div className="heroFoot row">
          {slides.length > 1 && (
            <div className="row counter">
              <span>0{index + 1}</span>
              <div className="bar">
                {slides.map((_, i) => (
                  <button
                    aria-label={labels[i]}
                    key={i}
                    className={i === index ? "lit" : ""}
                    onClick={() => set(i)}
                  />
                ))}
              </div>
              05
            </div>
          )}
          <div className="row pager">
            <span aria-live="polite">{labels[index]}</span>
            {slides.length > 1 && (
              <>
                <button
                  className="circle glass"
                  aria-label="Previous slide"
                  onClick={() => move(-1)}
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  className="circle glass"
                  aria-label="Next slide"
                  onClick={() => move(1)}
                >
                  <ArrowRight size={20} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
