import { privateWorkspace, type SQL } from "./db";
import { type Member, manager } from "./session";
import { z } from "zod";
import { Failure } from "./http";
import { lock, record } from "./actions";
export async function visit(
  sql: SQL,
  me: Member,
  id: string,
  data: unknown,
  patch: boolean,
) {
  manager(me);
  const b = z
    .object({
      status: z.enum([
        "proposed",
        "confirmed",
        "cancelled",
        "attended",
        "no-show",
      ]),
      version: z.number().int(),
      starts: z.iso.datetime().optional(),
      note: z.string().trim().min(1).max(500),
    })
    .parse(data);
  const [link] = patch
    ? await sql`select lead from kh.visits where id=${id}`
    : [{ lead: id }];
  if (!link) throw new Failure(404, "Visit unavailable");
  const lead = await lock(sql, link.lead, b.version);
  await sql`select pg_advisory_xact_lock(hashtextextended(${me.development},2))`;
  const [old] =
    await sql`select * from kh.visits where lead=${lead.id} for update`;
  const scheduling = ["proposed", "confirmed"].includes(b.status);
  if (
    old?.status === "attended" ||
    (!scheduling && (!old || old.status === "cancelled")) ||
    (["attended", "no-show"].includes(b.status) &&
      (old?.status !== "confirmed" || Date.parse(old.starts) > Date.now()))
  )
    throw new Failure(409, "Check the visit status and time.");
  const starts = scheduling ? b.starts : old?.starts;
  if (scheduling) {
    if (!starts || Date.parse(starts) <= Date.now())
      throw new Failure(422, "Choose a future time.");
    const [busy] =
      await sql`select id from kh.visits where lead<>${lead.id} and status in ('proposed','confirmed') and abs(extract(epoch from (starts-${starts}::timestamptz)))<3600`;
    if (busy) throw new Failure(409, "This hour is taken.");
  }
  const [v] =
    await sql`insert into kh.visits(lead,development,starts,status,coordinator) values(${lead.id},${me.development},${starts || null},${b.status},kh.actor())
 on conflict(lead) do update set starts=excluded.starts,status=excluded.status,coordinator=kh.actor(),version=kh.visits.version+1 returning id,version`;
  await sql`update kh.outbox set state='cancelled' where visit=${v.id} and state in ('queued','leased')`;
  const event = await record(
    sql,
    lead.id,
    "Visit · " + b.status,
    [starts, b.note].filter(Boolean).join(" · "),
  );
  if (b.status === "confirmed" && !privateWorkspace())
    await sql`insert into kh.outbox(event,recipient,kind,visit,revision,run_at) values(${event},kh.actor(),'reminder',${v.id},${v.version},greatest(now(),${starts}::timestamptz-interval '1 day'))`;
  return v;
}
