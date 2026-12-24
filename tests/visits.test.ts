import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { register } from "../src/lib/server/intake";
import { staff } from "../src/lib/server/session";
import { visit } from "../src/lib/server/visits";
after(() => db.end());
test("conflicting calendars, reschedule and cancel", async () => {
  const a = await register(buyer()),
    b = await register(buyer());
  const [one, two] =
    await db`select id from kh.leads where ref in (${a.ref},${b.ref})`;
  const start = Date.now() + 500000000 + Math.floor(Math.random() * 1e10);
  function schedule(
    id: string,
    version: number,
    status: string,
    ms: number,
    patch = false,
  ) {
    return staff("owner", (sql, me) =>
      visit(
        sql,
        me,
        id,
        {
          version,
          status,
          starts: new Date(ms).toISOString(),
          note: "Test call",
        },
        patch,
      ),
    );
  }
  const initial = await schedule(one.id, 1, "confirmed", start);
  await assert.rejects(schedule(two.id, 1, "confirmed", start + 1800000), {
    status: 409,
  });
  await schedule(initial.id, 2, "confirmed", start + 86400000, true);
  const jobs =
    await db`select state from kh.outbox where visit=${initial.id} order by revision`;
  assert.deepEqual(
    Array.from(jobs, (r) => r.state),
    ["cancelled", "queued"],
  );
  await schedule(initial.id, 3, "cancelled", start, true);
  const left =
    await db`select id from kh.outbox where visit=${initial.id} and state='queued'`;
  assert.equal(left.length, 0);
});
