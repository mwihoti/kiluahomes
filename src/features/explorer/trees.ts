import * as T from "three";
import type { Finish } from "./surfaces";
import { boughs, card, cluster, leafMaterial } from "./foliage";

// Dense mango and neem-like crowns, as seen behind the villa in photos 6 and 16.
export function crown(random: () => number, cards = 34) {
  const leaves = cluster(card());
  const wood = cluster(
    new T.CylinderGeometry(0.55, 1, 1, 7, 1, true).translate(0, 0.5, 0),
  );
  const dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  function limb(from: T.Vector3, to: T.Vector3, width: number) {
    const along = to.clone().sub(from);
    dummy.position.copy(from);
    dummy.scale.set(width, along.length(), width);
    dummy.quaternion.setFromUnitVectors(up, along.normalize());
    dummy.updateMatrix();
    wood.add(dummy.matrix, new T.Color("#ffffff"));
  }
  const fork = new T.Vector3(0.1, 2.3, 0);
  limb(new T.Vector3(0, -0.2, 0), fork, 0.3);
  const middle = new T.Vector3(0, 4.6, 0);
  const lobes = Array.from({ length: 8 }, (_, i) => {
    const a = i * 2.4 + random() * 0.6;
    const reach = i === 0 ? 0.2 : 1.35 + random() * 1.1;
    return {
      centre: new T.Vector3(
        Math.sin(a) * reach,
        i === 0 ? 6.3 : 3.5 + random() * 2.4,
        Math.cos(a) * reach,
      ),
      radius: 1.25 + random() * 0.65,
    };
  });
  for (const { centre, radius } of lobes) {
    limb(fork, centre, 0.13);
    const base = new T.Color("#9fae80").lerp(new T.Color("#cdc78c"), random());
    for (let i = 0; i < cards; i++) {
      const y = 1 - (2 * (i + random())) / cards,
        a = i * 2.4 + random();
      const ring = Math.sqrt(1 - y * y);
      const direction = new T.Vector3(
        ring * Math.sin(a),
        y,
        ring * Math.cos(a),
      );
      const r = radius * (0.5 + 0.5 * random());
      dummy.position.copy(direction).multiplyScalar(r).add(centre);
      const size = (1.1 + random() * 0.65) * Math.sqrt(34 / cards);
      dummy.scale.setScalar(size);
      dummy.rotation.set(
        1.35 - y * 0.95 + random() * 0.5,
        a,
        random() - 0.5,
        "YXZ",
      );
      dummy.updateMatrix();
      // Shade the depths and undersides of the crown.
      const height = T.MathUtils.smoothstep(dummy.position.y, 1.8, 6.8);
      const depth = 0.45 + (0.55 * r) / radius;
      leaves.add(
        dummy.matrix,
        base
          .clone()
          .multiplyScalar(
            depth * (0.72 + 0.42 * height) * (0.8 + 0.4 * random()),
          ),
        centre.clone().lerp(middle, 0.4),
        boughs[i % 2],
      );
    }
  }
  return { leaves: leaves.geometry(), wood: wood.geometry() };
}

export function trees(
  scene: T.Scene,
  finish: Finish,
  bark: T.Material,
  random: () => number,
  spread: (x: number, z: number) => number = (x) => x,
) {
  const foliage = leafMaterial(0.5);
  finish(foliage, "shrub");
  const kinds = [crown(random), crown(random), crown(random)];
  // Fewer, larger boughs give the same outline beyond the garden.
  const distant = [crown(random, 15), crown(random, 15)];
  const planted: T.Group[] = [];
  // x, z, scale and height below ground. Low crowns make an understorey.
  const spots: number[][] = [
    [-16, -9, 1.15, 0],
    [15.5, -11, 1.25, 0],
    [-13, -23, 1.2, 0],
    [12.5, -25, 1.3, 0],
    [-2, -27, 1.2, 0],
    [20, 3, 1.15, 0],
    [-21, 1.5, 1.1, 0],
    [5.4, -28.5, 1.1, 0],
    [-7.5, -28, 1.35, 0],
  ];
  for (let i = 0; i < 64; i++) {
    const angle = i * 2.4,
      far = i > 22;
    const distance = far ? 43 + random() * 15 : 26 + random() * 14;
    const x = Math.sin(angle) * distance,
      z = Math.cos(angle) * distance;
    const scale = far ? 1.15 + random() * 0.75 : 0.95 + random() * 0.6;
    // Keep crowns clear of the road and the arrival view.
    if (Math.abs(z - 22) < 5 + scale * 3.4) continue;
    spots.push([x, z, scale, i % 3 ? 0 : scale * 1.7]);
  }
  for (const [i, [x0, z, scale, sunk]] of spots.entries()) {
    const x = spread(x0, z);
    const tree = new T.Group();
    tree.name = "Shade tree";
    tree.position.set(x, -sunk, z);
    tree.rotation.y = random() * 6.28;
    tree.scale.set(scale, scale * (0.9 + 0.25 * random()), scale);
    tree.userData.reach = 3.6 * scale;
    const near = Math.hypot(x, z) < 34;
    const variants = near ? kinds : distant;
    const kind = variants[i % variants.length];
    for (const mesh of [
      new T.Mesh(kind.leaves, foliage),
      new T.Mesh(kind.wood, bark),
    ]) {
      mesh.castShadow = near;
      mesh.receiveShadow = near;
      mesh.raycast = () => {};
      tree.add(mesh);
    }
    scene.add(tree);
    planted.push(tree);
  }
  return planted;
}
