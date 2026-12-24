import { createHash } from "node:crypto";
import { asRole } from "./db";
import { Failure } from "./http";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function limit(req: Request, group: string, max: number) {
  const ip =
    process.env.TRUST_PROXY === "true" ? req.headers.get("x-real-ip") : "local";
  const bucket = digest(group + ip + Math.floor(Date.now() / 600000));
  const n = await asRole("kh_intake", async (sql) => {
    await sql`delete from kh.limits where expires<now()`;
    const [r] =
      await sql`insert into kh.limits values(${bucket},1,now()+interval '10 minutes') on conflict(bucket) do update set hits=kh.limits.hits+1 returning hits`;
    return r.hits;
  });
  if (n > max)
    throw new Failure(429, "Too many attempts. Try again in ten minutes.");
}
