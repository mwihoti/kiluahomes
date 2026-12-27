import { suites, suiteDepth, doorway } from "./suites";
import { laundry } from "./laundry";
import * as T from "three";
export function architecture(scene: T.Scene) {
  const cube = new T.BoxGeometry(),
    materials = new Map<string, T.MeshStandardMaterial>();
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent: T.Object3D = scene,
  ) {
    const key = parent.name === "front door" ? "door-" + color : color;
    if (!materials.has(key)) {
      const mat = new T.MeshStandardMaterial({
        color,
        roughness: color === "#29454b" ? 0.2 : 0.85,
      });
      materials.set(key, mat);
    }
    const mesh = new T.Mesh(cube, materials.get(key));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const white = "#fff9ec",
    trim = "#f0e6d5",
    black = "#282523";
  box(trim, 0, 0.27, -2.1, 11, 0.55, 12.6);
  // The exposed cement plinth in photos 7 and 9.
  box("#a8a499", 0, 0.17, -2.1, 11.05, 0.4, 12.65);
  // Cut openings into the shell so the interior shares the exterior's footprint.
  function wall(
    x: number,
    z: number,
    width: number,
    bottom: number,
    top: number,
    rotation: number,
    openings: number[][],
  ) {
    const group = new T.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);
    // A reveal runs only between sill and lintel. Hidden end faces continuing
    // through the plaster would leave dark hairlines at grazing angles.
    function fill(
      left: number,
      right: number,
      low: number,
      high: number,
      before?: number[],
      after?: number[],
    ) {
      if (right <= left || high <= low) return;
      const panel = box(
        white,
        (left + right) / 2,
        (low + high) / 2,
        0,
        right - left,
        high - low,
        0.18,
        group,
      );
      const geometry = cube.clone();
      const { position, normal } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const side = normal.getX(i);
        if (!side) continue;
        const opening = side < 0 ? before : after;
        if (!opening) continue;
        const y = opening[position.getY(i) < 0 ? 2 : 3] ?? low;
        position.setY(i, (y - low) / (high - low) - 0.5);
      }
      panel.geometry = geometry;
    }
    let left = -width / 2;
    const closed: number[] = [];
    for (const [index, opening] of openings.entries()) {
      const [cx, w, sill, lintel] = opening;
      const start = cx - w / 2,
        end = cx + w / 2;
      fill(left, start, bottom, top, openings[index - 1], opening);
      fill(start, end, bottom, sill, closed, closed);
      fill(start, end, lintel, top, closed, closed);
      left = end;
    }
    fill(left, width / 2, bottom, top, openings.at(-1));
  }
  wall(0, 2.51, 2.72, 0.55, 4, 0, [[0, 1.96, 0.55, 3.48]]);
  for (const side of [-1, 1]) {
    wall(side * 3.43, 4.01, 4.14, 0.55, 4, 0, [[0, 2.73, 1.29, 3.39]]);
    box(white, side * 1.45, 2.275, 3.3, 0.18, 3.4, 1.6);
    const lower = [-6.28, -2.1, 0.8, 3.1];
    wall(
      side * 5.41,
      -2.15,
      12.5,
      0.55,
      4,
      -Math.PI / 2,
      lower.map((z) => [z + 2.15, 1.45, 1.52, 3.4]),
    );
    const edge = side === 1 ? -4.2 : -8.4;
    const middle = (edge + 2.26) / 2;
    const doors = suites
      .filter((s) => s.side === side)
      .map((s) => s.start + s.direction * doorway);
    const windows = side === 1 ? [-3.55] : [-4.6, -3.55];
    const cuts = doors.map((z) => [z - middle, 1.08, 4.46, 7.01]);
    for (const z of windows) {
      cuts.push([z - middle, 0.66, 5.45, 7.16]);
      windowAt(side * 5.51, 6.305, z, 0.66, 1.71, (side * Math.PI) / 2, 1);
    }
    wall(
      side * 5.41,
      middle,
      2.26 - edge,
      4.46,
      7.76,
      -Math.PI / 2,
      cuts.sort((a, b) => a[0] - b[0]),
    );
    for (const z of lower)
      windowAt(side * 5.51, 2.46, z, 1.45, 1.88, (side * Math.PI) / 2, 2);
  }
  // Small side extensions keep all three sleeping areas clear. Their covered
  // garden paths are open underneath, with a column at each outer corner.
  for (const { side, start, direction } of suites) {
    const mid = start + (direction * suiteDepth) / 2;
    box(white, 6.53 * side, 4.23, mid, 1.98, 0.46, suiteDepth + 0.34);
    box(white, 6.56 * side, 7.97, mid, 2.04, 0.42, suiteDepth + 0.42);
    for (const z of [
      start - direction * 0.079,
      start + direction * (suiteDepth + 0.079),
    ]) {
      box(white, 6.5 * side, 6.11, z, 2.02, 3.3, 0.16);
      box(white, 7.38 * side, 2, z, 0.23, 4, 0.234);
    }
    wall(7.43 * side, mid, suiteDepth, 4.46, 7.76, -Math.PI / 2, [
      [0, 1.67, 6.79, 7.36],
    ]);
    windowAt(7.52 * side, 7.075, mid, 1.67, 0.57, (side * Math.PI) / 2, 2);
  }
  // The rear steps down over the utility door, with paired openings in the tall wing (photo 16).
  const rearWindows = [
    [-3.76, 2.06, 1.09, 3.27],
    [-1.52, 0.67, 2.11, 3.18],
  ];
  wall(0, -8.31, 11, 0.55, 4, 0, [
    ...rearWindows,
    [1.12, 1.38, 0.55, 3.39],
    [3.65, 2.4, 1.52, 3.39],
  ]);
  wall(
    -3,
    -8.31,
    5,
    4.46,
    7.76,
    0,
    rearWindows.map(([x, w, s, t]) => [x + 3, w, s + 3.91, t + 3.91]),
  );
  for (const offset of [0, 3.91])
    for (const [x, w, s, t] of rearWindows)
      windowAt(
        x,
        (s + t) / 2 + offset,
        -8.415,
        w,
        t - s,
        Math.PI,
        w > 1 ? 2 : 1,
      );
  // The kitchen pass-through has deep white reveals on the laundry side.
  box("#f7f6ef", 3.65, 1.496, -8.32, 2.45, 0.06, 0.39);
  wall(2.5, -4.11, 6, 4.46, 7.76, 0, [
    [-1.65, 2.31, 5.6, 7.17],
    [0.99, 1.74, 5.94, 7.17],
  ]);
  windowAt(0.85, 6.385, -4.21, 2.31, 1.57, Math.PI, 2);
  windowAt(3.49, 6.555, -4.21, 1.74, 1.23, Math.PI, 2);
  // An open sliding door connects the main bedroom to the terrace.
  wall(-0.59, -6.21, 4.38, 4.46, 7.76, -Math.PI / 2, [
    [1.02, 1.46, 4.46, 7.28],
  ]);
  for (const [x, y, z, w, h, d] of [
    [0.43, 1.97, -8.32, 0.06, 2.84, 0.18],
    [1.81, 1.97, -8.32, 0.06, 2.84, 0.18],
    [1.12, 3.38, -8.32, 1.44, 0.08, 0.18],
    [-0.59, 5.87, -5.92, 0.18, 2.82, 0.06],
    [-0.59, 5.87, -4.46, 0.18, 2.82, 0.06],
    [-0.59, 7.28, -5.19, 0.18, 0.08, 1.52],
  ])
    box(black, x, y, z, w, h, d);
  // Pocketed timber leaves leave both routes clear at full width.
  for (let i = 0; i < 14; i++) {
    box(
      i % 2 ? "#834a2d" : "#955636",
      -0.29,
      0.65 + i * 0.198,
      -8.46,
      1.36,
      0.19,
      0.055,
    );
    box(
      i % 2 ? "#834a2d" : "#955636",
      -0.44,
      4.56 + i * 0.198,
      -6.66,
      0.055,
      0.19,
      1.4,
    );
  }
  box(black, 0.26, 1.87, -8.53, 0.04, 0.45, 0.09);
  box(black, -0.38, 5.72, -6.12, 0.09, 0.45, 0.04);
  wall(
    0,
    2.17,
    11,
    4.46,
    7.76,
    0,
    [-2.55, 0.65, 3.81].map((x) => [x, 2.15, 4.575, 7.325]),
  );
  // Only the main staircase penetrates the first floor. The upper roof is solid.
  for (const [x0, x1, z0, z1] of [
    [-5.6, -0.49, -8.49, 4.2],
    [2.2, 5.6, -8.49, 4.2],
    [-0.49, 2.2, 0.48, 4.2],
    [-0.49, 2.2, -8.49, -3.96],
  ])
    box(white, (x0 + x1) / 2, 4.23, (z0 + z1) / 2, x1 - x0, 0.46, z1 - z0);
  box(white, 0, 7.97, -0.92, 11.48, 0.42, 7);
  box(white, -3, 7.97, -6.51, 5.48, 0.42, 4.18);
  box(trim, 0, 7.83, 2.58, 11.55, 0.14, 0.09);
  // Broad capped masonry and inset terracotta skirting like the balcony in photo 11.
  for (const [x, z, w, d] of [
    [2.55, -8.4, 5.98, 0.18],
    [5.46, -6.28, 0.18, 4.25],
  ]) {
    box(white, x, 4.75, z, w, 0.58, d);
    box(trim, x, 5.04, z, w + 0.16, 0.085, d + 0.16);
    box("#a65e40", x, 4.55, z, w + 0.045, 0.18, d + 0.045);
    box(black, x, 5.51, z, w > 0.3 ? w : 0.045, 0.045, d > 0.3 ? d : 0.045);
  }
  for (let i = 0; i <= 5; i++)
    box(black, -0.46 + i * 1.18, 5.27, -8.4, 0.036, 0.48, 0.036);
  for (let i = 1; i <= 4; i++)
    box(black, 5.46, 5.27, -8.4 + 1.04 * i, 0.036, 0.48, 0.036);
  for (let i = 0; i < 3; i++)
    box(trim, 0, 0.09 + i * 0.18, 4.82 - i * 0.38, 3.1, 0.18, 0.4);
  function windowAt(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotation: number,
    panes: number,
  ) {
    const g = new T.Group();
    scene.add(g);
    g.name = "exterior glazing";
    g.position.set(x, y, z);
    g.rotation.y = rotation;
    box(black, 0, 0, 0, w, h, 0.08, g);
    for (let i = 0; i < panes; i++) {
      const u = ((i + 0.5) * w) / panes - w / 2;
      box("#29454b", u, 0, 0.046, w / panes - 0.11, h - 0.18, 0.03, g).name =
        "pane";
    }
    box(trim, 0, -h / 2, 0, w + 0.1, 0.09, 0.35, g);
  }
  for (const x of [-3.43, 3.43]) {
    windowAt(x, 2.34, 4.12, 2.73, 2.1, 0, 2);
    box(white, x, 3.82, 4.19, 3.32, 0.13, 0.32);
  }
  for (const x of [-2.55, 0.65, 3.81])
    windowAt(x, 5.95, 2.27, 2.15, 2.75, 0, 2);
  const door = new T.Group();
  door.name = "front door";
  door.position.set(-0.975, 0, 2.68);
  scene.add(door);
  for (const side of [-1, 1])
    box(black, side * 1.04, 2.025, 2.64, 0.13, 2.95, 0.16);
  box(black, 0, 3.5, 2.64, 2.21, 0.14, 0.16);
  box(black, 0.975, 2.005, -0.01, 1.95, 2.89, 0.08, door);
  for (let i = 0; i < 11; i++) {
    const color = i % 3 === 0 ? "#834a2d" : "#955636";
    box(color, 0.975, 0.727 + i * 0.26, 0.06, 1.93, 0.251, 0.08, door);
    box(color, 0.975, 0.727 + i * 0.26, -0.065, 1.93, 0.251, 0.035, door);
  }
  for (const side of [-1, 1])
    box(black, 1.665, 1.95, side * 0.155, 0.051, 1.08, 0.12, door);
  for (const side of [-1, 1]) {
    box(black, side * 1.54, 2.65, 4.16, 0.16, 0.45, 0.11);
    box("#ffedc7", side * 1.54, 2.65, 4.22, 0.115, 0.28, 0.024);
    box("#bfad91", side * 3.43, 0.33, 4.12, 4.14, 0.48, 0.055);
  }
  box(trim, 0, 4.46, 4.19, 11.4, 0.12, 0.28);
  box("#b6a78e", 0, 4, 4.13, 11.17, 0.04, 0.11);
  for (const side of [-1, 1]) {
    box(black, 5.44 * side, 5.46, 3.1, 0.06, 0.06, 2.16);
  }
  for (let i = 0; i <= 8; i++)
    box(black, -5.44 + 1.36 * i, 4.96, 4.13, 0.045, 1, 0.045);
  box(black, 0, 5.46, 4.13, 10.95, 0.065, 0.065);
  const glass = box("#9ad6de", 0, 4.97, 4.13, 10.84, 0.92, 0.02);
  glass.material.transparent = true;
  glass.material.opacity = 0.23;
  glass.castShadow = false;
  // The upper roof follows the stepped outline of the bedrooms.
  for (const [x, z, w, d] of [
    [0, 2.4, 11.28, 0.19],
    [2.64, -4.3, 6.05, 0.19],
    [-5.62, -3.05, 0.19, 10.96],
    [5.62, -0.92, 0.19, 6.6],
    [-0.38, -6.4, 0.19, 4.36],
    [-3, -8.49, 5.36, 0.19],
  ]) {
    box(white, x, 8.64, z, w, 0.92, d);
    box("#efe4ce", x, 9.135, z, w + 0.06, 0.09, d + 0.06);
    box("#aa6843", x, 8.25, z, w + 0.03, 0.14, d + 0.03);
  }
  laundry(scene, box);
  return box;
}
