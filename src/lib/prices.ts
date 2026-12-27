import { payments } from "./terms";
import type { Plot } from "./types";

// Prices step up as plots sell. Each tier is the plots sharing one price.
export type Tier = {
  price: number;
  plots: Plot[];
  sold: number;
  left: number;
  state: "sold out" | "reserved" | "current" | "later";
};

export const millions = (n: number) => "KSh " + n / 1000000 + "M";

export function ladder(plots: Plot[], prefix: string): Tier[] {
  const groups = new Map<number, Plot[]>();
  for (const plot of plots) {
    // Expired and unverified plots have no price to show.
    if (!plot.code.startsWith(prefix) || !plot.price) continue;
    groups.set(plot.price, [...(groups.get(plot.price) || []), plot]);
  }
  let current = false;
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([price, group]) => {
      const left = group.filter((p) => p.status === "available").length;
      const sold = group.filter((p) => p.status === "sold").length;
      const state = left
        ? current
          ? "later"
          : "current"
        : sold === group.length
          ? "sold out"
          : "reserved";
      if (left) current = true;
      return { price, plots: group, sold, left, state };
    });
}

export function stock(tiers: Tier[]) {
  return {
    left: tiers.reduce((sum, tier) => sum + tier.left, 0),
    sold: tiers.reduce((sum, tier) => sum + tier.sold, 0),
  };
}

// The prices a buyer can still reserve, lowest first.
export const available = (tiers: Tier[]) => tiers.filter((tier) => tier.left);

export function plan(tier: Tier) {
  const plot = tier.plots.find((p) => p.status === "available");
  if (!plot?.minimum || !plot.months) return null;
  return {
    percent: plot.minimum,
    months: plot.months,
    ...payments(tier.price, plot.minimum, plot.months),
  };
}
