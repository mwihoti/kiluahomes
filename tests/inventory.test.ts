import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { listings } from "../src/lib/server/listings";
import { register } from "../src/lib/server/intake";
import { staff } from "../src/lib/server/session";
import { inventory } from "../src/lib/server/inventory";
import { report } from "../src/lib/server/report";
after(() => db.end());
test("published but expired plot suppresses terms and denies visits", async () => {
  const code = "S98";
  await db`insert into kh.plots(development,code,x,y,status,price,minimum,months,published,reviewer,verified,expires)
 values ('vipingo',${code},0,0,'available',100,10,18,true,'fixture',now()-interval '2 days',now()-interval '1 day')`;
  try {
    const plot = (await listings()).find((p) => p.code === code);
    assert.equal(plot?.price, null);
    assert.equal(plot?.status, "unverified");
    await assert.rejects(register({ ...buyer(), code }), { status: 409 });
    await assert.rejects(
      staff("daniel", (sql, me) => inventory(sql, me, code, {})),
      { status: 403 },
    );
    await assert.rejects(
      staff("daniel", (sql, me) => report(sql, me, true)),
      { status: 403 },
    );
  } finally {
    await db`delete from kh.plots where code=${code} and reviewer='fixture'`;
  }
});
