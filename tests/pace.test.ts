import assert from "node:assert/strict";
import test from "node:test";
import { pace } from "../src/features/explorer/pace";

function run(cost: (pixels: number) => number, full: number) {
  const budget = pace();
  let time = 1000,
    pixels = budget.pixels(time, full);
  for (let i = 0; i < 400; i++) {
    time += cost(pixels);
    pixels = budget.pixels(time, full);
  }
  return pixels;
}

test("Movement draws every pixel when the display keeps up", () => {
  assert.equal(
    run(() => 16.7, 900000),
    900000,
  );
});

test("Movement drops to a sustainable size when pixels are the limit", () => {
  for (const full of [850000, 1500000]) {
    const pixels = run((n) => (n / full) * 60, full);
    assert.ok(pixels < full && pixels >= 320000);
    assert.ok((pixels / full) * 60 <= 36.1);
  }
  const least = run((n) => n / 1000, 900000);
  assert.ok(least >= 320000 && least < 340000);
});

test("Movement stays sharp when fewer pixels would not make it smoother", () => {
  assert.equal(
    run(() => 60, 850000),
    850000,
  );
});
