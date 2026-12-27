export type Plot = {
  code: string;
  x: number;
  y: number;
  price: number | null;
  minimum: number | null;
  months: number | null;
  status: "sold" | "available" | "reserved" | "unverified";
  version: number;
  expires: string | null;
  published?: boolean;
  enquiry_only?: boolean;
  reviewer?: string;
};
export type Source = {
  ref?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
};
export type Kind = "visit" | "callback" | "alternatives";
export type Receipt = { ref: string; kind: Kind };
export const notice = "kilua-2026-12";
export const villa = (code: string) =>
  code.startsWith("S") ? "Standard Villa" : "Large Villa";
export const money = (n: number) =>
  "KSh " + n.toLocaleString("en-KE", { maximumFractionDigits: 2 });
export const localDay = (date = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Nairobi" }).format(date);
