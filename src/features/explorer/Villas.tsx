import {
  ArrowUpRight,
  BedDouble,
  Bath,
  TreePalm,
  Calculator,
  Map as MapIcon,
} from "lucide-react";
import { villa, type Plot } from "@/lib/types";
import { asset } from "@/lib/client";
import type { Open } from "./Nav";
export default function Villas({
  plots,
  open,
  choose,
  demo,
}: {
  plots: Plot[];
  open: Open;
  choose: (prefix: string) => void;
  demo: boolean;
}) {
  return (
    <section className="wrap villas" id="villas">
      <div className="sectionTitle row">
        <h2>Choose your villa</h2>
        <button className="link" onClick={() => open("Calculator")}>
          <Calculator size={18} />
          Payment calculator
        </button>
      </div>
      <div className="pair">
        {["S", "L"].map((type, i) => {
          const prices = plots
            .filter(
              (p) =>
                p.code.startsWith(type) && p.status === "available" && p.price,
            )
            .map((p) => p.price!);
          return (
            <button
              className="villaCard"
              key={type}
              onClick={() => choose(type)}
            >
              <img src={asset(i ? -1 : 1)} alt="" loading="lazy" />
              <span className="cardBody">
                <span className="cardTitle">{villa(type)}</span>
                <span className="price">
                  {prices.length ? (
                    <>
                      <small>From</small> KSh {Math.min(...prices) / 1000000}M
                    </>
                  ) : (
                    "Check availability"
                  )}
                </span>
                <span className="spec">
                  <span>
                    <BedDouble />3 beds
                  </span>
                  <span>
                    <Bath />3 baths
                  </span>
                  <span>
                    <TreePalm />
                    {i ? "Larger plot" : "Garden"}
                  </span>
                </span>
              </span>
              <span className="circle">
                <ArrowUpRight size={19} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="row fine">
        <span>
          {demo ? "Preview prices and availability are for testing. " : ""}
          Designs and landscaping are illustrative.
        </span>
        <button className="link" onClick={() => open("Estate plan")}>
          <MapIcon size={18} />
          Explore estate plan
        </button>
      </div>
    </section>
  );
}
