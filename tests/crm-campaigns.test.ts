import assert from "node:assert/strict";
import { ZodError } from "zod";
import { campaigns, writeCampaign } from "../src/lib/server/campaigns";
import { scenario } from "./crm-fixture";

const details = {
  name: "  Coast & Sea  ",
  budget: 20000,
  spent: 0,
  copy: "  Book a tour  ",
  state: "Draft",
};
const draft = {
  ...details,
  channel: "Facebook",
  medium: "paid-social",
  plot: null,
  representative: null,
};

scenario(
  "Trim campaign copy and normalize punctuation in tracking tags",
  async ({ sql, me }) => {
    const { id } = await writeCampaign(sql, me, draft);
    const c = (await campaigns(sql, me)).find((row) => row.id === id)!;
    assert.equal(c.copy, "Book a tour");
    assert.equal(c.name, "Coast & Sea");
    assert.match(c.tag, /^coast-sea-[a-f0-9]{10}$/);
  },
);
scenario(
  "Use a stable tag prefix for titles without Latin letters",
  async ({ sql, me }) => {
    const { id } = await writeCampaign(sql, me, { ...draft, name: "海岸" });
    const c = (await campaigns(sql, me)).find((row) => row.id === id)!;
    assert.match(c.tag, /^kilua-[a-f0-9]{10}$/);
  },
);
scenario(
  "Give repeat campaign titles independent tracking tags",
  async ({ sql, me }) => {
    await writeCampaign(sql, me, draft);
    await writeCampaign(sql, me, draft);
    const tags = (await campaigns(sql, me))
      .filter((c) => c.name === "Coast & Sea")
      .map((c) => c.tag);
    assert.equal(new Set(tags).size, 2);
  },
);
scenario(
  "Reject fractional campaign costs in whole shilling budgets",
  async ({ sql, me }) => {
    await assert.rejects(
      writeCampaign(sql, me, { ...draft, spent: 1.5 }),
      ZodError,
    );
  },
);
scenario(
  "Reject campaign budgets above the reporting ceiling",
  async ({ sql, me }) => {
    await assert.rejects(
      writeCampaign(sql, me, { ...draft, budget: 2000000001 }),
      ZodError,
    );
  },
);
scenario(
  "Block negative spend on existing campaigns",
  async ({ sql, me, campaign }) => {
    await assert.rejects(
      writeCampaign(sql, me, { ...details, spent: -1, version: 1 }, campaign),
      ZodError,
    );
  },
);
scenario(
  "Keep unrecognized acquisition channels out of campaign reports",
  async ({ sql, me }) => {
    await assert.rejects(
      writeCampaign(sql, me, { ...draft, channel: "Unlisted" }),
      ZodError,
    );
  },
);
scenario(
  "Prevent tracking medium changes during campaign edits",
  async ({ sql, me, campaign }) => {
    await assert.rejects(
      writeCampaign(
        sql,
        me,
        { ...details, version: 1, medium: "cpc" },
        campaign,
      ),
      ZodError,
    );
  },
);
scenario("Reject links to sold inventory", async ({ sql, me }) => {
  await assert.rejects(writeCampaign(sql, me, { ...draft, plot: "S01" }), {
    status: 422,
  });
});
scenario(
  "Require valid price verification before linking an expired offer",
  async ({ sql, me }) => {
    await assert.rejects(writeCampaign(sql, me, { ...draft, plot: "L06" }), {
      status: 422,
    });
  },
);
scenario(
  "Exclude unpublished plots from public campaign destinations",
  async ({ sql, me }) => {
    await assert.rejects(writeCampaign(sql, me, { ...draft, plot: "S09" }), {
      status: 422,
    });
  },
);
scenario(
  "Disallow coordinator accounts as referral partners",
  async ({ sql, me }) => {
    await assert.rejects(
      writeCampaign(sql, me, { ...draft, representative: me.id }),
      { status: 422 },
    );
  },
);
scenario(
  "Resolve a valid plot and representative in a new campaign",
  async ({ sql, me, rep }) => {
    const { id } = await writeCampaign(sql, me, {
      ...draft,
      plot: "L05",
      representative: rep,
    });
    const c = (await campaigns(sql, me)).find((row) => row.id === id)!;
    assert.equal(c.referral, "coast");
    assert.equal(c.plot, "L05");
    assert.equal(c.leads, 0);
  },
);
scenario(
  "Attribute each campaign revision to its actual editor",
  async ({ sql, actor, backup, campaign }) => {
    await writeCampaign(
      sql,
      await actor(backup),
      { ...details, state: "Paused", version: 1 },
      campaign,
    );
    const [c] =
      await sql`select editor,version,state from kh.campaigns where id=${campaign}`;
    assert.deepEqual(c, { editor: backup, version: 2, state: "Paused" });
  },
);
scenario(
  "Distinguish campaign enquiries from unique marketable contacts",
  async ({ sql, me }) => {
    const [c] = await campaigns(sql, me);
    assert.deepEqual(
      [c.leads, c.qualified, c.attended, c.sales, c.opted],
      [2, 1, 1, 0, 1],
    );
  },
);
