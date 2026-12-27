import type { View } from "./angles";

// Both options use the same house. Only the plot around it changes.
export type PlotType = "standard" | "large";
export const plotTypes = {
  standard: {
    option: "Option 1",
    title: "Vipingo 3 Bedroom Home",
    features: "Private garden · Parking for 2 cars",
    // Extra metres of garden on the right-hand side of the house.
    extra: 0,
    pool: false,
    rear: -14.2,
  },
  large: {
    option: "Option 2",
    title: "Large Villa in Kuruwitu",
    features:
      "50x100 plot · Pool, entertainment area and extra parking shown as possible additions",
    extra: 6,
    pool: true,
    rear: -19.7,
  },
} as const;
export const plotFor = (prefix: string): PlotType =>
  prefix === "L" ? "large" : "standard";

type Shot = { from: readonly number[]; to: readonly number[] };
export const plotShots: Record<PlotType, Partial<Record<View, Shot>>> = {
  standard: {},
  large: {
    Poolside: { from: [-11, 8.5, -29], to: [3, 2.4, -9] },
    Garden: { from: [28, 11, 6], to: [4.5, 2.2, -3] },
  },
};
