import test, { after } from "node:test";
import assert from "node:assert/strict";
import { buyer, db } from "./helpers";
import { register } from "../src/lib/server/intake";
import { enquiry } from "../src/lib/server/validation";
import { payments } from "../src/lib/terms";
import { wrap } from "../src/features/explorer/angles";
after(() => db.end());
test("check consent, phone and date", async () => {
  assert.equal(enquiry.parse(buyer()).phone, "+254712345678");
  for (const patch of [
    { phone: "123" },
    { name: "" },
    { message: "a".repeat(601) },
    { permission: false },
    { date: "2025-02-29" },
  ])
    assert.equal(enquiry.safeParse({ ...buyer(), ...patch }).success, false);
  await assert.rejects(register({ ...buyer(), date: "2020-01-01" }), {
    status: 422,
  });
});
test("do not silently replace sold or invalid codes", async () => {
  const data = { ...buyer(), code: "S01" };
  await assert.rejects(register(data), { status: 409 });
  await assert.rejects(register({ ...data, code: "S99" }), { status: 422 });
  assert.equal(
    (await register({ ...data, kind: "alternatives" })).kind,
    "alternatives",
  );
});
test("instalments, rounding and camera wrap", () => {
  const terms = payments(13500001, 17, 18);
  assert.equal(
    Math.round((terms.deposit + terms.monthly * 17 + terms.last) * 100),
    1350000100,
  );
  assert.equal(wrap(359 + 1, 360), 0);
  assert.equal(wrap(-1, 12), 11);
});
