import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { staff } from "../src/lib/server/session";
import { initial, trackingURL } from "../src/features/marketing/types";
import { writeCampaign, campaigns } from "../src/lib/server/campaigns";
import { dashboard, prospects, outreach } from "../src/lib/server/marketing";
import { addLead, register } from "../src/lib/server/intake";
after(() => db.end());
const options = {
  state: "Active",
  budget: 5000,
  spent: 1000,
  copy: "Tour the villa",
  name: "Open day",
};
const create = () =>
  staff("owner", (sql, me) =>
    writeCampaign(sql, me, {
      ...options,
      channel: "Instagram",
      medium: "organic",
      plot: "S05",
      representative: "daniel",
    }),
  );
const get = async (id: string) =>
  (await staff("owner", campaigns)).find((c) => c.id === id)!;
test("campaign link credits the first touch, keeps stable tracking and rejects stale edits", async () => {
  const { id } = await create();
  const c = await get(id);
  const url = new URL(trackingURL(c, "https://example.test"));
  assert.equal(url.hash, "#S05");
  assert.equal(url.searchParams.get("ref"), "daniel");
  await register({
    ...buyer(),
    first: Object.fromEntries(url.searchParams),
    last: { utm_campaign: "other" },
  });
  assert.equal((await get(id)).leads, 1);
  const edit = () =>
    staff("owner", (sql, me) =>
      writeCampaign(
        sql,
        me,
        { ...options, name: "Updated title", version: 1 },
        id,
      ),
    );
  await edit();
  await assert.rejects(edit(), { status: 409 });
  assert.equal((await get(id)).tag, c.tag);
});
test("scoped marketing data and manager actions", async () => {
  const other = await staff("outsider", (sql, me) => dashboard(sql, me, 30));
  assert.equal(other.current.leads, 0);
  assert.equal(other.campaigns.length, 0);
  assert.equal(other.audience, 0);
  const rep = await staff("daniel", (sql, me) => dashboard(sql, me, 7));
  assert.equal(rep.days.length, 7);
  assert.equal(rep.campaigns.length, 0);
  await assert.rejects(
    staff("daniel", (sql, me) => writeCampaign(sql, me, {})),
    { status: 403 },
  );
  await assert.rejects(
    staff("daniel", (sql, me) =>
      prospects(sql, me, { ...initial, filter: "Audience" }),
    ),
    { status: 403 },
  );
  await assert.rejects(
    staff("outsider", (sql, me) => addLead(sql, me, {})),
    { status: 403 },
  );
  await assert.rejects(
    staff("second", (sql, me) => addLead(sql, me, {})),
    { status: 403 },
  );
});
test("manual intake is idempotent and latest phone permission controls outreach", async () => {
  const { id } = await create();
  const c = await get(id);
  const b = {
    ...buyer(),
    phone: "0710123478",
    marketing: true,
    campaign: c.tag,
    channel: "Walk-in",
  };
  const capture = (key: string) =>
    staff("owner", (sql, me) => addLead(sql, me, { ...b, key }));
  const receipt = await capture(b.key);
  assert.deepEqual(await capture(b.key), receipt);
  const search = () =>
    staff("owner", (sql, me) =>
      prospects(sql, me, { ...initial, campaign: c.tag, filter: "Audience" }),
    );
  const first = (await search()).rows[0];
  assert.equal(first.ref, receipt.ref);
  assert.equal(first.assigned, "daniel");
  await capture(crypto.randomUUID());
  const latest = await search();
  assert.equal(latest.total, 1);
  const touch = (lead: string, version: number, action = "log") =>
    staff("owner", (sql, me) =>
      outreach(sql, me, lead, {
        action,
        campaign: id,
        contact: "Call",
        note: "Test",
        version,
      }),
    );
  await assert.rejects(touch(first.id, 1), { status: 409 });
  const second = latest.rows[0];
  await touch(second.id, 1);
  assert.equal((await get(id)).outreach, 1);
  await touch(second.id, 2, "withdraw");
  assert.equal((await search()).total, 0);
  await assert.rejects(touch(second.id, 3), { status: 409 });
  assert.equal((await get(id)).opted, 0);
});
test("segments stay private to their creator and store no search terms", async () => {
  const { segment } = await import("../src/lib/server/marketing");
  const b = {
    name: "My leads " + crypto.randomUUID(),
    criteria: {
      stage: "qualified",
      villa: "L",
      assigned: "",
      channel: "",
      campaign: "",
    },
  };
  const { id } = await staff("owner", (sql, me) => segment(sql, me, b));
  const own = await staff("owner", (sql, me) => dashboard(sql, me, 30));
  assert.deepEqual(own.segments.find((s) => s.id === id)?.criteria, b.criteria);
  await assert.rejects(
    staff("owner", (sql, me) =>
      segment(sql, me, {
        ...b,
        criteria: { ...b.criteria, query: "Contact name" },
      }),
    ),
  );
  await assert.rejects(
    staff("backup", (sql, me) => segment(sql, me, { remove: id })),
    { status: 404 },
  );
  await staff("owner", (sql, me) => segment(sql, me, { remove: id }));
});
