import { type SQL } from "./db";
import { Failure } from "./http";
export async function queue(sql: SQL, page: number, filter: string) {
  return await sql`select l.id,l.ref,l.code,l.name,l.stage,l.due,l.task,l.assigned,l.representative,l.created,l.kind,l.version,l.test,
 d.decision, v.starts,v.status,v.preferred::text,
 exists(select 1 from kh.leads b where b.phone=l.phone and b.id<>l.id) duplicate
 from kh.leads l left join kh.decisions d on d.lead=l.id left join kh.visits v on v.lead=l.id
 where case ${filter}
 when 'Review' then d.lead is null
 when 'Overdue' then l.due<now() and l.stage not in ('won','lost')
 when 'Visits' then v.status in ('requested','proposed','confirmed')
 when 'Duplicates' then exists(select 1 from kh.leads b where b.phone=l.phone and b.id<>l.id)
 when 'Unattributed' then l.representative is null
 else true end
 order by case when ${filter}='Visits' then v.starts end asc nulls first,l.created desc,l.id
 limit 25 offset ${page * 25}`;
}
export async function detail(sql: SQL, id: string) {
  const [lead] =
    await sql`select l.*,exists(select from kh.audience where id=l.id) eligible, d.decision,d.reason, v.id visit,v.status,v.starts,v.preferred::text,
 (select marketing from kh.consents where lead=l.id order by created desc limit 1) marketing
 from kh.leads l left join kh.decisions d on d.lead=l.id left join kh.visits v on v.lead=l.id where l.id=${id}`;
  if (!lead) throw new Failure(404, "Enquiry unavailable");
  const timeline =
    await sql`select action,note,created,actor from kh.events where lead=${id} order by created desc`;
  const deliveries =
    await sql`select kind,state,recipient,attempts from kh.outbox where event in (select id from kh.events where lead=${id})`;
  const { key, fingerprint, ...fields } = lead;
  return { ...fields, decision: lead.decision, timeline, deliveries };
}
