import assert from "node:assert/strict";
import { decide, updateLead } from "../src/lib/server/actions";
import { scenario } from "./crm-fixture";

function update(assigned: string) {
  return {
    assigned,
    version: 1,
    stage: "contacted",
    task: "Confirm tour",
    due: new Date(Date.now() + 86400000).toISOString(),
  };
}

scenario(
  "Require evidence when manually accepting a referral",
  async ({ sql, me, a }) => {
    await assert.rejects(
      decide(sql, me, a.id, {
        version: 1,
        decision: "accept",
        manual: true,
        evidence: " ",
      }),
      { status: 422 },
    );
  },
);
scenario(
  "Require a reason for an existing buyer attribution ruling",
  async ({ sql, me, a }) => {
    await assert.rejects(
      decide(sql, me, a.id, { version: 1, decision: "known" }),
      { status: 422 },
    );
  },
);
scenario(
  "Queue the referral decision for the credited representative",
  async ({ sql, me, rep, a }) => {
    await decide(sql, me, a.id, { version: 1, decision: "accept" });
    const jobs =
      await sql`select recipient,kind from kh.outbox o join kh.events e on e.id=o.event where e.lead=${a.id}`;
    assert.deepEqual(Array.from(jobs), [{ recipient: rep, kind: "decision" }]);
  },
);
