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

