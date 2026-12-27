import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { architecture } from "../src/features/explorer/architecture";
import { villaFinishes } from "../src/features/explorer/finishes";
import { interior } from "../src/features/explorer/interior";
import { rooms, sample, type Pose } from "../src/features/explorer/route";
const start: Pose = [0, 5.3, 22.2, 0, -7, 43];
test("Every stop is on the same continuous route from the gate to above the roof", () => {
  assert.deepEqual(
    rooms.flatMap((room) => (room.photo ? [room.photo] : [])),
    [10, 8, 12, 13, 11, 20],
  );
  let previous = sample(0, start);
  for (let i = 1; i <= rooms.at(-1)!.at * 100; i++) {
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

test("Camera clears the kitchen door, stair treads, bedroom furniture and balcony parapet", () => {
  const scene = new T.Scene();
  architecture(scene);
  const villa = interior(scene);
  const sliding = villa.children.filter((obj) =>
    obj.name.endsWith("sliding door"),
  );
  assert.equal(sliding.length, 3);
  const door = scene.getObjectByName("front door")!;
  door.rotation.y = -Math.PI / 2;
  scene.updateMatrixWorld();
  const solids: T.Box3[] = [];
  const cube = new T.Box3(
    new T.Vector3(-0.5, -0.5, -0.5),
    new T.Vector3(0.5, 0.5, 0.5),
  );
  scene.traverse((item) => {
    if (!(item instanceof T.Mesh) || sliding.includes(item.parent!)) return;
    if (item.geometry.type === "RoundedBoxGeometry") {
      solids.push(new T.Box3().setFromObject(item));
      return;
    }
    if (!(item.geometry instanceof T.BoxGeometry)) return;
    if (item instanceof T.InstancedMesh) {
      for (let i = 0; i < item.count; i++) {
        const m = new T.Matrix4();
        item.getMatrixAt(i, m);
        // Test the axis-aligned structure. Sloping handrails have oversized world bounds.
        if (!m.elements[6]) solids.push(cube.clone().applyMatrix4(m));
      }
    } else solids.push(new T.Box3().setFromObject(item));
  });
  for (let i = 285; i <= rooms.at(-1)!.at * 100; i++) {
    const [x, y, z] = sample(i / 100, start);
    const body = new T.Box3(
      new T.Vector3(x - 0.19, y - 1.18, z - 0.19),
      new T.Vector3(x + 0.19, y + 0.16, z + 0.19),
    );
    villa.updateDoors(new T.Vector3(x, y, z));
    for (const panel of sliding) {
      panel.updateMatrixWorld(true);
      assert.ok(
        !body.intersectsBox(new T.Box3().setFromObject(panel)),
        panel.name + " obstruction at " + i / 100 + " s",
      );
    }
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
  camera.lookAt(0, 2.77, 0);
  // An early pointer can arrive before the first WebGL frame has updated transforms.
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
  assert.equal(walk.pointsAtDoor(500, 267.5), true);
  assert.equal(walk.pointsAtDoor(60, 100), false);
  walk.enter();
  for (let n = 0; n < 55; n++) {
    walk.frame(100 + n * 100);
    if (camera.position.z < 4.63) assert.equal(door.rotation.y, -Math.PI / 2);
  }
  assert.ok(camera.position.z < 2.6);
  walk.look(15, 0);
  assert.equal(walk.moving(), false);
  walk.jump(rooms.length - 1);
  assert.equal(camera.position.y, 9.8);
  walk.leave();
  assert.equal(walk.active(), false);
  assert.equal(door.rotation.y, 0);
  assert.equal(camera.fov, 43);
  walk.destroy();
});

test("The first-floor route stays level through the bedrooms and exits onto the open balcony", () => {
  const scene = new T.Scene();
  architecture(scene);
  interior(scene);
  scene.updateMatrixWorld();
  const at = (label: string) => rooms.find((room) => room.label === label)!.at;
  const eye = (label: string) => {
    const [x, y, z] = sample(at(label), start);
    return new T.Vector3(x, y, z);
  };
  for (let tick = at("Twin bedroom") * 10; tick <= at("Balcony") * 10; tick++) {
    const [, y] = sample(tick / 10, start);
    assert.ok(y > 6 && y < 6.12);
  }
  for (const label of [
    "Covered laundry",
    "Twin en suite",
    "Guest en suite",
    "Main en suite",
    "Twin bedroom",
    "Guest bedroom",
    "Main bedroom",
    "Balcony",
  ]) {
    const origin = eye(label);
    const floor = new T.Raycaster(
      origin,
      new T.Vector3(0, -1, 0),
    ).intersectObjects(scene.children)[0];
    assert.ok(
      floor && floor.distance > 1.46 && floor.distance < 1.65,
      label + " floor",
    );
    const above = new T.Raycaster(
      origin,
      new T.Vector3(0, 1, 0),
    ).intersectObjects(scene.children);
    if (label !== "Balcony") assert.ok(above.length > 0, label + " ceiling");
    else assert.equal(above.length, 0, label + " should open to the sky");
  }
  assert.ok(eye("Covered laundry").z < eye("Kitchen").z);
  assert.ok(eye("Balcony").x > eye("Main bedroom").x);
});

test("The guided walk pauses at every room and finishes above the balcony", async (t) => {
  const { walkthrough } = await import("../src/features/explorer/walk");
  const scene = new T.Scene();
  architecture(scene);
  const camera = new T.PerspectiveCamera(43, 2, 0.1, 180);
  camera.position.set(0, 5.3, 22.2);
  camera.lookAt(0, 2.77, 0);
  const stops: string[] = [];
  const walk = walkthrough(
    scene,
    camera,
    {} as HTMLCanvasElement,
    () => {},
    (state) => {
      if (state && !state.travelling) stops.push(rooms[state.index].label);
    },
    () => {},
    { matches: false } as MediaQueryList,
  );
  t.mock.timers.enable({ apis: ["setTimeout"] });
  walk.enter();
  // Emulate a visible tab for the automatic pauses between rooms.
  Object.defineProperty(globalThis, "document", {
    value: { hidden: false },
    configurable: true,
  });
  t.after(() => {
    walk.destroy();
    Reflect.deleteProperty(globalThis, "document");
  });
  for (let ms = 100; ms <= 150000; ms += 100) {
    t.mock.timers.tick(100);
    if (walk.moving()) walk.frame(ms);
  }
  assert.deepEqual(
    stops,
    rooms.map((room) => room.label),
  );
  assert.equal(camera.position.y, 9.8);
  assert.equal(walk.moving(), false);
});

test("Each en suite has a private sliding door, toilet and screened shower", () => {
  const scene = new T.Scene();
  architecture(scene);
  const villa = interior(scene);
  function visit(label: string) {
    const room = rooms.find((r) => r.label === label)!;
    const [x, y, z] = sample(room.at, start);
    const point = new T.Vector3(x, y, z);
    villa.updateDoors(point);
    return point;
  }
  for (const name of ["Twin", "Guest", "Main"]) {
    const door = scene.getObjectByName(name + " sliding door")!;
    const toilet = scene.getObjectByName(name + " toilet seat")!;
    const shower = scene.getObjectByName(name + " shower screen")!;
    visit(name + " bedroom");
    const mirror = scene.getObjectByName(name + " vanity mirror")!;
    assert.equal(mirror.visible, false);
    const closed = door.position.z;
    const point = visit(name + " en suite");
    assert.ok(Math.abs(door.position.z - closed) > 1);
    assert.equal(mirror.visible, true);
    assert.deepEqual(
      villa.children
        .filter((obj) => obj.name.endsWith("vanity mirror") && obj.visible)
        .map((obj) => obj.name),
      [mirror.name],
    );
    assert.ok(point.distanceTo(toilet.position) < 2);
    assert.ok(point.distanceTo(shower.position) < 2);
    visit(name + " wardrobe");
    assert.equal(door.position.z, closed);
    assert.equal(mirror.visible, false);
  }
});

test("The covered laundry has three open garden bays above a continuous low wall", () => {
  const scene = new T.Scene();
  architecture(scene);
  const laundry = scene.getObjectByName("Covered laundry")!;
  scene.updateMatrixWorld();
  const outward = new T.Vector3(0, 0, -1);
  function blocked(x: number, y: number) {
    return (
      new T.Raycaster(
        new T.Vector3(x, y, -9.17),
        outward,
        0,
        1.2,
      ).intersectObject(laundry).length > 0
    );
  }
  for (const x of [1.12, 2.73, 4.24]) {
    assert.equal(blocked(x, 1), true);
    assert.equal(blocked(x, 2), false);
  }
  for (const x of [1.97, 3.55]) assert.equal(blocked(x, 2), true);
});

test("The wall and furniture finishes reuse the villa maps and keep fabrics separate", () => {
  const scene = new T.Scene();
  architecture(scene);
  const materials = new Map<T.Material, string>();
  const finishes = villaFinishes((material, map) => {
    assert.ok(!materials.has(material));
    materials.set(material, map);
  });
  try {
    finishes.apply(scene);
    const villa = interior(scene);
    finishes.apply(villa);
    const batches = new Map(
      villa.children
        .filter((item) => item instanceof T.InstancedMesh)
        .map((m) => [m.material.name, m.material]),
    );
    assert.equal(materials.get(batches.get("oak")), "teak");
    assert.equal(materials.get(batches.get("plaster")), "lime");
    assert.equal(materials.get(batches.get("stone")), "lime");
    assert.ok(batches.get("sisal").map instanceof T.DataTexture);
    assert.ok(
      batches.get("metal").roughness < batches.get("plaster").roughness,
    );
  } finally {
    finishes.dispose();
  }
});
