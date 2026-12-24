import { z } from "zod";
import { api, body, Failure } from "@/lib/server/http";
import { identity, staff, manager } from "@/lib/server/session";
import { detail, queue } from "@/lib/server/queue";
import { decide, updateLead } from "@/lib/server/actions";
import { visit } from "@/lib/server/visits";
import { inventory } from "@/lib/server/inventory";
import { report } from "@/lib/server/report";
import {
  dashboard,
  prospects,
  outreach,
  segment,
} from "@/lib/server/marketing";
import { writeCampaign } from "@/lib/server/campaigns";
import { addLead } from "@/lib/server/intake";
type Context = { params: Promise<{ path: string[] }> };
function handle(req: Request, ctx: Context) {
  return api(async () => {
    const actor = await identity();
    const { path } = await ctx.params;
    const [area, id, action] = path;
    const query = new URL(req.url).searchParams;
    const data = req.method === "GET" ? null : await body(req);
    return staff<unknown>(actor, async (sql, me) => {
      if (area === "marketing" && req.method === "GET")
        return dashboard(sql, me, Number(query.get("days") || 30));
      if (area === "search" && req.method === "POST")
        return prospects(sql, me, data);
      if (area === "segments" && req.method === "POST")
        return segment(sql, me, data);
      if (area === "manual" && req.method === "POST")
        return addLead(sql, me, data);
      if (area === "campaigns") {
        if (!id && req.method === "POST") return writeCampaign(sql, me, data);
        if (id && req.method === "PATCH")
          return writeCampaign(sql, me, data, z.uuid().parse(id));
      }
      if (req.method === "GET") {
        if (area === "leads") {
          if (id) return detail(sql, z.uuid().parse(id));
          const page = z.coerce
            .number()
            .int()
            .min(0)
            .max(10000)
            .parse(query.get("page") || 0);
          const members =
            await sql`select id,name,role from kh.members order by name`;
          return {
            me,
            members,
            rows: await queue(sql, page, query.get("filter") || "All"),
          };
        }
        manager(me);
        if (area === "plots")
          return {
            plots: await sql`select * from kh.plots order by code`,
            history:
              await sql`select * from kh.plot_history order by created desc limit 100`,
          };
        if (area === "reports")
          return report(sql, me, query.get("download") === "1");
      } else if (req.method === "POST" && area === "leads") {
        z.uuid().parse(id);
        if (action === "outreach") return outreach(sql, me, id, data);
        if (action === "decision") return decide(sql, me, id, data);
        if (action === "visits") return visit(sql, me, id, data, false);
      } else if (req.method === "PATCH") {
        if (area === "visits")
          return visit(sql, me, z.uuid().parse(id), data, true);
        if (area === "leads")
          return updateLead(sql, me, z.uuid().parse(id), data);
        if (area === "plots")
          return inventory(
            sql,
            me,
            z
              .string()
              .regex(/^[SL]\d{2}$/)
              .parse(id),
            data,
          );
      }
      throw new Failure(404, "Unknown action.");
    });
  });
}
export { handle as GET, handle as PATCH, handle as POST };
