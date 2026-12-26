import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { api, body, raw, Failure } from "../src/lib/server/http";

const origin = process.env.APP_URL || "https://kilua.example";
function form(value: string, headers: Record<string, string> = {}) {
  return new Request(origin + "/api/staff/search", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json", ...headers },
    body: value,
  });
}

test("Accept UTF-8 JSON from the configured staff form", async () => {
  const req = form('{"query":"L05"}', {
    "Content-Type": "application/json; charset=utf-8",
  });
  assert.deepEqual(await body(req), { query: "L05" });
});

test("Reject staff form writes from an unrelated origin", async () => {
  await assert.rejects(body(form("{}", { origin: "https://other.example" })), {
    status: 403,
  });
});

test("Require a verifiable browser origin for lead searches", async () => {
  const req = form("{}");
  req.headers.delete("origin");
  await assert.rejects(body(req), { status: 403 });
});

test("Reject form-encoded payloads on JSON staff endpoints", async () => {
  const req = form("name=Test", {
    "Content-Type": "application/x-www-form-urlencoded",
  });
  await assert.rejects(body(req), { status: 403 });
});

test("Return a validation error for truncated campaign JSON", async () => {
  await assert.rejects(body(form('{"campaign":')), {
    status: 422,
    message: "Invalid JSON",
  });
});

test("Distinguish a missing request stream from an empty object", async () => {
  await assert.rejects(raw(new Request(origin)), {
    status: 422,
    message: "Missing body",
  });
});

test("Allow webhook bodies exactly at their byte limit", async () => {
  const payload = "é".repeat(50);
  assert.equal(await raw(form(payload), 100), payload);
});

test("Measure multibyte request limits in bytes", async () => {
  await assert.rejects(raw(form("é".repeat(51)), 100), { status: 413 });
});

test("Keep committed lead receipts private and preserve the creation status", async () => {
  const receipt = { ref: "KH-EXAMPLE", kind: "callback" };
  const response = await api(async () => receipt, 201);
  assert.equal(response.status, 201);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), receipt);
});

test("Preserve retry guidance when intake is rate limited", async () => {
  const response = await api(async () => {
    throw new Failure(429, "Try again later.");
  });
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { error: "Try again later." });
});

test("Identify invalid CRM fields without reflecting submitted values", async () => {
  const response = await api(async () =>
    z.object({ budget: z.number() }).parse({ budget: "private input" }),
  );
  assert.equal(response.status, 422);
  assert.deepEqual(await response.json(), { error: "Check budget." });
});

test("Convert database write conflicts to safe retry responses", async () => {
  for (const code of ["23505", "40001", "23P01"]) {
    const response = await api(async () => {
      throw { code, detail: "Confidential record" };
    });
    assert.equal(response.status, 409);
    assert.doesNotMatch(await response.text(), /Confidential/);
  }
});
