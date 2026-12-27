import { type Plot, villa } from "@/lib/types";
import { millions } from "@/lib/prices";
export type Selection = {
  plots: Plot[];
  plot?: Plot;
  pick: (code: string) => void;
};
export function availability(p: Plot) {
  return p.status === "unverified"
    ? "Check availability"
    : p.status[0].toUpperCase() + p.status.slice(1);
}
// Only plots that can still be reserved show their price.
export function offer(p: Plot) {
  return p.status === "available" && p.price
    ? millions(p.price)
    : availability(p);
}
export default function SelectionField({
  plots,
  plot,
  pick,
}: {
  plots: Plot[];
  plot?: Plot;
  pick: (code: string) => void;
}) {
  return (
    <label>
      Villa & plot
      <select
        required
        value={plot?.code || ""}
        onChange={(e) => pick(e.target.value)}
      >
        <option value="">Choose a plot</option>
        {["S", "L"].map((t) => (
          <optgroup key={t} label={villa(t)}>
            {plots
              .filter((p) => p.code.startsWith(t))
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} · {villa(p.code)} · {availability(p)}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
