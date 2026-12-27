import * as T from "three";
import type { Finish } from "./surfaces";
import { boughs, card, cluster, leafMaterial } from "./foliage";

// Dense mango and neem-like crowns, as seen behind the villa in photos 6 and 16.
function crown(random: () => number, cards = 34) {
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
