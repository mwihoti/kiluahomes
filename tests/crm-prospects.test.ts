import assert from "node:assert/strict";
import { prospects } from "../src/lib/server/marketing";
import { initial, type Search } from "../src/features/marketing/types";
import { scenario, type Context } from "./crm-fixture";

async function names({ sql, me }: Context, criteria: Partial<Search>) {
  const page = await prospects(sql, me, { ...initial, ...criteria });
  return page.rows.map((p) => p.name);
}

scenario(
  "Match buyer names across capitalization and outer whitespace",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { query: "  aDa nOr  " }), ["Ada North"]);
  },
);
scenario(
  "Find international phone records by a local Kenyan prefix",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { query: "071234" }), [
      "Ada North",
      "Brian West",
    ]);
  },
);
scenario("Look up a receipt reference regardless of case", async (ctx) => {
  assert.deepEqual(await names(ctx, { query: ctx.c.ref.toUpperCase() }), [
    "Carol South",
  ]);
});
scenario(
  "Treat wildcard characters literally in prospect searches",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { query: "%" }), []);
  },
);
scenario("Combine villa size with stage and plot code filters", async (ctx) => {
  assert.deepEqual(
    await names(ctx, { query: "s05", stage: "qualified", villa: "S" }),
    ["Brian West"],
  );
  assert.deepEqual(
    await names(ctx, { query: "s05", stage: "qualified", villa: "L" }),
    [],
  );
});
scenario(
  "Narrow a campaign to one assignee across channel casing",
  async (ctx) => {
    assert.deepEqual(
      await names(ctx, {
        campaign: "open-day",
        assigned: ctx.rep,
        channel: "INSTAGRAM",
      }),
      ["Ada North"],
    );
    assert.deepEqual(
      await names(ctx, { campaign: "search", assigned: ctx.rep }),
      [],
    );
  },
);
scenario(
  "List both enquiries for a duplicate phone in newest first order",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { filter: "Duplicates" }), [
      "Ada North",
      "Brian West",
    ]);
  },
);
scenario(
  "Include just the latest permission per phone in the audience",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { filter: "Audience" }), [
      "Ada North",
      "David East",
    ]);
  },
);
scenario("Keep completed appointments out of pending visits", async (ctx) => {
  assert.deepEqual(await names(ctx, { filter: "Visits" }), ["Ada North"]);
});
scenario("Remove decided enquiries from the review queue", async (ctx) => {
  const { sql, me, b } = ctx;
  await sql`insert into kh.decisions(lead,actor,decision) values(${b.id},${me.id},'accept')`;
  assert.deepEqual(await names(ctx, { filter: "Review" }), [
    "Ada North",
    "Carol South",
    "David East",
  ]);
});
scenario(
  "Limit overdue work to open leads with elapsed deadlines",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { filter: "Overdue" }), ["Ada North"]);
  },
);
scenario(
  "Order follow-ups by deadline ahead of acquisition date",
  async (ctx) => {
    const { sql, b } = ctx;
    await sql`update kh.leads set due=now()-interval '1 day' where id=${b.id}`;
    assert.deepEqual(await names(ctx, { filter: "Follow-ups" }), [
      "Brian West",
      "Ada North",
    ]);
  },
);
scenario(
  "Separate leads without a representative from direct traffic",
  async (ctx) => {
    assert.deepEqual(await names(ctx, { filter: "Unattributed" }), [
      "Brian West",
      "Carol South",
      "David East",
    ]);
  },
);
scenario(
  "Preserve the matching lead total across paginated searches",
  async ({ sql, me, c, d }) => {
    const page = await prospects(sql, me, { ...initial, page: 1 }, 2);
    assert.equal(page.total, 4);
    assert.deepEqual(
      page.rows.map((p) => p.id),
      [c.id, d.id],
    );
    assert.equal("total" in page.rows[0], false);
  },
);
