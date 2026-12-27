import { z } from "zod";
import { localDay } from "../types";
import {
  filters,
  initial,
  stages,
  type Counts,
  type Dashboard,
  type Segment,
  type Day,
  type Page,
  type Prospect,
} from "@/features/marketing/types";
import { type SQL, sandbox } from "./db";
import { manager, type Member } from "./session";
import { campaigns } from "./campaigns";
import { Failure } from "./http";
import { lock, record } from "./actions";
const field = z.string().trim().max(100);
const search = z
  .object({
    query: field,
    filter: z.enum(filters),
    stage: z.union([z.enum(stages), z.literal("")]),
    villa: z.enum(["", "S", "L"]),
    channel: field,
    campaign: field,
    assigned: field,
    page: z.number().int().min(0).max(100000),
  })
  .strict();
export async function prospects(
  sql: SQL,
  me: Member,
  data: unknown,
  size = 20,
): Promise<Page> {
  const b = search.parse(data);
  if (b.filter === "Audience") manager(me);
  const tasks = b.filter === "Follow-ups" || b.filter === "Overdue";
  const rows = await sql<(Prospect & { total: number })[]>`
 with matches as (
 select l.id,l.name,l.ref,l.stage,l.kind,l.status,l.due,l.task,l.created,l.assigned,l.code,l.decision,l.starts,l.preferred,l.test,l.version,
 initcap(left(l.channel,1))||substr(l.channel,2) channel,l.campaign,a.id is not null eligible,
 exists(select from kh.leads x where x.phone=l.phone and x.test=l.test and x.id<>l.id) duplicate
 from kh.marketing_leads l left join kh.audience a on a.id=l.id
 where test=${sandbox()} and
 (${b.query}='' or (${b.query}~'^0[0-9]{5,9}$' and l.phone like '+254'||substring(${b.query}::text from 2)||'%') or strpos(lower(concat_ws(' ',l.name,l.phone,l.ref,l.code)),lower(${b.query}))>0)
 and (${b.stage}='' or l.stage=${b.stage})
 and (${b.villa}='' or left(l.code,1)=${b.villa})
 and (${b.channel}='' or lower(l.channel)=lower(${b.channel}))
 and (${b.campaign}='' or l.campaign=${b.campaign})
 and (${b.assigned}='' or l.assigned=${b.assigned})
 and case ${b.filter}
 when 'Audience' then a.id is not null
 when 'Review' then decision is null
 when 'Follow-ups' then open
 when 'Overdue' then open and l.due<now()
 when 'Visits' then status in ('requested','proposed','confirmed')
 when 'Unattributed' then representative is null
 else true end)
 select *,count(*) over()::int total from matches where ${b.filter}<>'Duplicates' or duplicate
 order by case when ${tasks} then due end,case when ${b.filter}='Visits' then starts end nulls first, created desc,id
 limit ${size} offset ${size * b.page}`;
  return {
    rows: Array.from(rows, ({ total, ...row }) => row),
    total: rows[0]?.total || 0,
  };
}
const zero = (): Counts => ({ leads: 0, qualified: 0, visits: 0, sales: 0 });
export async function dashboard(
  sql: SQL,
  me: Member,
  range: number,
): Promise<Dashboard> {
  if (![7, 30, 90].includes(range))
    throw new Failure(422, "Invalid reporting period.");
  const today = Date.parse(localDay());
  const day = (i: number) =>
    new Date(today - 86400000 * i).toISOString().slice(0, 10);
  const days: Day[] = Array.from({ length: range }, (_, i) => ({
    date: day(range - i - 1),
    ...zero(),
  }));
  const current = zero(),
    previous = zero(),
    sources = new Map<string, number>();
  const grouped = await sql<(Counts & { date: string; channel: string })[]>`
 select day::text date,lower(channel) channel,count(*)::int leads,
 count(*) filter(where qualified and decision is distinct from 'dispute')::int qualified,
 count(*) filter(where status in ('confirmed','attended') and decision is distinct from 'dispute')::int visits,
 count(*) filter(where verified and decision is distinct from 'dispute')::int sales
 from kh.marketing_leads where test=${sandbox()} and day between ${day(2 * range - 1)} and ${day(0)}
 group by day,lower(channel)`;
  for (const row of grouped) {
    const bucket = days.find((d) => d.date === row.date);
    for (const k of Object.keys(current) as (keyof Counts)[]) {
      if (bucket) {
        bucket[k] += row[k];
        current[k] += row[k];
      } else previous[k] += row[k];
    }
    if (bucket)
      sources.set(row.channel, (sources.get(row.channel) || 0) + row.leads);
  }
  const [counts] =
    await sql`select count(*) filter(where open and due<now())::int overdue,count(a.id)::int audience from kh.marketing_leads l left join kh.audience a using(id) where test=${sandbox()}`;
  const members = await sql<
    Member[]
  >`select id,name,role,role<>'rep' manager from kh.members order by name`;
  const labels =
    await sql`select distinct lower(channel) channel from kh.marketing_leads where test=${sandbox()} order by 1`;
  return {
    me,
    segments: me.manager
      ? await sql<
          Segment[]
        >`select id,name,criteria from kh.segments order by name`
      : [],
    members,
    pipeline: Array.from(
      await sql<
        { stage: string; count: number }[]
      >`select stage,count(*)::int count from kh.leads where test=${sandbox()} group by stage`,
    ),
    current,
    previous,
    days,
    overdue: counts.overdue,
    audience: counts.audience,
    channels: labels.map((x) => x.channel),
    sources: Array.from(sources, ([label, count]) => ({ label, count })).sort(
      (a, b) => b.count - a.count,
    ),
    recent: (await prospects(sql, me, initial, 6)).rows,
    tasks: (await prospects(sql, me, { ...initial, filter: "Follow-ups" }, 5))
      .rows,
    campaigns: me.manager ? await campaigns(sql, me) : [],
    plots: me.manager
      ? (
          await sql`select code from kh.plots where enquiry_only or (published and status='available' and expires>now()) order by code`
        ).map((r) => r.code)
      : [],
    reps: me.manager
      ? await sql<
          { id: string; name: string }[]
        >`select id,name from kh.members where role='rep' and referral is not null order by name`
      : [],
  };
}
export async function outreach(
  sql: SQL,
  me: Member,
  id: string,
  data: unknown,
) {
  manager(me);
  const b = z
    .discriminatedUnion("action", [
      z.object({ action: z.literal("withdraw"), version: z.number().int() }),
      z.object({
        action: z.literal("log"),
        campaign: z.uuid(),
        contact: z.enum(["Call", "WhatsApp", "SMS", "In person"]),
        note: z.string().trim().min(1).max(400),
        version: z.number().int(),
      }),
    ])
    .parse(data);
  const lead = await lock(sql, id, b.version);
  await sql`select pg_advisory_xact_lock(hashtextextended(${lead.phone},4))`;
  if (!(await sql`select id from kh.audience where id=${id}`).length)
    throw new Failure(
      409,
      "This enquiry has no current opt-in. Refresh the audience.",
    );
  if (b.action === "withdraw") {
    await sql`insert into kh.consents(lead,notice,marketing) values(${id},'withdrawal',false)`;
    await sql`update kh.leads set version=version+1 where id=${id}`;
    await sql`insert into kh.events(lead,actor,action) values(${id},kh.actor(),'Marketing withdrawn')`;
  } else {
    const [c] =
      await sql`select name,tag from kh.campaigns where id=${b.campaign} and state='Active' for share`;
    if (!c) throw new Failure(409, "Choose an active campaign.");
    await record(
      sql,
      id,
      "Outreach · " + c.tag,
      [c.name, b.contact, b.note].join(" · "),
    );
  }
  return { ok: true };
}
export async function segment(sql: SQL, me: Member, data: unknown) {
  manager(me);
  const b = z
    .union([
      z.object({ remove: z.uuid() }).strict(),
      z
        .object({
          name: z.string().trim().min(2).max(60),
          criteria: search
            .pick({
              stage: true,
              villa: true,
              campaign: true,
              channel: true,
              assigned: true,
            })
            .strict(),
        })
        .strict(),
    ])
    .parse(data);
  if ("remove" in b) {
    const rows =
      await sql`delete from kh.segments where id=${b.remove} returning id`;
    if (!rows.length) throw new Failure(404, "Segment unavailable.");
    return rows[0];
  }
  const c = b.criteria;
  if (!Object.values(c).some(Boolean))
    throw new Failure(422, "Choose at least one filter.");
  if (
    c.campaign &&
    !(await sql`select id from kh.campaigns where tag=${c.campaign}`).length
  )
    throw new Failure(422, "Unknown campaign.");
  if (
    c.assigned &&
    !(await sql`select id from kh.members where id=${c.assigned}`).length
  )
    throw new Failure(422, "Unknown assignee.");
  if (
    c.channel &&
    !(
      await sql`select 1 from kh.marketing_leads where test=${sandbox()} and lower(channel)=${c.channel} limit 1`
    ).length
  )
    throw new Failure(422, "Unknown source.");
  const [item] =
    await sql`insert into kh.segments(development,actor,name,criteria) values(kh.site(),kh.actor(),${b.name},${sql.json(c)}) on conflict do nothing returning id`;
  if (!item) throw new Failure(409, "Choose a different segment name.");
  return item;
}
