import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { register } from "../src/lib/server/intake";
import { staff } from "../src/lib/server/session";
import { detail } from "../src/lib/server/queue";
import { decide } from "../src/lib/server/actions";
after(() => db.end());
test("one decision visible to referrer only inside scope", async () => {
  const receipt = await register(buyer());
  const [{ id }] = await db`select id from kh.leads where ref=${receipt.ref}`;
  const read = (who: string) => staff(who, (sql) => detail(sql, id));
  const act = (who: string) =>
    staff(who, (sql, me) =>
      decide(sql, me, id, { version: 1, decision: "accept" }),
    );
  for (const who of ["second", "outsider", "revoked"])
    await assert.rejects(read(who));
  await assert.rejects(act("daniel"), { status: 403 });
  const results = await Promise.allSettled([act("owner"), act("owner")]);
  assert.equal(
    results.filter((r) => r.status === "fulfilled").length,
    1,
    JSON.stringify(results),
  );
  assert.equal((await read("daniel")).decision, "accept");
});
