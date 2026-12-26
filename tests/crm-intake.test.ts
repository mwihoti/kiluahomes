import test from "node:test";
import assert from "node:assert/strict";
import { enquiry } from "../src/lib/server/validation";
import { notice } from "../src/lib/types";
const input = {
  name: "Example Buyer",
  phone: "+254712345678",
  key: crypto.randomUUID(),
  kind: "callback",
  code: "L05",
  permission: true,
  notice,
};

test("Default optional marketing permission to off for callback requests", () => {
  const parsed = enquiry.parse(input);
  assert.equal(parsed.marketing, false);
  assert.equal(parsed.kind, "callback");
});

test("Keep project updates independent from permission to respond", () => {
  assert.equal(
    enquiry.safeParse({ ...input, permission: false, marketing: true }).success,
    false,
  );
});

test("Reject superseded disclosure versions before capturing a lead", () => {
  assert.equal(
    enquiry.safeParse({ ...input, notice: "old-notice" }).success,
    false,
  );
});

test("Normalize retry key casing before comparing enquiry fingerprints", () => {
  assert.equal(
    enquiry.parse({ ...input, key: input.key.toUpperCase() }).key,
    input.key,
  );
});

test("Map formatted Kenyan and international numbers to one contact key", () => {
  const phones = ["0712 345 678", "+254 712-345-678", "(0712) 345678"];
  for (const phone of phones)
    assert.equal(enquiry.parse({ ...input, phone }).phone, input.phone);
});

test("Keep foreign contacts in their own calling region", () => {
  const result = enquiry.parse({ ...input, phone: "+1 (202) 555-0123" });
  assert.equal(result.phone, "+12025550123");
});

test("Trim buyer names and messages before persisting enquiry text", () => {
  const result = enquiry.parse({
    ...input,
    name: "  Example Buyer ",
    message: "  Morning visit  ",
  });
  assert.equal(result.name, input.name);
  assert.equal(result.message, "Morning visit");
});

test("Reject staff assignment fields in public enquiry requests", () => {
  assert.equal(
    enquiry.safeParse({ ...input, assigned: "owner" }).success,
    false,
  );
});

test("Strip unapproved tracking fields before storing referral history", () => {
  const result = enquiry.parse({
    ...input,
    first: { ref: "daniel", phone: input.phone },
    last: { utm_source: "google", email: "test@example.test" },
  });
  assert.deepEqual(result.first, { ref: "daniel" });
  assert.deepEqual(result.last, { utm_source: "google" });
});

test("Validate explicit alternatives requests without requiring a visit date", () => {
  const parsed = enquiry.parse({ ...input, kind: "alternatives", code: "L01" });
  assert.equal(parsed.kind, "alternatives");
  assert.equal(parsed.code, "L01");
  assert.equal(parsed.date, undefined);
});
