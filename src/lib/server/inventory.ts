import { type SQL } from "./db";
import { manager, type Member } from "./session";
import { Failure } from "./http";
import { z } from "zod";
export async function inventory(
  sql: SQL,
  me: Member,
  code: string,
  data: unknown,
) {
  manager(me);
  const b = z
    .object({
      status: z.enum(["available", "unverified", "sold", "reserved"]),
      version: z.number().int(),
      price: z.number().int().positive().max(2000000000),
      minimum: z.number().int().min(1).max(99),
      months: z.number().int().positive().max(120),
      reason: z.string().trim().min(1).max(500),
      expires: z.iso.date(),
      published: z.boolean(),
      receipt: z.string().max(30).default(""),
    })
    .parse(data);
  await sql`select pg_advisory_xact_lock(hashtextextended(${code},1))`;
  const [p] = await sql`select * from kh.plots where code=${code} for update`;
  if (!p || p.version !== b.version)
    throw new Failure(409, "Reload the register before editing.");
  if (b.published && Date.parse(b.expires + "T23:59:59+03:00") <= Date.now())
    throw new Failure(422, "Check the verification expiry.");
  if (p.status === "reserved")
    await sql`update kh.reservations set released=now() where code=${code} and released is null`;
  if (b.status === "reserved") {
    const [match] =
      await sql`select id from kh.leads where ref=${b.receipt} and code=${code} and stage not in ('won','lost')`;
    if (!match) throw new Failure(422, "Enter an open receipt for this plot.");
    await sql`insert into kh.reservations(development,code,lead) values(${me.development},${code},${match.id})`;
  }
  await sql`insert into kh.plot_history(development,code,actor,previous,reason) select development,code,kh.actor(),to_jsonb(p),${b.reason} from kh.plots p where code=${code}`;
  await sql`update kh.plots set enquiry_only=false,price=${b.price},minimum=${b.minimum},months=${b.months},expires=${b.expires + "T23:59:59+03:00"},status=${b.status},published=${b.published},verified=now(),reviewer=kh.actor(),version=version+1 where code=${code}`;
  return { ok: true };
}
