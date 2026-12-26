import assert from "node:assert/strict";
import { ZodError } from "zod";
import { outreach } from "../src/lib/server/marketing";
import { scenario } from "./crm-fixture";

function call(campaign: string) {
  return {
    action: "log",
    campaign,
    version: 1,
    contact: "Call",
    note: "  Requested brochure  ",
  };
}

scenario(
  "Record the campaign and contact channel in the buyer timeline",
  async ({ sql, me, a, campaign }) => {
    await outreach(sql, me, a.id, { ...call(campaign), contact: "WhatsApp" });
    const [event] =
      await sql`select actor,action,note from kh.events where lead=${a.id}`;
    assert.deepEqual(event, {
      actor: me.id,
      action: "Outreach · open-day",
      note: "Open day · WhatsApp · Requested brochure",
    });
  },
);
scenario(
  "Preserve the original response time on later outreach",
  async ({ sql, me, a, campaign }) => {
    await sql`update kh.leads set responded=created where id=${a.id}`;
    await outreach(sql, me, a.id, call(campaign));
    const [lead] =
      await sql`select responded=created as preserved,version from kh.leads where id=${a.id}`;
    assert.deepEqual(lead, { preserved: true, version: 2 });
  },
);
scenario(
  "Reject stale outreach logs without another contact event",
  async ({ sql, me, a, campaign }) => {
    await outreach(sql, me, a.id, call(campaign));
    await assert.rejects(outreach(sql, me, a.id, call(campaign)), {
      status: 409,
    });
    assert.equal(
      (await sql`select id from kh.events where lead=${a.id}`).length,
      1,
    );
  },
);
scenario(
  "Require a descriptive outreach note after trimming",
  async ({ sql, me, a, campaign }) => {
    await assert.rejects(
      outreach(sql, me, a.id, { ...call(campaign), note: "  " }),
      ZodError,
    );
  },
);
scenario(
  "Decline outreach for paused campaigns without advancing the lead",
  async ({ sql, me, a, campaign }) => {
    await sql`update kh.campaigns set state='Paused' where id=${campaign}`;
    await assert.rejects(outreach(sql, me, a.id, call(campaign)), {
      status: 409,
    });
    const [lead] =
      await sql`select version,responded from kh.leads where id=${a.id}`;
    assert.deepEqual(lead, { version: 1, responded: null });
  },
);
scenario(
  "Require a visible campaign for outreach attribution",
  async ({ sql, me, a }) => {
    await assert.rejects(outreach(sql, me, a.id, call(crypto.randomUUID())), {
      status: 409,
    });
  },
);
scenario(
  "Prevent assigned representatives from recording campaign contacts",
  async ({ sql, actor, rep, a, campaign }) => {
    await assert.rejects(
      outreach(sql, await actor(rep), a.id, call(campaign)),
      { status: 403 },
    );
  },
);
scenario(
  "Keep withdrawal separate from first sales response time",
  async ({ sql, me, a }) => {
    await outreach(sql, me, a.id, { action: "withdraw", version: 1 });
    const [lead] =
      await sql`select responded,version,marketing from kh.marketing_leads where id=${a.id}`;
    assert.deepEqual(lead, { responded: null, version: 2, marketing: false });
  },
);
scenario(
  "Audit consent withdrawal once even when the action is retried",
  async ({ sql, me, a }) => {
    await outreach(sql, me, a.id, { action: "withdraw", version: 1 });
    await assert.rejects(
      outreach(sql, me, a.id, { action: "withdraw", version: 2 }),
      { status: 409 },
    );
    const events = await sql`select action from kh.events where lead=${a.id}`;
    assert.deepEqual(
      Array.from(events, (e) => e.action),
      ["Marketing withdrawn"],
    );
  },
);
