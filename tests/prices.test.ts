import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { available, ladder, millions, plan, stock } from "../src/lib/prices";
import type { Plot } from "../src/lib/types";

function plot(code: string, price: number | null, status: Plot["status"]) {
  return {
    ...{ code, price, status, x: 0, y: 0, version: 1, expires: null },
    minimum: 15,
    months: 15,
  };
}
// The training stock comes from the published price list.
const seed = readFileSync("supabase/seed.sql", "utf8");
const listed = [...seed.matchAll(/\('([SL]\d\d)',(\d+),'(\w+)'\)/g)].map(
  ([, code, price, status]) => plot(code, +price, status as Plot["status"]),
);
const shape = (prefix: string) =>
  ladder(listed, prefix).map((t) => [t.price, t.sold, t.left, t.state]);

test("every plot has a listed price", () => {
  assert.equal(listed.length, 34);
  assert.equal(new Set(listed.map((p) => p.code)).size, 34);
});

test("standard homes follow the published price steps", () => {
  assert.deepEqual(shape("S"), [
    [7900000, 4, 0, "sold out"],
    [9500000, 0, 2, "current"],
    [12500000, 0, 14, "later"],
  ]);
});

test("large villas follow the published price steps", () => {
  assert.deepEqual(shape("L"), [
    [13500000, 2, 1, "current"],
    [16800000, 0, 2, "later"],
    [18000000, 0, 9, "later"],
  ]);
});

test("stock counts match the published totals", () => {
  assert.deepEqual(stock(ladder(listed, "S")), { left: 16, sold: 4 });
  assert.deepEqual(stock(ladder(listed, "L")), { left: 12, sold: 2 });
});

test("deposits and instalments match the published payment plan", () => {
  const rows = ["S", "L"].flatMap((prefix) =>
    available(ladder(listed, prefix)).map((tier) => {
      const terms = plan(tier)!;
      return [tier.price, terms.deposit, Math.round(terms.monthly)];
    }),
  );
  assert.deepEqual(rows, [
    [9500000, 1425000, 538333],
    [12500000, 1875000, 708333],
    [13500000, 2025000, 765000],
    [16800000, 2520000, 952000],
    [18000000, 2700000, 1020000],
  ]);
});

test("plots without a current price stay out of the ladder", () => {
  assert.deepEqual(ladder([plot("S01", null, "unverified")], "S"), []);
});

test("a fully reserved step is neither sold out nor current", () => {
  const steps = ladder(
    [plot("S01", 1, "reserved"), plot("S02", 2, "available")],
    "S",
  );
  assert.deepEqual(
    steps.map((t) => t.state),
    ["reserved", "current"],
  );
});

test("short prices keep their decimals", () => {
  assert.equal(millions(9500000), "KSh 9.5M");
  assert.equal(millions(18000000), "KSh 18M");
});
