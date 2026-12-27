import { mixer } from "./plumbing";
import * as T from "three";
import type { architecture } from "./architecture";

// The kitchen window looks into this covered passage. Its three open bays,
// tiled floor and plain end wall face the same way as site photograph 12.
export function laundry(scene: T.Scene, box: ReturnType<typeof architecture>) {
  const passage = new T.Group();
  passage.name = "Covered laundry";
  scene.add(passage);
  function block(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return box(c, x, y, z, w, h, d, passage);
  }
  const white = "#f6f8f6",
    base = "#827f76",
    metal = "#475454";
  block("#d3cdc0", 2.57, 0.27, -9.27, 5.92, 0.55, 1.79);
  block(white, 2.57, 3.65, -9.27, 5.98, 0.23, 1.86);
  block(white, 5.42, 2.04, -9.27, 0.18, 3, 1.74);
  block(white, -0.28, 2.04, -9.27, 0.18, 3, 1.74);
  block(white, 2.57, 0.99, -10.05, 5.86, 0.9, 0.19);
  block(white, 2.57, 3.44, -10.05, 5.86, 0.21, 0.19);
  // The top and bottom of each pier join solid masonry.
  const openEnds = new T.BoxGeometry();
  openEnds.setIndex(
    Array.from(openEnds.index!.array).filter(
      (i) => openEnds.attributes.normal.getY(i) === 0,
    ),
  );
  for (const [x, w] of [
    [0.05, 0.84],
    [1.97, 0.27],
    [3.55, 0.25],
    [5.15, 0.55],
  ]) {
    const pier = block(white, x, 2.39, -10.05, w, 1.91, 0.19);
    pier.geometry = openEnds;
  }
  for (const z of [-9.94, -8.41])
    block(
      base,
      z < -9 ? 2.57 : 3.58,
      0.596,
      z,
      z < -9 ? 5.66 : 3.51,
      0.092,
      0.026,
    );
  block(base, 5.32, 0.596, -9.17, 0.025, 0.092, 1.54);
  // Keep the working end behind the first sightline down the passage.
  block("#b78357", 0.13, 0.97, -8.805, 0.6, 0.84, 0.74);
  block("#f1ebe2", 0.15, 1.436, -9.17, 0.66, 0.074, 1.47);
  block(metal, 0.14, 1.478, -8.824, 0.44, 0.013, 0.55);
  block("#98a7a9", 0.14, 1.485, -8.824, 0.394, 0.012, 0.49);
  mixer(passage, -0.122, 1.475, -8.824, Math.PI / 2);
  block("#b17b52", 0.438, 0.978, -8.805, 0.02, 0.755, 0.7);
  block(metal, 0.456, 1.221, -8.805, 0.035, 0.024, 0.228);
  block("#f7f8f9", 0.124, 0.972, -9.545, 0.606, 0.84, 0.668);
  block("#314346", 0.434, 1.29, -9.639, 0.02, 0.099, 0.35);
  block("#a4ded8", 0.447, 1.29, -9.641, 0.01, 0.045, 0.12);
  for (const [x, y, z, r, color] of [
    [0.44, 1.29, -9.36, 0.056, "#899698"],
    [0.444, 0.923, -9.545, 0.249, "#acb6b6"],
    [0.46, 0.923, -9.545, 0.218, "#2c3538"],
    [0.476, 0.923, -9.545, 0.177, "#536d73"],
  ] as const) {
    const part = new T.Mesh(
      new T.CylinderGeometry(r, r, 0.028, 32),
      new T.MeshStandardMaterial({ color, roughness: 0.22 }),
    );
    part.rotation.z = Math.PI / 2;
    part.position.set(x, y, z);
    passage.add(part);
  }
}
