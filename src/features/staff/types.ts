import type { Source } from "@/lib/types";
export type Member = {
  id: string;
  name: string;
  role: string;
  manager: boolean;
};
export type Lead = {
  id: string;
  ref: string;
  created: string;
  code: string;
  name: string;
  phone: string;
  kind: string;
  test: boolean;
  duplicate: boolean;
  due: string;
  task: string;
  stage: string;
  assigned: string;
  representative?: string;
  decision?: string;
  reason?: string;
  status?: string;
  starts?: string;
  preferred?: string;
  version: number;
  message: string;
  marketing: boolean;
  eligible: boolean;
  visit?: string;
  source: { first: Source; last: Source };
  timeline: { action: string; note: string; created: string; actor: string }[];
  deliveries: {
    recipient: string;
    kind: string;
    state: string;
    attempts: number;
  }[];
};
export type Queue = { me: Member; members: Member[]; rows: Lead[] };
export type Save = (
  path: string,
  values: object,
  method?: string,
) => Promise<void>;
export const time = (t: string) =>
  new Date(t).toLocaleString("en-GB", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  });
export const local = (t: string) =>
  new Date(Date.parse(t) + 10800000).toISOString().slice(0, 16);
export const utc = (t: string) =>
  t ? new Date(t + ":00+03:00").toISOString() : undefined;
export function values(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >;
}
