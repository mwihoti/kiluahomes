import * as T from "three";

// Bare coral sand shows through on the road, the drive and in patches of lawn.
// The shader repeats this function so that grass blades stop where it does.
export function bare(x: number, z: number) {
  const ragged =
    0.5 * Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.37)) +
    0.32 * Math.sin(z * 1.3 + 2 * Math.sin(x * 0.61)) +
    0.18 * Math.sin(x * 3.1 + z * 2.3);
  const step = T.MathUtils.smoothstep;
  const road = 1 - step(Math.abs(z - 22) + ragged * 0.75, 3.9, 5.4);
  const drive =
    (1 - step(Math.abs(x) + ragged * 0.35, 3, 4.1)) * step(z, 10, 10.7);
  const verge = 0.62 * step(z + ragged, 11, 15);
  const patch =
    0.78 * step(ragged + 0.25 * Math.sin(x * 0.23 - z * 0.31), 0.42, 0.95);
  return Math.max(road, drive, patch, verge * (0.65 + 0.6 * ragged));
}

export function terrain(scene: T.Scene, manager?: T.LoadingManager) {
  const material = new T.MeshStandardMaterial({
    color: "#7d8450",
    roughness: 1,
    transparent: true,
  });
  const ground = new T.Mesh(
    new T.PlaneGeometry(190, 190).rotateX(-Math.PI / 2),
    material,
  );
  ground.position.y = -0.025;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  scene.add(ground);
}
