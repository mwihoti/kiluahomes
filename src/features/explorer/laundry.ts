import * as T from "three";
import type { architecture } from "./architecture";

// The service terrace is part of the outside model too, so the rear view and
// the walk through the kitchen door share the same fixtures.
export function laundry(scene: T.Scene, box: ReturnType<typeof architecture>) {
  const patio = new T.Group();
  patio.name = "Laundry courtyard";
  scene.add(patio);
  const white = "#f9f5e9",
    metal = "#525b58",
    teak = "#99613c";
  const block = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => box(c, x, y, z, w, h, d, patio);
  block("#b6aa98", 2.88, 0.25, -9.93, 5.48, 0.5, 3.08);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++)
      block(
        (i + j) % 3 ? "#d8cfc0" : "#d2cbbd",
        0.48 + i * 0.6,
        0.522,
        -8.73 - 0.6 * j,
        0.592,
        0.041,
        0.592,
      );
  for (let i = 0; i < 2; i++)
    block(
      "#cabfa8",
      -0.05 - i * 0.38,
      0.18 - 0.09 * i,
      -10,
      0.38,
      0.36 - i * 0.18,
      1.9,
    );
  block(white, 5.45, 1.2, -9.95, 0.18, 1.42, 3.1);
  block("#ede2c9", 5.45, 1.94, -9.95, 0.27, 0.075, 3.16);
  // Counter, utility sink, high tap and front-loading washer.
  block(teak, 4.98, 0.99, -9.1, 0.7, 0.89, 1.16);
  for (let i = 0; i < 9; i++)
    block("#b88051", 4.62, 1, -8.61 - i * 0.122, 0.036, 0.78, 0.112);
  block("#e8e4db", 4.97, 1.47, -9.47, 0.83, 0.092, 1.95);
  block("#999e98", 4.94, 1.52, -9.1, 0.54, 0.024, 0.85);
  block("#475550", 4.94, 1.54, -9.1, 0.48, 0.018, 0.75);
  block(metal, 5.25, 1.73, -9.1, 0.05, 0.46, 0.05);
  block(metal, 5.13, 1.95, -9.1, 0.29, 0.046, 0.05);
  block(metal, 5, 1.9, -9.1, 0.05, 0.13, 0.05);
  block(white, 5, 0.99, -10.05, 0.68, 0.87, 0.71);
  block("#303c3d", 4.65, 1.314, -10.16, 0.02, 0.09, 0.37);
  block("#adccc6", 4.632, 1.32, -10.21, 0.012, 0.04, 0.1);
  function drum(x: number, y: number, z: number, r: number, color: string) {
    const part = new T.Mesh(
      new T.CylinderGeometry(r, r, 0.036, 40),
      new T.MeshStandardMaterial({ color, roughness: 0.24 }),
    );
    part.rotation.z = Math.PI / 2;
    part.position.set(x, y, z);
    patio.add(part);
  }
  drum(4.632, 1.31, -9.87, 0.054, "#838c8a");
  drum(4.63, 0.93, -10.05, 0.266, "#aeb6b5");
  drum(4.6, 0.93, -10.05, 0.224, "#293539");
  drum(4.58, 0.93, -10.05, 0.175, "#526a72");
  // Slatted hamper with folded linen.
  block(teak, 4.94, 0.8, -10.88, 0.59, 0.51, 0.61);
  for (let i = 0; i < 7; i++)
    block("#d8a672", 4.93, 0.59 + 0.069 * i, -10.88, 0.63, 0.042, 0.65);
  for (let i = 0; i < 3; i++)
    block(
      i === 1 ? "#98b5b7" : white,
      4.92,
      1.08 + 0.062 * i,
      -10.88,
      0.44,
      0.06,
      0.5,
    );
  for (const x of [2.05, 4.34]) block(metal, x, 1.61, -11.26, 0.04, 2.16, 0.04);
  block(metal, 3.2, 2.65, -11.26, 2.36, 0.025, 0.025);
  for (let i = 0; i < 3; i++) {
    const x = 2.47 + i * 0.72,
      h = [0.74, 0.94, 0.64][i];
    const fabric = new T.PlaneGeometry(0.6, h, 20, 8);
    const p = fabric.attributes.position;
    for (let j = 0; j < p.count; j++)
      p.setZ(
        j,
        0.03 * Math.sin(36 * p.getX(j)) + 0.12 * (h / 2 - p.getY(j)) ** 2,
      );
    fabric.computeVertexNormals();
    const towel = new T.Mesh(
      fabric,
      new T.MeshStandardMaterial({
        side: T.DoubleSide,
        color: ["#ebdbc3", "#789d9a", "#f4f2ea"][i],
      }),
    );
    towel.position.set(x, 2.65 - h / 2, -11.26);
    towel.castShadow = towel.receiveShadow = true;
    patio.add(towel);
    for (const s of [-1, 1])
      block(teak, x + s * 0.22, 2.66, -11.26, 0.028, 0.108, 0.085);
  }
}
