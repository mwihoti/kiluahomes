import { ArrowUpRight, Menu, Share2, X } from "lucide-react";
import { useState } from "react";
export type Panel =
  | "Walkthrough"
  | "3D view"
  | "Estate plan"
  | "Gallery"
  | "Calculator"
  | "Prices"
  | "Visit"
  | "Share"
  | "Villa"
  | "Privacy";
export type Open = (panel: Panel) => void;
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Kilua Homes home">
      <img src="/palm.svg" alt="" width="46" height="46" />
      Kilua Homes
    </a>
  );
}
export function Nav({ open }: { open: Open }) {
  const [menu, toggle] = useState(false);
  const links = ["Overview", "Villas", "Estate plan", "Gallery"] as const;
  return (
    <header>
      <div className="wrap topbar">
        <Brand />
        <nav className={menu ? "expanded" : ""} aria-label="Main navigation">
          {links.map((link) =>
            link === "Overview" || link === "Villas" ? (
              <a
                key={link}
                onClick={(e) => {
                  e.preventDefault();
                  toggle(false);
                  document.getElementById(link.toLowerCase())?.scrollIntoView();
                }}
                href={link === "Overview" ? "#overview" : "#villas"}
              >
                {link}
              </a>
            ) : (
              <button
                key={link}
                onClick={() => {
                  toggle(false);
                  open(link);
                }}
              >
                {link}
              </button>
            ),
          )}
          <button
            className="mobileShare"
            onClick={() => {
              toggle(false);
              open("Share");
            }}
          >
            Share link
          </button>
        </nav>
        <div className="row actions">
          <button
            aria-label="Share"
            className="circle share"
            onClick={() => open("Share")}
          >
            <Share2 size={19} />
          </button>
          <button className="pill" onClick={() => open("Visit")}>
            Book a visit <ArrowUpRight size={18} />
          </button>
          <button
            className="hamburger circle"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
