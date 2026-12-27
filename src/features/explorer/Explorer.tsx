"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { type Plot, villa } from "@/lib/types";
import { tracking } from "@/lib/client";
import { Nav, Brand, type Panel } from "./Nav";
import Hero from "./Hero";
import Villas from "./Villas";
import Dialog from "./Dialog";
import Share from "./Share";
import Villa from "./Villa";
import Plan from "./Plan";
import Gallery from "./Gallery";
import Visit from "./Visit";
import Calculator from "./Calculator";
import Prices from "./Prices";
const Walkthrough = dynamic(() => import("./Walkthrough"), {
  loading: () => <div className="form">Opening walkthrough…</div>,
});
export default function Explorer({
  plots,
  demo,
}: {
  plots: Plot[];
  demo: boolean;
}) {
  const [stack, push] = useState<Panel[]>([]),
    [code, select] = useState(""),
    [prefix, type] = useState("S");
  const panel = stack.at(-1),
    plot = plots.find((p) => p.code === code);
  function open(p: Panel) {
    push((old) => [...old, p]);
  }
  function close() {
    push([]);
  }
  function pick(c: string) {
    select(c);
    if (c) type(c[0]);
    history.replaceState(
      null,
      "",
      location.pathname + location.search + (c ? "#" + c : ""),
    );
  }
  useEffect(() => {
    tracking();
    function read() {
      const key = location.hash.slice(1).toUpperCase();
      if (["OVERVIEW", "VILLAS"].includes(key)) {
        return;
      }
      close();
      select(key);
      if (plots.some((p) => p.code === key)) {
        type(key[0]);
        push(["Villa"]);
      }
    }
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [plots]);
  const props = { plot, plots, open, pick, demo };
  const title =
    panel === "Villa"
      ? villa(prefix)
      : panel === "Visit"
        ? "Request a visit"
        : panel === "Calculator"
          ? "Payment calculator"
          : panel === "Prices"
            ? "Prices and payment plan"
            : panel === "Walkthrough"
              ? "360° walkthrough"
              : panel;
  return (
    <div id="overview">
      <Nav open={open} />
      {code && !plot && (
        <div className="warning" role="alert">
          That plot link is unavailable.{" "}
          <button
            onClick={() => {
              pick("");
              open("Estate plan");
            }}
          >
            Choose a plot
          </button>
        </div>
      )}
      <main>
        <Hero open={open} />
        <Villas
          {...props}
          choose={(p, panel = "Villa") => {
            if (!plot || !code.startsWith(p)) pick("");
            type(p);
            open(panel);
          }}
        />
        {plot && (
          <button className="selected pill" onClick={() => open("Estate plan")}>
            Plot {plot.code} · Change
          </button>
        )}
      </main>
      <footer>
        <div className="wrap row">
          <Brand />
          <a href="/privacy">Privacy</a>
          <a href="/staff">Staff sign in</a>
        </div>
      </footer>
      {panel && (
        <Dialog
          key={panel}
          title={title! + (plot ? " · " + plot.code : "")}
          wide={[
            "Walkthrough",
            "3D view",
            "Estate plan",
            "Gallery",
            "Prices",
          ].includes(panel)}
          close={close}
          back={stack.length > 1 ? () => push(stack.slice(0, -1)) : undefined}
        >
          {(panel === "Walkthrough" || panel === "3D view") && (
            <Walkthrough
              open={open}
              prefix={prefix}
              model={panel === "3D view"}
            />
          )}
          {panel === "Villa" && <Villa prefix={prefix} {...props} />}
          {panel === "Estate plan" && <Plan {...props} />}
          {panel === "Visit" && <Visit {...props} />}
          {panel === "Calculator" && <Calculator key={code} {...props} />}
          {panel === "Prices" && <Prices {...props} />}
          {panel === "Share" && <Share code={plot?.code} />}
          {panel === "Gallery" && <Gallery />}
        </Dialog>
      )}
    </div>
  );
}
