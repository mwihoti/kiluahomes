import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { architecture } from "../src/features/explorer/architecture";
import { grounds } from "../src/features/explorer/grounds";
import { plotFor, type PlotType } from "../src/features/explorer/plots";

function build(type: PlotType) {
  const scene = new T.Scene();
  grounds(
    scene,
    architecture(scene),
    undefined,
    undefined,
    undefined,
    0.2,
    type,
  );
  scene.updateMatrixWorld(true);
  return scene;
}
const cars = (scene: T.Scene) =>
  scene.children.filter((item) => item.name === "Car");

test("each villa option has its own parking", () => {
  assert.equal(plotFor("S"), "standard");
  assert.equal(plotFor("L"), "large");
  assert.equal(cars(build("standard")).length, 2);
  assert.equal(cars(build("large")).length, 4);
});

test("parked cars leave the walk to the front door clear", () => {
  for (const type of ["standard", "large"] as const)
    for (const car of cars(build(type))) {
      const bounds = new T.Box3().setFromObject(car);
      assert.ok(bounds.min.x > 0.7 || bounds.max.x < -0.7);
      assert.ok(bounds.max.z < 10.4, "clear of the gate");
      assert.ok(bounds.min.z > 4.2, "clear of the house");
    }
});

