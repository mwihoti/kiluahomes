import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { architecture } from "../src/features/explorer/architecture";
import { interior } from "../src/features/explorer/interior";
import { rooms, sample, type Pose } from "../src/features/explorer/route";
const start: Pose = [0, 5.3, 22.2, 0, -7, 43];
test("Every stop is on the same continuous route from the gate to above the roof", () => {
  assert.deepEqual(
    rooms.map((room) => room.photo),
    [10, 8, 13, 12, 11],
  );
  let previous = sample(0, start);
  for (let i = 1; i <= 2660; i++) {
    const current = sample(i / 100, start);
    assert.ok(current.every(Number.isFinite));
    const d = current.map((value, index) => Math.abs(value - previous[index]));
    assert.ok(
      d.slice(0, 3).every((delta) => delta < 0.16) &&
        d.slice(3).every((delta) => delta < 2),
    );
    previous = current;
  }
  assert.ok(previous[1] > 9.7);
});

test("The walking camera clears the doorway, stair treads, landings and roof opening", () => {
  const scene = new T.Scene();
  architecture(scene);
  interior(scene);
  const door = scene.getObjectByName("front door")!;
  door.rotation.y = -Math.PI / 2;
  scene.updateMatrixWorld();
  const solids: T.Box3[] = [];
  const cube = new T.Box3(
    new T.Vector3(-0.5, -0.5, -0.5),
    new T.Vector3(0.5, 0.5, 0.5),
  );
  scene.traverse((item) => {
    if (!(item instanceof T.Mesh) || !(item.geometry instanceof T.BoxGeometry))
      return;
    if (item instanceof T.InstancedMesh) {
      for (let i = 0; i < item.count; i++) {
        const m = new T.Matrix4();
        item.getMatrixAt(i, m);
        // Test the axis-aligned structure. Sloping handrails have oversized world bounds.
        if (!m.elements[6]) solids.push(cube.clone().applyMatrix4(m));
      }
    } else solids.push(cube.clone().applyMatrix4(item.matrixWorld));
  });
  for (let i = 285; i <= 2660; i++) {
    const [x, y, z] = sample(i / 100, start);
    const body = new T.Box3(
      new T.Vector3(x - 0.14, y - 1.18, z - 0.14),
      new T.Vector3(x + 0.14, y + 0.16, z + 0.14),
    );
    const hit = solids.find((s) => body.intersectsBox(s));
    assert.ok(!hit, "Obstruction at " + i / 100 + " s " + JSON.stringify(hit));
  }
});

test("The door clears the camera before entry and closes again on exit", async () => {
  const { walkthrough } = await import("../src/features/explorer/walk");
  const scene = new T.Scene();
  architecture(scene);
  const door = scene.getObjectByName("front door")!;
  const camera = new T.PerspectiveCamera(43, 2, 0.1, 180);
  camera.position.set(...(start.slice(0, 3) as [number, number, number]));
  camera.lookAt(0, 2.35, 0);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  const canvas = {
    getBoundingClientRect: () => ({
      width: 1000,
      height: 500,
      left: 0,
      top: 0,
    }),
  } as HTMLCanvasElement;
  const walk = walkthrough(
    scene,
    camera,
    canvas,
    () => {},
    () => {},
    () => {},
    { matches: false } as MediaQueryList,
  );
  assert.equal(walk.pointsAtDoor(500, 273), true);
  assert.equal(walk.pointsAtDoor(60, 100), false);
  walk.enter();
  for (let n = 0; n < 55; n++) {
    walk.frame(100 + n * 100);
    if (camera.position.z < 4.63) assert.equal(door.rotation.y, -Math.PI / 2);
  }
  assert.ok(camera.position.z < 2.6);
  walk.look(15, 0);
  assert.equal(walk.moving(), false);
  walk.jump(4);
  assert.equal(camera.position.y, 9.8);
  walk.leave();
  assert.equal(walk.active(), false);
  assert.equal(door.rotation.y, 0);
  assert.equal(camera.fov, 43);
  walk.destroy();
});
