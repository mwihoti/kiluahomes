import * as T from "three";
import type { architecture } from "./architecture";
import type { Finish } from "./surfaces";
import { car } from "./cars";
import type { PlotType } from "./plots";

// Parking and outdoor living on each plot. Furniture is illustrative.
export function outdoor(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  finish: Finish,
  type: PlotType,
) {
  function park(colour: string, x: number, z: number, turn: number) {
    const item = car(colour);
    item.position.set(x, 0.06, z);
    item.rotation.y = turn;
    scene.add(item);
  }
  function lounger(x: number, z: number) {
    box("#8a6040", x, 0.28, z, 0.66, 0.07, 1.9);
    box("#f1ebdd", x, 0.36, z + 0.2, 0.6, 0.1, 1.46);
    const back = box("#f1ebdd", x, 0.55, z - 0.72, 0.6, 0.1, 0.72);
    back.rotation.x = 0.72;
    for (const s of [-1, 1])
      for (const e of [-0.8, 0.8])
        box("#8a6040", x + 0.28 * s, 0.13, z + e, 0.06, 0.26, 0.06);
  }
  function table(x: number, z: number, length: number) {
    box("#8a6040", x, 0.78, z, 0.95, 0.06, length);
    for (const s of [-1, 1])
      box("#6d4a31", x, 0.4, z + s * (length / 2 - 0.3), 0.7, 0.74, 0.08);
    const seats = Math.floor(length / 0.75);
    for (const s of [-1, 1])
      for (let i = 0; i < seats; i++) {
        const at = z + (i - (seats - 1) / 2) * 0.75;
        box("#d9cdb6", x + s * 0.78, 0.47, at, 0.46, 0.08, 0.48);
        box("#8a6040", x + s * 0.99, 0.72, at, 0.05, 0.5, 0.48);
        box("#8a6040", x + s * 0.78, 0.24, at, 0.38, 0.4, 0.06);
      }
  }
  // Two cars side by side, leaving a clear path to the front door.
  park("#e9ebea", 2.28, 7.75, Math.PI / 2);
  park("#59646b", -2.28, 7.75, Math.PI / 2);
  if (type === "standard") {
    const patio = box("#d8cdb6", -3.1, 0.02, -10.9, 4.2, 0.1, 3.2);
    finish(patio.material, "lime", 2, 2, 1.35);
    table(-3.1, -10.9, 1.6);
    return;
  }
  // A side court opens off the driveway for two more cars.
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++)
      box(
        (i + 2 * j) % 5 < 2 ? "#d5cbb6" : "#dcd2be",
        3.85 + i * 1.2,
        0.02,
        5.35 + j * 0.6,
        1.18,
        0.07,
        0.58,
      );
  park("#7c2a22", 9.1, 7.2, Math.PI / 2);
  park("#c6cbcd", 11.9, 7.2, Math.PI / 2);
  // A shaded dining and lounge deck beside the pool.
  const [cx, cz, w, d] = [10.4, -14.6, 5.6, 6.4];
  const deck = box("#9d8a76", cx, 0.04, cz, w, 0.14, d);
  finish(deck.material, "teak", 3, 3, 1.7);
  for (const x of [-1, 1])
    for (const z of [-1, 0, 1])
      box(
        "#f4f1ea",
        cx + x * (w / 2 - 0.2),
        1.4,
        cz + z * (d / 2 - 0.2),
        0.2,
        2.65,
        0.2,
      );
  for (const x of [-1, 1])
    box("#f4f1ea", cx + x * (w / 2 - 0.2), 2.76, cz, 0.2, 0.2, d + 0.3);
  for (let i = 0; i < 17; i++)
    box("#7a5236", cx, 2.93, cz - d / 2 + i * (d / 16), w + 0.5, 0.15, 0.07);
  table(cx + 1, cz + 0.9, 2.4);
  box("#e6dfd0", cx - 1.7, 0.4, cz - 2.3, 1.9, 0.36, 0.8);
  box("#e6dfd0", cx - 1.7, 0.72, cz - 2.66, 1.9, 0.42, 0.16);
  for (const z of [-12.9, -14.4, -15.9]) lounger(-7.05, z);
}
