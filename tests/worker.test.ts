import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { register } from "../src/lib/server/intake";
import { next } from "../src/lib/server/worker";
import { delays } from "../src/lib/server/delivery";
after(() => db.end());
test("mail failure is isolated from intake", async () => {
  const receipt = await register(buyer());
  const [job] =
    await db`select o.id from kh.outbox o join kh.events e on e.id=o.event join kh.leads l on l.id=e.lead where l.ref=${receipt.ref}`;
  await db`update kh.outbox set run_at='2001-01-01' where id=${job.id}`;
  assert.deepEqual(delays, [1, 5, 15, 60]);
  await next(async () => {
    throw Error("Offline");
  });
  const [failed] =
    await db`select state,attempts,run_at>now() delayed from kh.outbox where id=${job.id}`;
  assert.equal(failed.state, "queued");
  assert.equal(failed.delayed, true);
  await db`update kh.outbox set state='leased',lease=now()-interval '1 minute',run_at='2001-01-01' where id=${job.id}`;
  await next();
  const [retried] = await db`select * from kh.outbox where id=${job.id}`;
  assert.equal(retried.state, "accepted");
  assert.equal(retried.attempts, 2);
});
test("one escalation after a business day", async () => {
  const { escalate } = await import("../src/lib/server/worker");
  const receipt = await register(buyer());
  const [lead] =
    await db`update kh.leads set created=now()-interval '4 days' where ref=${receipt.ref} returning id`;
  await escalate();
  await escalate();
  const [r] =
    await db`select count(*) jobs from kh.outbox o join kh.events e on e.id=o.event where e.lead=${lead.id} and o.kind='escalation'`;
  assert.equal(+r.jobs, 1);
});
