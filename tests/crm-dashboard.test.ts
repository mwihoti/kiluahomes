import assert from "node:assert/strict";
import { dashboard } from "../src/lib/server/marketing";
import { localDay } from "../src/lib/types";
import { scenario } from "./crm-fixture";

scenario(
  "Reject unsupported reporting windows before aggregation",
  async ({ sql, me }) => {
    await assert.rejects(dashboard(sql, me, 14), { status: 422 });
  },
);
scenario(
  "Separate the current week from the preceding seven days",
  async ({ sql, me }) => {
    const report = await dashboard(sql, me, 7);
    assert.deepEqual(report.current, {
      leads: 3,
      qualified: 1,
      visits: 1,
      sales: 0,
    });
    assert.deepEqual(report.previous, {
      leads: 1,
      qualified: 1,
      visits: 0,
      sales: 1,
    });
  },
);
scenario(
  "Fill empty dates through the Nairobi reporting day",
  async ({ sql, me }) => {
    const { days } = await dashboard(sql, me, 90);
    assert.equal(days.length, 90);
    assert.equal(days.at(-1)?.date, localDay());
    assert.deepEqual(
      days.slice(-7).map((d) => d.leads),
      [1, 0, 0, 1, 0, 1, 0],
    );
  },
);
scenario(
  "Rank traffic sources by volume and label missing campaign traffic",
  async ({ sql, me }) => {
    const { sources } = await dashboard(sql, me, 7);
    assert.deepEqual(sources, [
      { label: "instagram", count: 2 },
      { label: "direct", count: 1 },
    ]);
  },
);
scenario(
  "Retain past qualifications when a prospect is later lost",
  async ({ sql, me, c }) => {
    await sql`insert into kh.events(lead,actor,action) values(${c.id},${me.id},'Stage · qualified')`;
    assert.equal((await dashboard(sql, me, 7)).current.qualified, 2);
  },
);
scenario(
  "Exclude disputed conversions while preserving enquiry volume",
  async ({ sql, me, b, d }) => {
    await sql`insert into kh.decisions(lead,actor,decision,reason) values(${b.id},${me.id},'dispute','duplicate'),(${d.id},${me.id},'dispute','duplicate')`;
    const report = await dashboard(sql, me, 30);
    assert.deepEqual(report.current, {
      leads: 4,
      qualified: 0,
      visits: 0,
      sales: 0,
    });
    assert.equal(report.campaigns[0].attended, 0);
  },
);
scenario(
  "Count only verified wins as dashboard sales",
  async ({ sql, me, a }) => {
    await sql`update kh.leads set stage='won' where id=${a.id}`;
    const { current } = await dashboard(sql, me, 30);
    assert.equal(current.sales, 1);
    assert.equal(current.qualified, 3);
  },
);
scenario(
  "Scope the representative dashboard to accessible enquiries",
  async ({ sql, actor, rep, a }) => {
    const report = await dashboard(sql, await actor(rep), 30);
    assert.equal(report.current.leads, 1);
    assert.deepEqual(
      report.recent.map((row) => row.id),
      [a.id],
    );
    assert.equal(report.audience, 0);
  },
);
scenario(
  "Show only active offers in the campaign plot picker",
  async ({ sql, me }) => {
    const report = await dashboard(sql, me, 30);
    assert.deepEqual(report.plots, ["L05", "S05"]);
  },
);
scenario(
  "Return only referral partners for the development picker",
  async ({ sql, me, rep }) => {
    const report = await dashboard(sql, me, 30);
    assert.deepEqual(Array.from(report.reps), [{ id: rep, name: "Agent" }]);
  },
);
scenario(
  "Keep pending tasks and audience totals independent of report dates",
  async ({ sql, me, a, b }) => {
    const report = await dashboard(sql, me, 7);
    assert.equal(report.overdue, 1);
    assert.equal(report.audience, 2);
    assert.deepEqual(
      report.tasks.map((r) => r.id),
      [a.id, b.id],
    );
  },
);
