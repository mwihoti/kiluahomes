import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  channels,
  media,
  states,
  type Campaign,
} from "@/features/marketing/types";
import { type SQL, sandbox } from "./db";
import { manager, type Member } from "./session";
import { Failure } from "./http";
const amount = z.number().int().min(0).max(2_000_000_000);
const fields = z.object({
  name: z.string().trim().min(2).max(80),
  budget: amount,
  spent: amount,
  state: z.enum(states),
  copy: z.string().trim().max(1200),
});
const draft = fields
  .extend({
    channel: z.enum(channels),
    medium: z.enum(media),
    plot: z
      .string()
      .regex(/^[SL]\d{2}$/)
      .nullable(),
    representative: z.string().max(100).nullable(),
  })
  .strict();
export async function writeCampaign(
  sql: SQL,
  me: Member,
  data: unknown,
  id?: string,
) {
  manager(me);
  if (id) {
    const b = fields
      .extend({ version: z.number().int().positive() })
      .strict()
      .parse(data);
    const [row] =
      await sql`update kh.campaigns set name=${b.name},budget=${b.budget},spent=${b.spent},state=${b.state},copy=${b.copy},editor=kh.actor(),updated=now(),version=version+1 where id=${id} and version=${b.version} returning id`;
    if (!row)
      throw new Failure(409, "Campaign changed. Refresh before saving.");
    return row;
  }
  const b = draft.parse(data);
  if (
    b.plot &&
    !(
      await sql`select code from kh.plots where code=${b.plot} and (enquiry_only or (published and expires>now() and status='available'))`
    ).length
  )
    throw new Failure(422, "Choose an available plot.");
  if (
    b.representative &&
    !(
      await sql`select id from kh.members where id=${b.representative} and role='rep' and referral is not null`
    ).length
  )
    throw new Failure(422, "Choose an active representative.");
  const slug =
    b.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 52)
      .replace(/^-|-$/g, "") || "kilua";
  const tag = slug + "-" + randomBytes(5).toString("hex");
  const [created] =
    await sql`insert into kh.campaigns(development,editor,tag,name,channel,medium,state,budget,spent,plot,representative,copy)
 values(kh.site(),kh.actor(),${tag},${b.name},${b.channel},${b.medium},${b.state},${b.budget},${b.spent},${b.plot},${b.representative},${b.copy}) returning id`;
  return created;
}
export async function campaigns(sql: SQL, me: Member) {
  manager(me);
  return sql<Campaign[]>`with totals as (
 select campaign,count(*)::int leads,
 count(*) filter(where qualified and decision is distinct from 'dispute')::int qualified,
 count(*) filter(where status='attended' and decision is distinct from 'dispute')::int attended,
 count(*) filter(where verified and decision is distinct from 'dispute')::int sales,
 count(a.id)::int opted
 from kh.marketing_leads l left join kh.audience a using(id)
 where test=${sandbox()} group by campaign)
 select c.id,c.tag,c.channel,c.medium,c.name,c.state,c.budget,c.spent,c.copy,c.plot,c.version,c.representative,m.referral,
 coalesce(t.leads,0) leads,coalesce(t.qualified,0) qualified,coalesce(t.attended,0) attended,coalesce(t.sales,0) sales,coalesce(t.opted,0) opted,
 (select count(*)::int from kh.events e join kh.leads l on l.id=e.lead where e.action='Outreach · '||c.tag and l.test=${sandbox()}) outreach
 from kh.campaigns c left join totals t on t.campaign=c.tag left join kh.members m on m.id=c.representative order by c.updated desc,c.id`;
}
