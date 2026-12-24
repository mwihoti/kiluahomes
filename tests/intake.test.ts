import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { register } from "../src/lib/server/intake";
after(() => db.end());
test("same payload, one lead and two jobs", async () => {
  const data = buyer();
  const receipts = await Promise.all(
    Array.from({ length: 5 }, () => register(data)),
  );
  assert.equal(new Set(receipts.map((r) => r.ref)).size, 1);
  const [r] =
    await db`select count(distinct l.id) leads,count(*) jobs from kh.leads l join kh.events e on e.lead=l.id join kh.outbox o on o.event=e.id where l.key=${data.key}`;
  assert.equal(+r.jobs, 2);
  assert.equal(+r.leads, 1);
  await assert.rejects(register({ ...data, code: "L05" }), { status: 409 });
  assert.notEqual((await register(buyer())).ref, receipts[0].ref);
});
