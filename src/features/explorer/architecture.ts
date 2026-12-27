import * as T from "three";
import type { Finish } from "./surfaces";
export function architecture(scene: T.Scene, finish?: Finish) {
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
    if (!materials.has(color)) {
      const mat = new T.MeshStandardMaterial({
        color,
        roughness: color === "#29454b" ? 0.2 : 0.85,
      });
      materials.set(color, mat);
      if (color === white || color === trim)
        finish?.(mat, "lime", 1.5, 1, 1.52);
      if (color === "#834a2d" || color === "#955636")
        finish?.(mat, "teak", 1, 0.15, 2.65);
    }
    const mesh = new T.Mesh(cube, materials.get(color));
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
  box(trim, 0, 0.27, 0, 11, 0.55, 8.4);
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
    function fill(left: number, right: number, low: number, high: number) {
      if (right > left && high > low)
        box(
          white,
          (left + right) / 2,
          (low + high) / 2,
          0,
          right - left,
          high - low,
          0.18,
          group,
        );
    }
    let left = -width / 2;
    for (const [cx, w, sill, lintel] of openings) {
      const start = cx - w / 2,
        end = cx + w / 2;
      fill(left, start, bottom, top);
      fill(start, end, bottom, sill);
      fill(start, end, lintel, top);
      left = end;
    }
    fill(left, width / 2, bottom, top);
  }
  wall(0, 2.51, 2.72, 0.55, 4, 0, [[0, 1.96, 0.55, 3.48]]);
  for (const side of [-1, 1]) {
    wall(side * 3.43, 4.01, 4.14, 0.55, 4, 0, [[0, 2.73, 1.29, 3.39]]);
    box(white, side * 1.45, 2.275, 3.3, 0.18, 3.4, 1.6);
    wall(
      side * 5.41,
      -0.05,
      8.3,
      0.55,
      4,
      -Math.PI / 2,
      [-2.1, 0.8, 3.1].map((z) => [z + 0.05, 1.45, 1.105, 3.455]),
    );
    wall(
      side === 1 ? 5.41 : -4.41,
      -0.92,
      6.36,
      4.46,
      7.76,
      -Math.PI / 2,
      [-2.3, 0.55].map((z) => [z + 0.92, 1.5, 5.22, 7.22]),
    );
  }
  const back = [-3.15, 0.4, 3.8];
  wall(
    0,
    -4.11,
    11,
    0.55,
    4,
    0,
    back.map((x) => [x, 2.05, 1.07, 3.33]),
  );
  wall(
    0.5,
    -4.01,
    10,
    4.46,
    7.76,
    0,
    back.map((x) => [x - 0.5, 2.05, 5.05, 7.31]),
  );
  wall(
    0.5,
    2.17,
    10,
    4.46,
    7.76,
    0,
    [-2.55, 0.65, 3.81].map((x) => [x - 0.5, 2.15, 4.575, 7.325]),
  );
  // Slabs wrap the two stairwells, including their landings.
  function slab(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    h: number,
    left: number,
    right: number,
    end: number,
  ) {
    for (const [a, b, c, d] of [
      [x0, left, z0, z1],
      [right, x1, z0, z1],
      [left, right, end, z1],
      [left, right, z0, z0 + 0.24],
    ]) {
      box(white, (a + b) / 2, y, (c + d) / 2, b - a, h, d - c);
    }
  }
  slab(-5.6, 5.6, -4.2, 4.2, 4.23, 0.46, -0.49, 2.2, 0.48);
  slab(-4.825, 5.825, -4.42, 2.58, 7.97, 0.42, -4.2, -2.62, 0.4);
  box(trim, 0.5, 7.83, 2.58, 10.7, 0.14, 0.09);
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
    for (const z of [-2.1, 0.8, 3.1])
      windowAt(5.51 * side, 2.28, z, 1.45, 2.35, (side * Math.PI) / 2, 2);
    for (const z of [-2.3, 0.55])
      windowAt(
        side === 1 ? 5.51 : -4.51,
        6.22,
        z,
        1.5,
        2,
        (side * Math.PI) / 2,
        2,
      );
    for (const x of [-3.15, 0.4, 3.8])
      windowAt(
        x,
        side === 1 ? 6.18 : 2.2,
        -4.21 + (side === 1 ? 0.1 : 0),
        2.05,
        2.26,
        Math.PI,
        2,
      );
    box(black, 5.44 * side, 5.46, 3.1, 0.06, 0.06, 2.16);
  }
  for (let i = 0; i <= 8; i++)
    box(black, -5.44 + 1.36 * i, 4.96, 4.13, 0.045, 1, 0.045);
  box(black, 0, 5.46, 4.13, 10.95, 0.065, 0.065);
  const glass = box("#9ad6de", 0, 4.97, 4.13, 10.84, 0.92, 0.02);
  glass.material.transparent = true;
  glass.material.opacity = 0.23;
  glass.castShadow = false;
  // The landing opens onto a terracotta roof with a rendered parapet and cap.
  for (const [x, z, w, d] of [
    [0.5, 2.4, 10.4, 0.19],
    [0.5, -4.24, 10.4, 0.19],
    [-4.62, -0.92, 0.19, 6.6],
    [5.62, -0.92, 0.19, 6.6],
    [-2.55, -1.26, 0.14, 3.34],
    [-3.4, 0.4, 1.8, 0.16],
  ]) {
    box(white, x, 8.64, z, w, 0.92, d);
    box("#efe4ce", x, 9.135, z, w + 0.06, 0.09, d + 0.06);
    box("#aa6843", x, 8.25, z, w + 0.03, 0.14, d + 0.03);
  }
  return box;
}
