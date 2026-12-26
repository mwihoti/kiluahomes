import test, { after } from "node:test";
import type { SQL } from "../src/lib/server/db";
import type { Member } from "../src/lib/server/session";
import { localDay } from "../src/lib/types";
import { db } from "./helpers";

after(() => db.end());

async function fixture(sql: SQL) {
  const site = "test-" + crypto.randomUUID();
  const boss = "manager-" + site,
    rep = "rep-" + site,
    backup = "backup-" + site;
  await sql`insert into kh.developments(id,org) values(${site},'kilua')`;
  await sql`insert into kh.members(id,org,development,name,role,referral) values
 (${boss},'kilua',${site},'Manager','coordinator',null),
 (${rep},'kilua',${site},'Agent','rep','coast'),
 (${backup},'kilua',${site},'Backup','backup',null)`;
  await sql`insert into kh.plots(development,code,x,y,status,price,minimum,months,published,reviewer,verified,expires)
 select ${site},code,1,1,status,7900000,10,18,code<>'S09','test',now(),now()+ttl from (values
 ('S05','available',interval '10 days'),('L05','available',interval '10 days'),
 ('S01','sold',interval '10 days'),('L06','available',interval '-1 day'),
 ('S09','available',interval '10 days')) p(code,status,ttl)`;
  const [campaign] = await sql<
    { id: string }[]
  >`insert into kh.campaigns(development,editor,tag,name,channel,medium,state,budget,spent,representative)
 values(${site},${boss},'open-day','Open day','Instagram','organic','Active',10000,3000,${rep}) returning id`;
  const today = Date.parse(localDay());
  async function lead(
    name: string,
    code: string,
    phone: string,
    stage: string,
    daysAgo: number,
    marketing: boolean,
    source: string,
    representative: string | null = null,
    sandbox = true,
  ) {
    const first = source
      ? {
          utm_campaign: source,
          utm_source: source === "open-day" ? "Instagram" : "Google",
        }
      : null;
    const [row] = await sql<
      { id: string; ref: string }[]
    >`insert into kh.leads(development,code,key,fingerprint,ref,name,phone,kind,source,representative,assigned,stage,due,created,test)
 values(${site},${code},gen_random_uuid(),'fixture',${name.split(" ")[0] + "-" + site},${name},${phone},${daysAgo <= 3 ? "visit" : "callback"},${sql.json({ first })},${representative},${representative ?? boss},${stage},now()+${stage === "qualified" ? "1 day" : "-3 hours"}::interval,${new Date(today - daysAgo * 86400000)},${sandbox}) returning id,ref`;
    await sql`insert into kh.consents(lead,created,notice,marketing) select id,created,'test',${marketing} from kh.leads where id=${row.id}`;
    return row;
  }
  const a = await lead(
    "Ada North",
    "L05",
    "+254712345678",
    "new",
    1,
    true,
    "open-day",
    rep,
  );
  const b = await lead(
    "Brian West",
    "S05",
    "+254712345678",
    "qualified",
    3,
    false,
    "open-day",
  );
  const c = await lead(
    "Carol South",
    "S05",
    "+254700000003",
    "lost",
    6,
    false,
    "",
  );
  const d = await lead(
    "David East",
    "S01",
    "+254700000004",
    "won",
    7,
    true,
    "search",
  );
  // A separate cohort shares a phone and campaign with the newest sandbox lead.
  await lead(
    "Other Cohort",
    "S05",
    "+254712345678",
    "new",
    0,
    false,
    "open-day",
    null,
    false,
  );
  await sql`insert into kh.visits(development,lead,status,starts) values
 (${site},${a.id},'requested',null),(${site},${b.id},'attended',now()-interval '2 days')`;
  await sql`insert into kh.sales(lead,actor,evidence) values(${d.id},${boss},'test')`;
  await sql`set local role kh_staff`;
  async function actor(id: string) {
    await sql`select set_config('kh.actor',${id},true)`;
    const [member] = await sql<
      Member[]
    >`select id,name,role,development,kh.manager() manager from kh.members where id=kh.actor()`;
    return member;
  }
  return {
    sql,
    me: await actor(boss),
    actor,
    rep,
    backup,
    a,
    b,
    c,
    d,
    campaign: campaign.id,
  };
}
export type Context = Awaited<ReturnType<typeof fixture>>;

// Discard the development and all side effects, including successful writes.
export function scenario(name: string, run: (ctx: Context) => Promise<void>) {
  test(name, async () => {
    const rollback = new Error("Discard CRM fixture");
    try {
      await db.begin(async (sql) => {
        await run(await fixture(sql));
        throw rollback;
      });
    } catch (error) {
      if (error !== rollback) throw error;
    }
  });
}
