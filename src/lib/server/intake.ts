import { randomBytes, randomUUID } from "node:crypto";
import { asRole, sandbox, privateWorkspace, type SQL } from "./db";
import { enquiry, future } from "./validation";
import { digest } from "./limits";
import { Failure } from "./http";
import { manager, type Member } from "./session";
import { channels } from "@/features/marketing/types";
import { notice } from "../types";
import { z } from "zod";
export async function register(payload: unknown) {
  return asRole("kh_intake", (sql) => saveRequest(sql, payload));
}
export async function addLead(sql: SQL, me: Member, data: unknown) {
  manager(me);
  if (me.development !== "vipingo")
    throw new Failure(403, "This site does not accept manual enquiries.");
  if (
    process.env.INTAKE === "off" ||
    (!sandbox() && process.env.INTAKE !== "on")
  )
    throw new Failure(503, "Requests are paused.");
  const { campaign, channel, ...fields } = z
    .object({ campaign: z.string().max(80), channel: z.enum(channels) })
    .passthrough()
    .parse(data);
  const [match] = campaign
    ? await sql`select c.channel,c.medium,m.referral from kh.campaigns c left join kh.members m on c.representative=m.id where c.tag=${campaign} and c.state='Active'`
    : [];
  if (campaign && !match) throw new Failure(422, "Select an active campaign.");
  const source = {
    utm_source: (match?.channel || channel).toLowerCase(),
    utm_medium: match?.medium || "offline",
    utm_campaign: campaign || undefined,
    ref: match?.referral || undefined,
  };
  await sql`set local role kh_intake`;
  return saveRequest(
    sql,
    { ...fields, notice, first: source, last: source },
    me.id,
  );
}
async function saveRequest(sql: SQL, payload: unknown, actor?: string) {
  const b = enquiry.parse(payload);
  const fingerprint = digest(JSON.stringify(b));

  await sql`select pg_advisory_xact_lock(hashtextextended(${b.key},0)),set_config('kh.key',${b.key},true)`;
  const [old] =
    await sql`select ref,kind,fingerprint from kh.leads where key=${b.key}`;
  if (old) {
    if (old.fingerprint !== fingerprint)
      throw new Failure(409, "These details changed since the saved request.");
    return { ref: old.ref, kind: old.kind };
  }
  if (!future(b.date)) throw new Failure(422, "Choose today or a future date.");
  await sql`select pg_advisory_xact_lock(hashtextextended(${b.code},1))`;
  const [plot] =
    await sql`select status,enquiry_only,expires>now() current from kh.plots where code=${b.code}`;
  if (!plot) throw new Failure(422, "This plot is unavailable.");
  if (
    !plot.enquiry_only &&
    (plot.status !== "available" || !plot.current) &&
    b.kind !== "alternatives"
  )
    throw new Failure(
      409,
      "Availability changed. Request alternatives instead.",
    );
  const team = await sql`select id,role,referral from kh.members order by id`;
  const owner = team.find((m) => m.role === "coordinator");
  const rep = team.find(
    (m) =>
      m.role === "rep" &&
      m.referral &&
      m.referral === (b.first.ref || b.last.ref),
  );
  const recipient = rep || team.find((m) => m.role === "backup");
  if (!owner || (!recipient && !privateWorkspace()))
    throw new Failure(503, "The viewing team is offline. Please retry.");
  const id = randomUUID(),
    event = randomUUID(),
    ref = "KH-" + randomBytes(6).toString("hex").toUpperCase();
  await sql`insert into kh.leads(id,development,code,key,fingerprint,ref,name,phone,kind,message,source,representative,assigned,test)
 values(${id},'vipingo',${b.code},${b.key},${fingerprint},${ref},${b.name},${b.phone},${b.kind},${b.message},${sql.json({ first: b.first, last: b.last })},${rep?.id ?? null},${rep?.id ?? owner.id},${sandbox()})`;
  await sql`select pg_advisory_xact_lock(hashtextextended(${b.phone},4))`;
  await sql`insert into kh.consents(lead,notice,marketing) values(${id},${b.notice},${b.marketing})`;
  if (b.kind === "visit")
    await sql`insert into kh.visits(lead,development,preferred) values(${id},'vipingo',${b.date || null})`;
  await sql`insert into kh.events(id,lead,action,actor) values(${event},${id},${actor ? "Manual lead added" : "Enquiry received"},${actor || null})`;
  if (!privateWorkspace())
    for (const m of [owner, recipient!])
      await sql`insert into kh.outbox(event,recipient,kind) values(${event},${m.id},'enquiry')`;
  return { ref, kind: b.kind };
}
