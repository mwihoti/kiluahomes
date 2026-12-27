import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { architecture } from "../src/features/explorer/architecture";
import { grounds } from "../src/features/explorer/grounds";
import { entrance } from "../src/features/explorer/entrance";
import { frontTargetHeight, presets } from "../src/features/explorer/angles";

test("Keep the front door visible from the driveway through full zoom-out", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const box = architecture(scene);
  entrance(scene, box);
  const clear = grounds(scene, box);
  for (const distance of [1, 1.75, 2.1]) {
    const target = new T.Vector3(0, frontTargetHeight, 0);
    camera.position
      .set(...presets.Front)
      .sub(target)
      .multiplyScalar(distance)
      .add(target);
    clear(camera);
    scene.updateMatrixWorld();
    const ray = new T.Raycaster(
      camera.position,
      new T.Vector3(0, 2, 2.78).sub(camera.position).normalize(),
    );
    const [hit] = ray.intersectObjects(scene.children);
    assert.ok(
      hit && Math.abs(hit.point.z - 2.78) < 0.01,
      "Landscaping must not obscure the front door",
    );
  }
});
test("Opening both gate leaves clears the centre of the entrance", () => {
  const scene = new T.Scene();
  const move = entrance(scene, architecture(scene));
  const ray = new T.Raycaster(
    // Aim at a pale rather than one of the gaps between them.
    new T.Vector3(0.39, 1, 16),
    new T.Vector3(0, 0, -1),
  );
  for (const [open, depth] of [
    [0, 10.695],
    [1, 2.78],
    [0, 10.695],
  ]) {
    move(open);
    scene.updateMatrixWorld();
    const [hit] = ray.intersectObjects(scene.children);
    assert.ok(Math.abs(hit.point.z - depth) < 0.015);
  }
});
