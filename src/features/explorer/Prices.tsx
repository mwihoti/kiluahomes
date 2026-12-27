import { ladder, millions, available, plan, stock } from "@/lib/prices";
import type { Tier } from "@/lib/prices";
import { money, villa } from "@/lib/types";
import type { Open } from "./Nav";
import { availability, type Selection } from "./Selection";

export default function Prices(
  props: Selection & { open: Open; demo: boolean },
) {
  const types = ["S", "L"].map((prefix) => ({
    prefix,
    tiers: ladder(props.plots, prefix),
  }));
  return (
    <div className="prices">
      <p>
        Prices rise as plots sell. Choose an available plot to see its details.
      </p>
      <div className="ladders">
        {types.map(({ prefix, tiers }) => (
          <section key={prefix} aria-label={villa(prefix) + " prices"}>
            <h3>{villa(prefix)}</h3>
          </section>
        ))}
      </div>
    </div>
  );
}
