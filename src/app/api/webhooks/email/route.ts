import { Webhook } from "svix";
import { z } from "zod";
import { api, Failure, raw } from "@/lib/server/http";
import { asRole } from "@/lib/server/db";
export function POST(req: Request) {
  return api(async () => {
    const key = process.env.WEBHOOK_SECRET,
      id = req.headers.get("svix-id");
    if (!key || !id) throw new Failure(401, "Unauthorized");
    const payload = await raw(req, 262144);
    let data: unknown;
    try {
      data = new Webhook(key).verify(payload, Object.fromEntries(req.headers));
    } catch {
      throw new Failure(401, "Invalid signature");
    }
    const b = z
      .object({ type: z.string(), data: z.object({ email_id: z.string() }) })
      .parse(data);
    const state = new Map([
      ["email.delivered", "delivered"],
      ["email.bounced", "bounced"],
      ["email.failed", "failed"],
    ]).get(b.type);
    if (state)
      await asRole("kh_worker", async (sql) => {
        await sql`insert into kh.delivery(id,provider,state) values(${id},${b.data.email_id},${state}) on conflict do nothing`;
        await sql`update kh.outbox set state=${state} where provider=${b.data.email_id} and (state in ('accepted','delivered') or (state='failed' and ${state}='bounced'))`;
      });
    return { ok: true };
  });
}
