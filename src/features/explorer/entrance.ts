import * as T from "three";
import type { Finish } from "./surfaces";
import type { architecture } from "./architecture";

// Arrival photos 14 and 15 show twin pointed timber leaves between masonry piers.
export function entrance(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  finish?: Finish,
) {
  const hinges: T.Group[] = [];
  const z = 10.6,
    span = 3.25;
  const iron = "#302a28",
    stone = "#c6bcaa";
  const profile = new T.Shape();
  profile.moveTo(-0.105, 0);
  profile.lineTo(0.105, 0);
  profile.lineTo(0.105, 1.89);
  profile.lineTo(0, 2.075);
  profile.lineTo(-0.105, 1.89);
  profile.closePath();
  const plank = new T.ExtrudeGeometry(profile, {
    depth: 0.065,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  const wood = ["#83452b", "#693622", "#8c5134", "#743921", "#965536"].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  for (const board of wood) finish?.(board, "teak", 0.6, 1.4, 2.8, Math.PI / 2);
  const masonry = ["#afa795", "#bdb4a4", "#9e9787", "#cec2ae"];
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
    box("#e5decb", side * 3.52, 2.17, z, 0.6, 0.09, 0.69);
    box("#796f60", side * 7.3, 0.63, z, 7.08, 1.32, 0.28);
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 9; i++) {
        const shift = (row % 2) * 0.38;
        const x = 3.79 + i * 0.78 + shift;
        const block = box(
          masonry[(row * 3 + i * 7) % 4],
          side * (x + 0.38),
          row * 0.258 + 0.125,
          z,
          0.758,
          0.235,
          0.31,
        );
        if (!textured.has(block.material)) {
          finish?.(block.material, "lime", 1, 0.4, 1.4);
          textured.add(block.material);
        }
      }
    }
    box(stone, side * 7.45, 1.32, z, 7.45, 0.095, 0.41);
    box("#c7b9a0", side * 3.3, 0.029, 9.3, 0.2, 0.085, 10.5);
  }
  const drive = box("#c6b797", 0, 0, 14.1, 6.45, 0.06, 20);
  finish?.(drive.material, "sand", 1.35, 4.2, 2.6);
  const road = box("#baa785", 0, 0, 22, 140, 0.09, 9);
  finish?.(road.material, "sand", 28, 1.8, 2.55);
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
