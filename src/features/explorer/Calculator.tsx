import { useState } from "react";
import { money } from "@/lib/types";
import { payments } from "@/lib/terms";
import SelectionField, { type Selection } from "./Selection";
import type { Open } from "./Nav";
export default function Calculator(
  props: Selection & { open: Open; demo: boolean },
) {
  const p = props.plot;
  const [pct, setPct] = useState(p?.minimum || 15),
    [months, setMonths] = useState(p?.months || 15);
  const terms =
    p?.price && p.months && p.minimum && p.status === "available"
      ? payments(p.price, pct, months)
      : null;
  return (
    <div className="form">
      <SelectionField {...props} />
      {terms && p ? (
        <>
          <div className="summary">
            <span>Villa price</span>
            <strong>{money(p.price!)}</strong>
          </div>
          <label>
            Deposit · {pct}%
            <input
              type="range"
              min={p.minimum!}
              max={100}
              value={pct}
              onChange={(e) => setPct(+e.target.value)}
            />
          </label>
          <label>
            Payment period · {months} months
            <input
              type="range"
              min={1}
              max={p.months!}
              value={months}
              onChange={(e) => setMonths(+e.target.value)}
            />
          </label>
          <div className="breakdown">
            {Object.entries({
              Deposit: terms.deposit,
              Balance: terms.balance,
              "Monthly payment": terms.monthly,
              "Final payment": terms.last,
            }).map(([key, n]) => (
              <div className="summary" key={key}>
                {key}
                <strong>{money(n)}</strong>
              </div>
            ))}
          </div>
          <small>
            {props.demo ? "Example terms for preview. " : ""}Excludes upgrades,
            financing, legal and survey costs.
          </small>
        </>
      ) : (
        <p>
          Select an available plot to see its payment terms, or{" "}
          <button className="link" onClick={() => props.open("Prices")}>
            compare all prices
          </button>
          .
        </p>
      )}
      <button className="pill" onClick={() => props.open("Visit")}>
        Request a visit
      </button>
    </div>
  );
}
