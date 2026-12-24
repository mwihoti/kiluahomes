import { asRole } from "./db";
import { deliver, delays, type Job, type Result } from "./delivery";
export async function next(send = deliver) {
  const job = await asRole("kh_worker", async (sql) => {
    const [row] = await sql<Job[]>`
 with pending as (
 select id from kh.outbox where (state='queued' and run_at<=now()) or (state='leased' and lease<=now())
 order by run_at limit 1 for update skip locked
 ), claimed as (
 update kh.outbox o set state=case when first_try<now()-interval '23 hours' then 'review' else 'leased' end,
 first_try=coalesce(first_try,now()),lease=now()+interval '2 minutes',attempts=attempts+1
 from pending p where o.id=p.id returning o.*
 )
 select c.id,c.kind,c.attempts,l.ref,l.code,m.email,m.active,l.kind channel,
 ((c.kind='escalation' and exists(select from kh.decisions where lead=l.id)) or c.visit is not null and (v.version<>c.revision or v.status<>'confirmed' or v.starts<=now())) outdated
 from claimed c join kh.members m on m.id=c.recipient join kh.events e on e.id=c.event
 join kh.leads l on l.id=e.lead left join kh.visits v on v.id=c.visit where c.state='leased'`;
    return row;
  });
  if (!job) return false;
  let result: Result;
  if (job.outdated || !job.active)
    result = { error: "cancelled", temporary: false };
  else
    try {
      result = await send(job);
    } catch {
      result = { error: "network", temporary: true };
    }
  await asRole("kh_worker", async (sql) => {
    if ("provider" in result) {
      await sql`update kh.outbox set state=coalesce((select state from kh.delivery where provider=${result.provider} order by case state when 'bounced' then 3 when 'failed' then 2 else 1 end desc limit 1),'accepted'),
 provider=${result.provider},failure=null,lease=null where id=${job.id} and state='leased' and attempts=${job.attempts}`;
    } else {
      const wait = delays[job.attempts - 1];
      const state =
        result.error === "cancelled"
          ? "cancelled"
          : result.temporary && wait
            ? "queued"
            : "failed";
      await sql`update kh.outbox set state=${state},failure=${result.error},lease=null,run_at=now()+${wait || 0}*interval '1 minute' where id=${job.id} and state='leased' and attempts=${job.attempts}`;
    }
  });
  return true;
}
export async function escalate() {
  return asRole(
    "kh_worker",
    async (sql) => sql`
 with due as (
 select l.id from kh.leads l
 where now() >= l.created + case extract(isodow from l.created at time zone 'Africa/Nairobi')
 when 5 then interval '3 days' when 6 then interval '2 days' else interval '1 day' end
 and not exists(select from kh.decisions d where d.lead=l.id)
 and not exists(select from kh.events e where e.lead=l.id and e.action='Review overdue')
 and exists(select from kh.members m where m.development=l.development and m.active and m.role='backup')
 ), added as (
 insert into kh.events(lead,action) select id,'Review overdue' from due on conflict do nothing returning id,lead
 )
 insert into kh.outbox(event,recipient,kind)
 select a.id,m.id,'escalation' from added a join kh.leads l on l.id=a.lead
 join kh.members m on m.development=l.development and m.active and m.role='backup'
 returning id`,
  );
}
export async function drain() {
  await escalate();
  let processed = 0;
  while (processed < 20 && (await next())) processed++;
  return { processed };
}
