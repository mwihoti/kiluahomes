import { money, villa } from "@/lib/types";
import { asset } from "@/lib/client";
import type { Open } from "./Nav";
import SelectionField, { type Selection } from "./Selection";
export default function Villa(
  props: Selection & { prefix: string; open: Open; demo: boolean },
) {
  const { prefix, open, plot } = props;
  const large = prefix === "L";
  return (
    <div className="form">
      <img
        className="villaImage"
        src={asset(large ? 3 : 1)}
        alt={villa(prefix) + " illustration"}
      />
      <p>
        Three bedrooms, three bathrooms, open-plan living and dining, and{" "}
        {large ? "extra garden space on a larger plot." : "a private garden."}
      </p>
      <SelectionField
        {...props}
        plots={props.plots.filter((p) => p.code.startsWith(prefix))}
      />
      {plot?.price && plot.status === "available" && (
        <div className="summary">
          {props.demo ? "Example price" : "Villa price"}
          <strong>{money(plot.price)}</strong>
        </div>
      )}
      <button className="pill" onClick={() => open("Walkthrough")}>
        360° walkthrough
      </button>
      <button className="pill" onClick={() => open("3D view")}>
        View in 3D
      </button>
      <div className="summary">
        <button className="link" onClick={() => open("Estate plan")}>
          Estate plan
        </button>
        <button className="link" onClick={() => open("Visit")}>
          Enquire
        </button>
      </div>
    </div>
  );
}
