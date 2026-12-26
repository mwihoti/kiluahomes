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
scenario(
  "Store manual dispute evidence alongside the coordinator identity",
  async ({ sql, me, a }) => {
    await decide(sql, me, a.id, {
      version: 1,
      decision: "dispute",
      manual: true,
      reason: "Duplicate",
      evidence: "  Earlier form  ",
    });
    const [row] =
      await sql`select actor,decision,reason,evidence from kh.decisions where lead=${a.id}`;
    assert.deepEqual(row, {
      actor: me.id,
      decision: "dispute",
      reason: "Duplicate",
      evidence: "Earlier form",
    });
  },
);
scenario(
  "Stop representatives transferring their assigned prospects",
  async ({ sql, actor, rep, a, backup }) => {
    await assert.rejects(
      updateLead(sql, await actor(rep), a.id, update(backup)),
      { status: 403 },
    );
  },
);
scenario(
  "Reserve verified sale approval for managers",
  async ({ sql, actor, rep, a }) => {
    await assert.rejects(
      updateLead(sql, await actor(rep), a.id, {
        ...update(rep),
        stage: "won",
        note: "Receipt",
      }),
      { status: 403 },
    );
  },
);
scenario(
  "Require a loss reason before closing an opportunity",
  async ({ sql, me, a, rep }) => {
    await assert.rejects(
      updateLead(sql, me, a.id, { ...update(rep), stage: "lost", note: " " }),
      { status: 422 },
    );
  },
);
scenario(
  "Prevent reopening a closed opportunity through a task edit",
  async ({ sql, me, c }) => {
    await assert.rejects(updateLead(sql, me, c.id, update(me.id)), {
      status: 409,
    });
  },
);
scenario(
  "Save follow-up details with the new owner and lead revision",
  async ({ sql, me, a, backup }) => {
    const data = update(backup);
    await updateLead(sql, me, a.id, data);
    const [lead] =
      await sql`select stage,assigned,version,task,due from kh.leads where id=${a.id}`;
    assert.deepEqual(lead, { ...data, due: new Date(data.due), version: 2 });
  },
);
scenario(
  "Record sale evidence and retire the plot on a verified win",
  async ({ sql, me, a, rep }) => {
    await updateLead(sql, me, a.id, {
      ...update(rep),
      stage: "won",
      note: "Receipt 123",
    });
    const [sale] =
      await sql`select s.actor,s.evidence,p.status,l.stage from kh.sales s join kh.leads l on s.lead=l.id join kh.plots p using(development,code) where l.id=${a.id}`;
    assert.deepEqual(sale, {
      actor: me.id,
      evidence: "Receipt 123",
      status: "sold",
      stage: "won",
    });
  },
);
