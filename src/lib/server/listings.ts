import { asRole } from "./db";
import type { Plot } from "../types";
export async function listings() {
  return asRole("kh_intake", async (sql) =>
    Array.from(
      await sql<Plot[]>`
 select code,x,y,version,expires,enquiry_only,
 case when expires>now() then status else 'unverified' end status,
 case when expires>now() then price end price,
 case when expires>now() then minimum end minimum,
 case when expires>now() then months end months
 from kh.plots order by code`,
      (p) => ({
        ...p,
        expires: p.expires ? new Date(p.expires).toISOString() : null,
      }),
    ),
  );
}
