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
