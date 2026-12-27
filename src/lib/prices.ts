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

