import assert from "node:assert/strict";
import { visit } from "../src/lib/server/visits";
import { scenario } from "./crm-fixture";

function booking(status: string, version = 1) {
  return {
    status,
    version,
    starts: new Date(Date.now() + 2 * 86400000).toISOString(),
    note: "Phone confirmation",
  };
}

scenario(
  "Require coordinator access to propose a tour",
  async ({ sql, actor, rep, a }) => {
    await assert.rejects(
      visit(sql, await actor(rep), a.id, booking("proposed"), false),
      { status: 403 },
    );
  },
);
scenario(
  "Return a missing visit response for unknown appointment edits",
  async ({ sql, me }) => {
    await assert.rejects(
      visit(sql, me, crypto.randomUUID(), booking("confirmed"), true),
      { status: 404 },
    );
  },
);
scenario(
  "Reject confirmations for appointment times in the past",
  async ({ sql, me, a }) => {
    await assert.rejects(
      visit(
        sql,
        me,
        a.id,
        { ...booking("confirmed"), starts: new Date(0).toISOString() },
        false,
      ),
      { status: 422 },
    );
  },
);
scenario(
  "Protect completed tours against rescheduling",
  async ({ sql, me, b }) => {
    await assert.rejects(visit(sql, me, b.id, booking("proposed"), false), {
      status: 409,
    });
  },
);
scenario(
  "Block no-show reports before the scheduled visit",
  async ({ sql, me, a }) => {
    const v = await visit(sql, me, a.id, booking("confirmed"), false);
    await assert.rejects(visit(sql, me, v.id, booking("no-show", 2), true), {
      status: 409,
    });
  },
);
scenario(
  "Keep tentative visits off the reminder queue",
  async ({ sql, me, a }) => {
    const v = await visit(sql, me, a.id, booking("proposed"), false);
    assert.equal(
      (await sql`select id from kh.outbox where visit=${v.id}`).length,
      0,
    );
  },
);
scenario(
  "Schedule a reminder one day before a confirmed tour",
  async ({ sql, me, a }) => {
    const data = booking("confirmed");
    const v = await visit(sql, me, a.id, data, false);
    const [job] =
      await sql`select recipient,revision,run_at from kh.outbox where visit=${v.id} and kind='reminder'`;
    assert.deepEqual(job, {
      recipient: me.id,
      revision: v.version,
      run_at: new Date(Date.parse(data.starts) - 86400000),
    });
  },
);
scenario(
  "Allow back-to-back tours at the exact one-hour boundary",
  async ({ sql, me, a, b }) => {
    const data = booking("confirmed");
    await sql`update kh.visits set status='confirmed',starts=${data.starts}::timestamptz-interval '1 hour' where lead=${b.id}`;
    await visit(sql, me, a.id, data, false);
    assert.equal(
      (await sql`select id from kh.visits where status='confirmed'`).length,
      2,
    );
  },
);
