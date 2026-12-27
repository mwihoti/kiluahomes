import { z } from "zod";
import { type SQL } from "./db";
import { type Member, manager } from "./session";
import { Failure } from "./http";
const version = z.number().int().positive();
const note = z.string().trim().max(500);
export async function lock(sql: SQL, id: string, n: number) {
  const [lead] = await sql`select * from kh.leads where id=${id} for update`;
  if (!lead) throw new Failure(404, "Enquiry unavailable");
  if (n !== lead.version)
    throw new Failure(409, "This enquiry changed. Reload to continue.");
  return lead;
}
export async function record(
  sql: SQL,
  id: string,
  action: string,
  message: string,
) {
  await sql`update kh.leads set version=version+1,responded=coalesce(responded,now()) where id=${id}`;
  const [event] =
    await sql`insert into kh.events(lead,actor,action,note) values(${id},kh.actor(),${action},${message}) returning id`;
  return event.id as string;
}
export async function decide(sql: SQL, me: Member, id: string, data: unknown) {
  manager(me);
  const b = z
    .object({
      version,
      decision: z.enum(["accept", "known", "dispute"]),
      reason: note.default(""),
      manual: z.boolean().default(false),
      evidence: note.default(""),
    })
    .parse(data);
  if ((b.decision !== "accept" && !b.reason) || (b.manual && !b.evidence))
    throw new Failure(422, "Provide a reason or manual evidence.");
  const lead = await lock(sql, id, b.version);
  await sql`insert into kh.decisions(lead,actor,decision,reason,evidence) values(${id},kh.actor(),${b.decision},${b.reason},${b.manual ? b.evidence : null})`;
  const event = await record(
    sql,
    id,
    (b.manual ? "Manual decision · " : "Decision · ") + b.decision,
    b.reason,
  );
  if (lead.representative)
    await sql`insert into kh.outbox(event,recipient,kind) select ${event},id,'decision' from kh.members where id=${lead.representative}`;
  return { ok: true };
}
export async function updateLead(
  sql: SQL,
  me: Member,
  id: string,
  data: unknown,
) {
  const b = z
    .object({
      version,
      assigned: z.string(),
      stage: z.enum(["new", "contacted", "qualified", "won", "lost"]),
      note: note.default(""),
      task: note.min(1),
      due: z.iso.datetime(),
      optOut: z.boolean().default(false),
    })
    .parse(data);
  const lead = await lock(sql, id, b.version);
  if (["won", "lost"].includes(lead.stage))
    throw new Failure(409, "Lead is closed.");
  if (lead.assigned !== b.assigned || b.stage === "won" || b.optOut)
    manager(me);
  if (["won", "lost"].includes(b.stage) && !b.note)
    throw new Failure(422, "Supply evidence or loss reason.");
  if (b.stage === "won") {
    await sql`select pg_advisory_xact_lock(hashtextextended(${lead.code},1))`;
    const [plot] =
      await sql`select * from kh.plots where code=${lead.code} for update`;
    const [hold] =
      await sql`select lead from kh.reservations where code=${lead.code} and released is null`;
    if (
      !plot ||
      plot.enquiry_only ||
      plot.status === "sold" ||
      (hold && hold.lead !== id)
    )
      throw new Failure(409, "Plot unavailable for this sale.");
    await sql`insert into kh.sales values(${id},kh.actor(),${b.note},now())`;
    await sql`insert into kh.plot_history(development,code,actor,previous,reason) select development,code,kh.actor(),to_jsonb(p),'Verified sale' from kh.plots p where code=${lead.code}`;
    await sql`update kh.reservations set released=now() where code=${lead.code} and released is null`;
    await sql`update kh.plots set status='sold',version=version+1 where code=${lead.code}`;
  }
  if (b.optOut)
    await sql`insert into kh.consents(lead,notice,marketing) values(${id},'withdrawal',false)`;
  const [assignee] =
    await sql`select name from kh.members where id=${b.assigned}`;
  if (!assignee) throw new Failure(422, "Unknown assignee.");
  await sql`update kh.leads set stage=${b.stage},assigned=${b.assigned},task=${b.task},due=${b.due} where id=${id}`;
  await record(
    sql,
    id,
    "Stage · " + b.stage,
    [
      assignee.name,
      b.task,
      b.due,
      b.note,
      b.optOut ? "Marketing withdrawn" : "",
    ]
      .filter(Boolean)
      .join(" · "),
  );
  return { ok: true };
}
