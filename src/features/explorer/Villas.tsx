import {
  ArrowUpRight,
  BedDouble,
  Bath,
  TreePalm,
  Calculator,
  Tag,
  Map as MapIcon,
  Box,
} from "lucide-react";
import { villa, type Plot } from "@/lib/types";
import { asset } from "@/lib/client";
import { ladder, millions, available, stock } from "@/lib/prices";
import type { Open, Panel } from "./Nav";
import { plotFor, plotTypes } from "./plots";
export default function Villas({
  plots,
  open,
  choose,
  demo,
}: {
  plots: Plot[];
  open: Open;
  choose: (prefix: string, panel?: Panel) => void;
  demo: boolean;
}) {
  return (
    <section className="wrap villas" id="villas">
      <div className="sectionTitle row">
        <h2>Choose your villa</h2>
        <div className="row priceLinks">
          <button className="link" onClick={() => open("Prices")}>
            <Tag size={18} />
            All prices
          </button>
          <button className="link" onClick={() => open("Calculator")}>
            <Calculator size={18} />
            Payment calculator
          </button>
        </div>
      </div>
      <div className="pair">
        {["S", "L"].map((type, i) => {
          const tiers = ladder(plots, type),
            steps = available(tiers),
            { left, sold } = stock(tiers);
          return (
            <div className="villaOption" key={type}>
              <button className="villaCard" onClick={() => choose(type)}>
                <img src={asset(i ? -1 : 1)} alt="" loading="lazy" />
                <span className="cardBody">
                  <span className="cardTitle">{villa(type)}</span>
                  <span className="price">
                    {steps.length ? (
                      <>
                        <small>From</small> {millions(steps[0].price)}
                      </>
                    ) : (
                      "Check availability"
                    )}
                  </span>
                  {steps.length > 0 && (
                    <span className="stock">
                      {left} left · {sold} sold
                    </span>
                  )}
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
              <button className="link" onClick={() => choose(type, "3D view")}>
                <Box size={18} />
                {plotTypes[plotFor(type)].option} in 3D
              </button>
            </div>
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
