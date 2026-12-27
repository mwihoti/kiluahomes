import { ladder, millions, available, plan, stock } from "@/lib/prices";
import type { Tier } from "@/lib/prices";
import { money, villa } from "@/lib/types";
import type { Open } from "./Nav";
import { availability, type Selection } from "./Selection";

function Step({ tier, plot, choose }: StepProps) {
  return (
    <li className={"step " + tier.state.replace(" ", "-")}>
      <div className="summary">
        <strong>{millions(tier.price)}</strong>
        <span className="state">{tier.state}</span>
      </div>
      <small>
        {tier.left} of {tier.plots.length} left
      </small>
      <div className="codes">
        {tier.plots.map((p) => (
          <button
            key={p.code}
            className={p.status}
            aria-pressed={plot?.code === p.code}
            aria-label={p.code + " " + availability(p)}
            disabled={p.status !== "available"}
            onClick={() => choose(p.code)}
          >
            {p.code}
          </button>
        ))}
      </div>
    </li>
  );
}
type StepProps = {
  tier: Tier;
  plot: Selection["plot"];
  choose: (code: string) => void;
};

function Payments({ tiers }: { tiers: Tier[] }) {
  const rows = available(tiers).flatMap((tier) => {
    const terms = plan(tier);
    return terms ? [{ tier, terms }] : [];
  });
  if (!rows.length) return null;
  return (
    <table className="terms">
      <thead>
        <tr>
          <th scope="col">Price</th>
          <th scope="col">Deposit</th>
          <th scope="col">Monthly</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ tier, terms }) => (
          <tr key={tier.price}>
            <th scope="row">{millions(tier.price)}</th>
            <td>
              {money(terms.deposit)}
              <small>{terms.percent}%</small>
            </td>
            <td>
              {money(Math.round(terms.monthly))}
              <small>{terms.months} months</small>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Prices(
  props: Selection & { open: Open; demo: boolean },
) {
  function choose(code: string) {
    props.pick(code);
    props.open("Villa");
  }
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
            {tiers.length ? (
              <>
                <small>
                  {stock(tiers).left} left · {stock(tiers).sold} sold
                </small>
                <ol>
                  {tiers.map((tier) => (
                    <Step
                      key={tier.price}
                      tier={tier}
                      plot={props.plot}
                      choose={choose}
                    />
                  ))}
                </ol>
                <Payments tiers={tiers} />
              </>
            ) : (
              <p>Ask the team for current prices.</p>
            )}
            {prefix === "L" && (
              <small>A 4-bedroom upgrade is available at extra cost.</small>
            )}
          </section>
        ))}
      </div>
      <small>
        {props.demo ? "Preview prices for testing. " : ""}
        Excludes upgrades, financing, legal and survey costs.
      </small>
      <div className="summary">
        <button className="link" onClick={() => props.open("Calculator")}>
          Payment calculator
        </button>
        <button className="pill" onClick={() => props.open("Visit")}>
          Book a visit
        </button>
      </div>
    </div>
  );
}
