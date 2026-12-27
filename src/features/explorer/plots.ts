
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
