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
