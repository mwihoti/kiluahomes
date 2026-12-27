import type { Lead, Member } from "../staff/types";
export const channels = [
  "Instagram",
  "Facebook",
  "Google",
  "WhatsApp",
  "TikTok",
  "LinkedIn",
  "Referral",
  "Walk-in",
  "Phone",
  "Other",
] as const;
export const media = [
  "paid-social",
  "organic",
  "cpc",
  "messaging",
  "referral",
  "offline",
] as const;
export const states = ["Draft", "Active", "Paused", "Completed"] as const;
export const stages = ["new", "contacted", "qualified", "won", "lost"] as const;
export const filters = [
  "All",
  "Review",
  "Overdue",
  "Visits",
  "Duplicates",
  "Unattributed",
  "Follow-ups",
  "Audience",
] as const;
export type Campaign = {
  id: string;
  tag: string;
  name: string;
  channel: string;
  medium: string;
  state: (typeof states)[number];
  budget: number;
  spent: number;
  plot: string | null;
  representative: string | null;
  referral: string | null;
  copy: string;
  version: number;
  leads: number;
  qualified: number;
  attended: number;
  sales: number;
  opted: number;
  outreach: number;
};
export type Prospect = Pick<
  Lead,
  | "id"
  | "name"
  | "ref"
  | "stage"
  | "kind"
  | "status"
  | "due"
  | "task"
  | "created"
  | "assigned"
  | "code"
  | "decision"
  | "starts"
  | "preferred"
  | "test"
  | "duplicate"
  | "version"
> & { channel: string; campaign: string; eligible: boolean };
export type Search = {
  query: string;
  filter: (typeof filters)[number];
  stage: string;
  villa: string;
  campaign: string;
  channel: string;
  assigned: string;
  page: number;
};
export const initial: Search = {
  query: "",
  filter: "All",
  stage: "",
  villa: "",
  campaign: "",
  channel: "",
  assigned: "",
  page: 0,
};
export type Page = { rows: Prospect[]; total: number };
export type Counts = {
  leads: number;
  qualified: number;
  visits: number;
  sales: number;
};
export type Day = Counts & { date: string };
export type Segment = {
  id: string;
  name: string;
  criteria: Omit<Search, "query" | "filter" | "page">;
};
export type Dashboard = {
  segments: Segment[];
  me: Member & { development: string };
  members: Member[];
  campaigns: Campaign[];
  sources: { label: string; count: number }[];
  days: Day[];
  channels: string[];
  plots: string[];
  recent: Prospect[];
  tasks: Prospect[];
  previous: Counts;
  pipeline: { stage: string; count: number }[];
  current: Counts;
  overdue: number;
  audience: number;
  reps: { id: string; name: string }[];
};
export type Section =
  | "Overview"
  | "Leads"
  | "Campaigns"
  | "Audience"
  | "Follow-ups"
  | "Visits"
  | "Inventory"
  | "Reports";
export type Go = (section: Section, filters?: Partial<Search>) => void;
export function trackingURL(c: Campaign, origin: string) {
  const url = new URL("/", origin);
  url.searchParams.set("utm_source", c.channel.toLowerCase());
  url.searchParams.set("utm_medium", c.medium);
  url.searchParams.set("utm_campaign", c.tag);
  if (c.referral) url.searchParams.set("ref", c.referral);
  if (c.plot) url.hash = c.plot;
  return url.href;
}
