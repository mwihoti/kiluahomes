import * as T from "three";
import type { Finish } from "./surfaces";
import { car } from "./cars";
import { cluster, leafMaterial } from "./foliage";
import { crown } from "./trees";
import { blade } from "./planting";
import { rough } from "./terrain";

type Opening = [left: number, right: number, sill: number, top: number];

// The villa and its surroundings during construction, modelled by eye from
// the site video and photos 6, 7 and 9. Sizes are estimates.
export function siteModel(
  scene: T.Scene,
  finish: Finish,
  bark: T.Material,
  random: () => number,
) {
  const materials = new Map<string, T.MeshStandardMaterial>();
  function material(colour: string, map = "", scale = 1, brightness = 1) {
    let mat = materials.get(colour);
    if (!mat) {
      mat = new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.93,
        side: T.DoubleSide,
      });
      if (map) finish(mat, map, scale, scale, brightness);
      materials.set(colour, mat);
    }
    return mat;
  }
  const white = material("#f8f8f5", "lime", 0.35, 1.32),
    room = material("#8f8c86", "lime", 0.5, 1.2),
    cement = material("#a5a099", "lime", 0.8, 1.35),
    slab = material("#b3aea2", "lime", 0.23, 1.4),
    steel = material("#6e4d38"),
    ladderWood = material("#b08a55"),
    black = material("#1b1d1f");
  const unit = new T.BoxGeometry();
  function box(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent: T.Object3D = scene,
  ) {
    const mesh = new T.Mesh(unit, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  // One sheet of wall with real openings and deep reveals. The local x axis
  // runs left to right when seen from outside.
  function wall(
    x: number,
    z: number,
    turn: number,
    width: number,
    low: number,
    high: number,
    openings: Opening[] = [],
  ) {
    const shape = new T.Shape([
      new T.Vector2(0, low),
      new T.Vector2(width, low),
      new T.Vector2(width, high),
      new T.Vector2(0, high),
    ]);
    const group = new T.Group();
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    for (const [left, right, sill, top] of openings) {
      shape.holes.push(
        new T.Path([
          new T.Vector2(left, sill),
          new T.Vector2(left, top),
          new T.Vector2(right, top),
          new T.Vector2(right, sill),
        ]),
      );
      if (sill > low + 0.2)
        box(
          white,
          (left + right) / 2,
          sill - 0.04,
          0.03,
          right - left + 0.26,
          0.09,
          0.2,
          group,
        );
    }
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelEnabled: false,
      }).translate(0, 0, -0.22),
      white,
    );
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    scene.add(group);
  }
  const base = 0.5,
    parapet = 3.95,
    roof = 7.35;
  // Front: the living room projects beside a covered porch.
  wall(0.4, 4, 0, 5.1, base, parapet, [[1.15, 3.6, 1.45, 3.25]]);
  wall(-5.5, 4, 0, 3.1, base, parapet, [[0.65, 2.65, 1.45, 3.25]]);
  wall(-2.4, 2.4, 0, 2.8, base, 3.4, [[0.4, 2.3, base, 3.05]]);
  wall(-2.4, 4, Math.PI / 2, 1.6, base, 3.4);
  wall(0.4, 2.4, -Math.PI / 2, 1.6, base, 3.4);
  wall(-2.4, 4, 0, 2.8, 3.3, parapet);
  wall(-5.5, -1.5, 0, 11, 3.7, roof, [
    [2.3, 3.2, 5.05, 5.85],
    [5.5, 6.45, 4.95, 6.35],
    [6.7, 7.75, 4.95, 6.35],
    [9.1, 9.95, 5.35, 6.2],
  ]);
  // The long side seen from the slab.
  wall(5.5, 4, Math.PI / 2, 5.5, base, parapet, [
    [1.15, 2.7, 1.5, 3.2],
    [3.4, 4.45, base, 3.2],
  ]);
  wall(5.5, -1.5, Math.PI / 2, 7.5, base, roof, [
    [0.55, 1.2, 2.15, 3.1],
    [3.6, 5.8, 1.5, 3.4],
    [0.55, 1.2, 5.2, 6.2],
    [3.6, 5.8, 4.95, 6.85],
  ]);
  wall(5.5, -9, Math.PI, 11, base, roof, [
    [1.4, 3.6, 1.5, 3.4],
    [7.2, 9, 1.5, 3.4],
    [1.4, 3.6, 4.95, 6.85],
    [7.2, 9, 4.95, 6.85],
  ]);
  wall(-5.5, -9, -Math.PI / 2, 13, base, parapet);
  wall(-5.5, -9, -Math.PI / 2, 7.5, parapet, roof);
  // Floors, ceilings and a few inner walls stop daylight passing through.
  box(cement, 0, 0.24, -2.5, 11.06, 0.52, 13.06);
  box(room, 0, 3.62, -2.5, 10.6, 0.16, 12.6);
  box(white, 0, 3.72, 1.2, 10.7, 0.06, 5.2);
  box(white, 0, 7.05, -5.25, 10.7, 0.16, 7.2);
  box(room, -0.2, 2.05, -3.2, 0.16, 3.1, 9);
  box(room, 2.6, 5.4, -4.9, 5.2, 3.3, 0.16);
  box(room, 2.8, 2.05, -1.9, 5, 3.1, 0.16);
  box(room, 1.9, 5.4, -5.2, 0.16, 3.3, 7);
  for (const [x, y, z, w, d] of [
    [2.95, parapet, 3.95, 5.3, 0.42],
    [-2.55, parapet, 3.95, 6, 0.42],
    [5.47, parapet, 1.25, 0.36, 5.6],
    [0, roof, -1.52, 11.2, 0.38],
    [5.47, roof, -5.25, 0.38, 7.7],
    [0, roof, -8.98, 11.2, 0.38],
    [-5.47, roof, -5.25, 0.38, 7.7],
  ])
    box(white, x, y + 0.04, z, w, 0.1, d);
  for (let i = 0; i < 3; i++)
    box(cement, -1, 0.08 + i * 0.16, 5.05 - i * 0.35, 3, 0.16, 0.38);
  // Grey soil pipe where the two heights meet.
  const pipe = new T.MeshStandardMaterial({ color: "#71828c", roughness: 0.5 });
  const tube = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 6.7, 10), pipe);
  tube.position.set(5.6, 3.6, -1.68);
  tube.castShadow = true;
  scene.add(tube);

  function rod(
    from: number[],
    to: number[],
    radius: number,
    mat: T.Material,
    parent: T.Object3D = scene,
  ) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to);
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, a.distanceTo(b), 6),
      mat,
    );
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
    mesh.castShadow = true;
    parent.add(mesh);
  }
  function ladder(foot: number[], head: number[], across: number[]) {
    const shift = (p: number[], s: number) =>
      p.map((v, i) => v + across[i] * s);
    for (const s of [-0.22, 0.22])
      rod(shift(foot, s), shift(head, s), 0.032, ladderWood);
    for (let i = 1; i < 17; i++) {
      const p = foot.map((v, k) => v + ((head[k] - v) * i) / 17);
      rod(shift(p, -0.22), shift(p, 0.22), 0.02, ladderWood);
    }
  }
  ladder([6.25, 0.1, -2.4], [5.62, 7.7, -2.4], [0, 0, 1]);
  ladder([3.9, 3.75, 0.1], [3.9, 7.8, -1.35], [1, 0, 0]);

  // The neighbouring slab with its columns and starter bars.
  box(slab, 11.8, 0.05, -3.2, 9, 0.16, 13);
  for (const x of [7.75, 11.9, 15.8])
    for (const z of [2.8, -1.3, -5.4, -9.2]) {
      const height = 2.85 + random() * 0.25;
      const column = box(cement, x, height / 2, z, 0.25, height, 0.25);
      column.rotation.y = (random() - 0.5) * 0.05;
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          rod(
            [x + a * 0.08, height - 0.05, z + b * 0.08],
            [
              x + a * 0.08 + (random() - 0.5) * 0.09,
              height + 0.65 + random() * 0.3,
              z + b * 0.08 + (random() - 0.5) * 0.09,
            ],
            0.011,
            steel,
          );
    }
  // Lime lines set out the next trenches.
  const chalk = material("#efeee8");
  for (const [x, z, w, d] of [
    [6.7, -2.5, 0.05, 12],
    [7.6, 5.4, 6, 0.05],
    [7.2, 6.5, 7, 0.05],
  ])
    box(chalk, x, -0.015, z, w, 0.02, d);

  // Ribbed water tanks beside the porch.
  for (const [x, z, r, h] of [
    [-3.9, 5.7, 0.62, 1.15],
    [-2.75, 5.35, 0.68, 1.45],
  ]) {
    const outline = [new T.Vector2(0, 0)];
    for (let i = 0; i <= 26; i++)
      outline.push(
        new T.Vector2(r * (i % 4 < 2 ? 1 : 0.955), (i / 26) * h * 0.86),
      );
    outline.push(
      new T.Vector2(r * 0.82, h * 0.95),
      new T.Vector2(r * 0.32, h),
      new T.Vector2(r * 0.3, h + 0.07),
      new T.Vector2(0, h + 0.07),
    );
    const tank = new T.Mesh(new T.LatheGeometry(outline, 28), black);
    tank.position.set(x, 0, z);
    tank.castShadow = tank.receiveShadow = true;
    scene.add(tank);
  }

  // Coral block walls with thick pale mortar.
  const mortar = material("#cfc8b8", "lime", 1, 1.3);
  const stones = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
  finish(stones, "lime", 1, 0.5, 1.35);
  function blockwork(
    x: number,
    z: number,
    turn: number,
    length: number,
    height: number,
  ) {
    const group = new T.Group();
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    box(mortar, length / 2, height / 2, 0, length, height, 0.2, group);
    const rows = Math.floor(height / 0.22),
      columns = Math.floor(length / 0.42);
    const mesh = new T.InstancedMesh(unit, stones, rows * columns);
    const place = new T.Object3D();
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        place.position.set(
          0.22 + c * 0.42 + (r % 2) * 0.17,
          0.12 + r * 0.22,
          0,
        );
        place.scale.set(
          0.36 + random() * 0.03,
          0.165 + random() * 0.02,
          0.23 + random() * 0.03,
        );
        place.updateMatrix();
        mesh.setMatrixAt(r * columns + c, place.matrix);
        mesh.setColorAt(
          r * columns + c,
          new T.Color("#a79c86").lerp(new T.Color("#d8cfba"), random()),
        );
      }
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    scene.add(group);
  }
  blockwork(-8, -14.6, 0, 20.5, 1.9);
  blockwork(20.5, 9, Math.PI / 2, 8, 1);
  box(cement, -8, 1.15, -2.4, 0.2, 2.3, 13);
  // The unfinished house beyond the rear wall.
  const shell = material("#c5bca8", "lime", 0.5, 1.3);
  box(shell, 1, 2.6, -24, 13, 5.2, 7);
  box(shell, 3.4, 6, -25, 8, 2.4, 5);
  for (const [x, y, z] of [
    [-3.4, 3.4, -20.46],
    [0.2, 3.4, -20.46],
    [3.6, 3.4, -20.46],
    [6, 3.4, -20.46],
    [2, 6, -22.46],
    [5.4, 6, -22.46],
  ])
    box(black, x, y, z, 1.3, 1.25, 0.08);

  // Heaps of excavated sand, with a slope that slumps unevenly.
  function heap(x: number, z: number, r: number, h: number, colour: string) {
    const mound = new T.PlaneGeometry(2 * r, 2 * r, 30, 30).rotateX(
      -Math.PI / 2,
    );
    const { position } = mound.attributes;
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i),
        pz = position.getZ(i),
        a = Math.atan2(pz, px);
      const edge =
        r * (0.84 + 0.1 * Math.sin(3 * a + x) + 0.05 * Math.sin(7 * a));
      const q = Math.hypot(px, pz) / edge;
      position.setY(
        i,
        h *
          Math.max(0, 1 - q) ** 0.9 *
          (1 + 0.1 * Math.sin(px * 7) * Math.sin(pz * 6)) -
          0.06 -
          0.1 * T.MathUtils.smoothstep(q, 0.95, 1.1),
      );
    }
    mound.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({ color: colour, roughness: 1 });
    finish(mat, "sand", 2, 2, 2.7);
    const mesh = new T.Mesh(mound, mat);
    mesh.position.set(x, 0, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  heap(9.2, -12.7, 2, 0.95, "#e2a35c");
  heap(12.1, -12.5, 1.5, 0.6, "#d99a55");
  heap(6.7, -11.8, 1.6, 0.5, "#6a5442");
  heap(19.4, -4.5, 1.8, 0.7, "#b98962");

  // Stone chips along the walls and across the yard.
  const chips = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }),
    420,
  );
  const spot = new T.Object3D();
  for (let i = 0; i < chips.count; i++) {
    const wallSide = i < 230;
    const s = wallSide ? 0.02 + random() * 0.05 : 0.02 + random() ** 4 * 0.06;
    spot.position.set(
      wallSide ? 5.7 + random() ** 2 * 1.5 : -7 + random() * 23,
      s * 0.2 - 0.02,
      wallSide ? 4.6 - random() * 13.5 : 4.4 + random() * 9,
    );
    spot.rotation.set(random() * 6, random() * 6, 0);
    spot.scale.set(s, s * 0.65, s * 1.2);
    spot.updateMatrix();
    chips.setMatrixAt(i, spot.matrix);
    chips.setColorAt(
      i,
      new T.Color("#8e8778").lerp(new T.Color("#dcd6c8"), random()),
    );
  }
  chips.castShadow = chips.receiveShadow = true;
  scene.add(chips);

  // Offcuts and poles stacked below the tree.
  for (let i = 0; i < 16; i++) {
    const z = -11.2 - random() * 1.5,
      y = 0.06 + random() * 0.24;
    rod(
      [12.6 + random(), y, z],
      [16.4 + random() * 1.4, y + 0.05, z + random() - 0.5],
      0.035 + random() * 0.03,
      i % 3 ? ladderWood : cement,
    );
  }

  // The old mango tree at the back of the site.
  const foliage = leafMaterial(0.75);
  finish(foliage, "shrub");
  const { leaves, wood } = crown(random, 62);
  const mango = new T.Group();
  mango.position.set(16.2, 0.2, -14.8);
  mango.scale.set(1.75, 1.32, 1.75);
  for (const part of [new T.Mesh(leaves, foliage), new T.Mesh(wood, bark)]) {
    part.castShadow = part.receiveShadow = true;
    mango.add(part);
  }
  scene.add(mango);

  // Low grass in the same patches as the ground.
  const grass = cluster(blade(1));
  const tuft = new T.Object3D();
  for (let i = 0; i < 9000; i++) {
    const x = -9 + random() * 36,
      z = -19 + random() * 34;
    if (rough(x, z) > 0.45 * random()) continue;
    if (x > -5.8 && x < 16.5 && z > -9.8 && z < 4.3) continue;
    const h = 0.06 + random() * 0.12;
    for (let j = 0; j < 4; j++) {
      tuft.position.set(x + random() * 0.14, -0.03, z + random() * 0.14);
      tuft.rotation.set(random() * 0.8, random() * 6.3, 0, "YXZ");
      tuft.scale.set(0.014, h, h);
      tuft.updateMatrix();
      grass.add(
        tuft.matrix,
        new T.Color("#5f7a38").multiplyScalar(0.6 + random() * 0.6),
        new T.Vector3(x, -1, z),
      );
    }
  }
  const turf = new T.Mesh(grass.geometry(), leafMaterial(0.55, false));
  turf.receiveShadow = true;
  scene.add(turf);

  // The road, a parked car and the power line at the entrance.
  const visitor = car("#cfd3d4");
  visitor.position.set(18.5, 0, 17.8);
  visitor.rotation.y = 0.12;
  scene.add(visitor);
  for (const x of [-14, 12, 38])
    rod([x, -0.1, 26.8], [x, 8.4, 26.8], 0.11, bark);
  for (const y of [8.2, 7.8, 7.4])
    for (const x of [-14, 12])
      rod([x, y, 26.8], [x + 26, y, 26.8], 0.012, black);
}
