import * as T from "three";
import { leafMaterial } from "./foliage";

// Each leaflet follows its own drooping arc along the central rib.
function frond(random: () => number, count: number) {
  const p: number[] = [],
    indices: number[] = [],
    tones: number[] = [];
  function vertex(x: number, y: number, z: number, light: number) {
    p.push(x, y, z);
    tones.push(light, light, light);
  }
  const y = (t: number) => 1.13 * Math.sin(t * Math.PI) - 1.36 * t * t;
  const near = count > 30;
  const ribs = near ? 16 : 7;
  for (let j = 0; j <= ribs; j++) {
    const t = j / ribs,
      w = 0.042 * (1 - t) + 0.005;
    vertex(-w, y(t), t * 3.7, 1.5);
    vertex(w, y(t), t * 3.7, 1.4);
    if (j) {
      const a = j * 2;
      indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
    }
  }
  // Narrow leaflets hang from the rib. The odd one is torn short or missing.
  for (let j = 0; j < count; j++) {
    for (const side of [-1, 1]) {
      if (random() < 0.035) continue;
      const t = 0.1 + ((j + random() * 0.7) * 0.9) / count;
      const torn = random() < 0.08 ? 0.55 : 1;
      const length =
        torn *
        Math.sin(Math.min(1, t) * Math.PI * 0.93 + 0.12) ** 0.6 *
        (0.84 + 0.26 * random());
      const shade = 0.68 + random() * 0.5;
      const sag = (0.42 + 0.62 * random()) * length;
      const offset = (0.4 + 0.22 * random()) * length;
      const first = p.length / 3,
        segments = near ? 2 : 1;
      for (let k = 0; k <= segments; k++) {
        const f = k / segments;
        const w = near
          ? [0.016, 0.027, 0.002][k]
          : ((k ? 0.012 : 0.034) * 34) / count;
        const x = side * length * (0.95 * f - 0.3 * f * f);
        const h = y(t) - sag * f * f + 0.1 * Math.sin(f * Math.PI);
        const z = t * 3.7 + offset * f;
        // Pale at the rib, darker along the blade and sunlit near the tip.
        const tone = shade * (1.08 - 0.42 * Math.sin(f * 2.6));
        vertex(x, h - w * 0.75, z - w, tone * 0.92);
        vertex(x, h + w * 0.75, z + w, tone * 1.08);
        if (k) {
          const b = first + 2 * k;
          indices.push(b - 2, b, b - 1, b - 1, b, b + 1);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const garden = [
  [-8.5, 6.1, 7.72],
  [8.9, 6.9, 8.35],
  [-11.4, -3.6, 11.2],
  [11.6, -8.9, 9.4],
  [-6.95, -19.7, 11.2],
  [-8.7, -13.7, 7.54],
  [15, 3.8, 10.4],
  [8.6, 14.4, 12.5],
  [-8.2, 15.4, 11.35],
  [-14, -14, 12.9],
  [19, -5.8, 13.5],
  [16, 13, 9.3],
  [11.6, -15.3, 13.7],
  [-15.5, 6.8, 9.1],
];

export function palms(
  scene: T.Scene,
  bark: T.MeshStandardMaterial,
  random: () => number,
  shade: T.Group[] = [],
) {
  const leaf = frond(random, 42),
    distant = frond(random, 22);
  const leafMat = leafMaterial(0.7, false);
  const nut = new T.SphereGeometry(1, 8, 6);
  const husk = new T.MeshStandardMaterial({ color: "#887e35" });
  const trees: T.Group[] = [];
  const positions = [
    [-8.5, 6.1, 7.72],
    [8.9, 6.9, 8.35],
    [-11.4, -3.6, 11.2],
    [11.6, -8.9, 9.4],
    [-6.95, -19.7, 11.2],
    [-8.7, -13.7, 7.54],
    [15, 3.8, 10.4],
    [8.6, 14.4, 12.5],
    [-8.2, 15.4, 11.35],
    [-14, -14, 12.9],
    [19, -5.8, 13.5],
    [16, 13, 9.3],
    [11.6, -15.3, 13.7],
    [-15.5, 6.8, 9.1],
  ];
  for (let i = 0; i < 27; i++) {
    const angle = i * 2.4,
      dist = 30 + random() * 20;
    positions.push([
      dist * Math.sin(angle),
      dist * Math.cos(angle),
      8 + random() * 11,
    ]);
  }
  for (const [x, z, h] of positions) {
    const tree = new T.Group();
    tree.position.set(x, 0, z);
    tree.name = "Coconut palm";
    const far = Math.hypot(x, z) > 17;
    const bend = (random() - 0.5) * h * 0.36,
      lean = (random() - 0.5) * h * 0.23;
    const trunk = new T.CylinderGeometry(
      0.145,
      0.226,
      h,
      far ? 6 : 11,
      22,
      true,
    );
    const attr = trunk.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const t = attr.getY(i) / h + 0.5;
      const r =
        1 +
        0.6 * Math.exp(-18 * t) +
        0.24 * Math.exp(-40 * (1 - t)) +
        0.035 * Math.cos(90 * t);
      attr.setXYZ(
        i,
        r * attr.getX(i) + bend * Math.sin(t * 1.55),
        t * h - 0.07,
        r * attr.getZ(i) + lean * t * t,
      );
    }
    trunk.computeVertexNormals();
    const stem = new T.Mesh(trunk, bark);
    stem.castShadow = !far;
    stem.receiveShadow = true;
    tree.add(stem);
    const n = far ? 14 : 21;
    const crown = new T.InstancedMesh(far ? distant : leaf, leafMat, n);
    const m = new T.Matrix4();
    for (let j = 0; j < n; j++) {
      const age = j / n;
      m.makeRotationFromEuler(
        new T.Euler(
          -1.07 + 1.57 * age + 0.14 * random(),
          j * 2.4 + x,
          0.4 * (random() - 0.5),
          "YXZ",
        ),
      );
      const length =
        (0.72 + 0.34 * Math.sin(age * 3.1)) * (0.84 + 0.27 * random());
      m.scale(new T.Vector3(length, length, length));
      m.setPosition(bend, h - 0.36 * age, lean);
      crown.setMatrixAt(j, m);
      const color = new T.Color("#8c9c5c").lerp(new T.Color("#54713a"), age);
      if (age > 0.85) color.lerp(new T.Color("#9a7748"), random() * 0.78);
      crown.setColorAt(j, color.multiplyScalar(0.79 + 0.48 * random()));
    }
    crown.castShadow = crown.receiveShadow = !far;
    tree.add(crown);
    if (!far) {
      const nuts = new T.InstancedMesh(nut, husk, 8);
      for (let i = 0; i < 8; i++) {
        m.makeScale(0.125, 0.174, 0.123).setPosition(
          bend + 0.24 * Math.cos(i * 2.4),
          h - 0.41 - random() * 0.32,
          lean + 0.24 * Math.sin(i * 2.4),
        );
        nuts.setMatrixAt(i, m);
      }
      tree.add(nuts);
    }
    scene.add(tree);
    trees.push(tree);
  }
  // A foreground palm should never come between an orbiting camera and the villa.
  return (camera: T.Camera, inside: boolean) => {
    const axis = camera.position.clone().setY(0);
    const distance = axis.length();
    axis.normalize();
    for (const tree of [...trees, ...shade]) {
      const { x, z } = tree.position;
      const depth = x * axis.x + z * axis.z;
      const side =
        Math.abs(axis.x * z - axis.z * x) - (tree.userData.reach ?? 0);
      tree.visible =
        inside ||
        depth <= 0 ||
        depth > distance + 5 ||
        side > Math.max(5.9, 8.2 * (1 - depth / distance));
    }
  };
}
