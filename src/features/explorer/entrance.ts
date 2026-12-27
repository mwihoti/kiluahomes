import * as T from "three";
import type { Finish } from "./surfaces";
import type { architecture } from "./architecture";

// Arrival photos 14 and 15 show twin pointed timber leaves between masonry piers.
export function entrance(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  finish?: Finish,
  extra = 0,
) {
  const hinges: T.Group[] = [];
  const z = 10.6,
    span = 3.25;
  const iron = "#1f1d1c",
    stone = "#b3aea3";
  const profile = new T.Shape();
  profile.moveTo(-0.086, 0);
  profile.lineTo(0.086, 0);
  profile.lineTo(0.086, 1.89);
  profile.lineTo(0, 2.075);
  profile.lineTo(-0.086, 1.89);
  profile.closePath();
  const plank = new T.ExtrudeGeometry(profile, {
    depth: 0.065,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  const wood = ["#6b5142", "#574236", "#735a4a", "#5f4a3c", "#7a6252"].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  for (const board of wood)
    finish?.(board, "teak", 0.6, 1.4, 1.75, Math.PI / 2);
  const masonry = ["#a19d93", "#aeaaa0", "#918d84", "#bab5a9"];
  const textured = new Set<T.Material>();
  for (const side of [-1, 1]) {
    const leaf = new T.Group();
    leaf.position.set(side * span, 0, z);
    scene.add(leaf);
    hinges.push(leaf);
    for (const height of [0.24, 1.03, 1.84])
      box(iron, (-side * span) / 2, height, -0.07, span, 0.085, 0.08, leaf);
    for (const x of [0.045, span - 0.06])
      box(iron, -side * x, 1, -0.035, 0.085, 1.95, 0.13, leaf);
    for (let i = 0; i < 14; i++) {
      const board = new T.Mesh(plank, wood[(i * 3 + (side + 1)) % wood.length]);
      board.position.set(
        -side * (0.055 + ((i + 0.5) * (span - 0.11)) / 14),
        0.105,
        0.03,
      );
      board.castShadow = board.receiveShadow = true;
      leaf.add(board);
    }
    box(iron, -side * (span - 0.13), 1.02, 0.14, 0.045, 0.42, 0.06, leaf);
    box(stone, side * 3.52, 1.055, z, 0.54, 2.18, 0.6);
    box("#beb9ae", side * 3.52, 2.17, z, 0.6, 0.09, 0.69);
    const more = side > 0 ? extra : 0;
    box("#c9c3b5", side * (7.3 + more / 2), 0.63, z, 7.08 + more, 1.32, 0.28);
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 17 + Math.ceil(more / 0.41); i++) {
        const shift = (row % 2) * 0.2;
        const x = 3.79 + i * 0.41 + shift;
        const block = box(
          masonry[(row * 5 + i * i * 3 + (i >> 1)) % 4],
          side * (x + 0.2),
          row * 0.213 + 0.1,
          z,
          0.376,
          0.18,
          0.3 + ((i * 7 + row) % 3) * 0.008,
        );
        if (!textured.has(block.material)) {
          finish?.(block.material, "lime", 1, 0.4, 1.4);
          textured.add(block.material);
        }
      }
    }
    box(stone, side * (7.45 + more / 2), 1.32, z, 7.45 + more, 0.095, 0.41);
    box("#c7b9a0", side * 3.3, 0.029, 7.4, 0.2, 0.085, 6.2);
  }
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 5; j++) {
      box(
        (i + j) % 3 === 0 ? "#e0d4bc" : "#dcd0b8",
        (j - 2) * 1.275,
        0.041,
        5.26 + i * 0.59,
        1.26,
        0.04,
        0.57,
      );
    }
  }
  box("#af9d82", 0, 0.068, z, 6.5, 0.085, 0.27);
  return (fraction: number) => {
    hinges[0].rotation.y = fraction * 1.52;
    hinges[1].rotation.y = -fraction * 1.52;
  };
}
