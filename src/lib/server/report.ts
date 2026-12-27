import { type SQL, sandbox } from "./db";
import { manager, type Member } from "./session";
export async function report(sql: SQL, me: Member, download: boolean) {
  manager(me);
  const rows =
    await sql`select l.ref,l.code,l.created,l.stage,l.due,l.responded,d.decision,v.status,s.created verified,
 coalesce(nullif(l.source#>>'{first,utm_campaign}',''),'Unattributed') campaign,
 (l.stage in ('qualified','won') or exists(select from kh.events where lead=l.id and action='Stage · qualified')) qualified
 from kh.leads l left join kh.decisions d on d.lead=l.id left join kh.visits v on v.lead=l.id left join kh.sales s on s.lead=l.id
 where l.test=${sandbox()} and (l.created at time zone 'Africa/Nairobi')::date between (now() at time zone 'Africa/Nairobi')::date-6 and (now() at time zone 'Africa/Nairobi')::date order by l.created desc`;
  if (download) {
    await sql`insert into kh.exports values(kh.actor(),kh.site(),${rows.length},now())`;
    return Response.json(rows, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": "attachment; filename=kilua-week.json",
      },
    });
  }
  const campaigns = Array.from(
    new Set(rows.map((r) => r.campaign)),
    (campaign) => {
      const group = rows.filter((r) => r.campaign === campaign);
      const valid = group.filter((r) => r.decision !== "dispute");
      const times = valid
        .filter((r) => r.responded)
        .map((r) => (+r.responded - +r.created) / 60000)
        .sort((a, b) => a - b);
      const mid = times.length / 2;
      return {
        campaign,
        receipts: group.length,
        disputes: group.length - valid.length,
        qualified: valid.filter((r) => r.qualified).length,
        decisions: group.filter((r) => r.decision).length,
        attended: valid.filter((r) => r.status === "attended").length,
        sales: valid.filter((r) => r.verified).length,
        overdue: valid.filter(
          (r) => r.due < new Date() && !["won", "lost"].includes(r.stage),
        ).length,
        minutes: times.length
          ? Math.round((times[Math.floor(mid)] + times[Math.ceil(mid) - 1]) / 2)
          : null,
      };
    },
  );
  const alerts =
    await sql`select state,count(*) from kh.outbox where state in ('failed','review','bounced') or (state='queued' and run_at<now()-interval '5 minutes') group by state`;
  return { campaigns, alerts };
}
