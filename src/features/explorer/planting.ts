import * as T from "three";
import type { Finish } from "./surfaces";
import { boughs, card, cluster, leafMaterial, sprigs } from "./foliage";
import { bare } from "./terrain";
import { plotTypes } from "./plots";

// An arching blade with a folded midrib and shaded root.
export function blade(steps: number) {
  const points: number[] = [],
    tones: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      w = 0.5 * Math.sin(Math.PI * (0.12 + 0.88 * t)) ** 0.7 + 0.01;
    const y = Math.sin(t * 1.75) * 0.86,
      z = 0.62 * t ** 2.1;
    const tone = 0.32 + 0.82 * t;
    points.push(-w, y, z, 0, y - 0.03, z + 0.02, w, y, z);
    for (const k of [1.05, 0.8, 0.95]) tones.push(tone * k, tone * k, tone * k);
    if (i)
      for (const j of [0, 1]) {
        const a = 3 * i + j;
        indices.push(a - 3, a - 2, a, a, a - 2, a + 1);
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Three papery bracts, like bougainvillea.
function bract() {
  const p: number[] = [];
  for (let i = 0; i < 3; i++) {
    const at = (r: number, a: number, y: number) =>
      p.push(r * Math.sin(a), y, r * Math.cos(a));
    const a = (i * Math.PI * 2) / 3;
    at(0, 0, 0);
    at(0.85, a - 0.6, 0.55);
    at(1.15, a, 0.5);
    at(0, 0, 0);
    at(1.15, a, 0.5);
    at(0.85, a + 0.6, 0.55);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Lower densities use fewer, larger leaves to keep the same outline.
export function planting(
  scene: T.Scene,
  finish: Finish,
  random: () => number,
  density = 1,
  plot: { extra: number; pool: boolean; rear: number } = plotTypes.standard,
) {
  const leaves = cluster(card()),
    spikes = cluster(blade(3)),
    grass = cluster(blade(1)),
    flowers = cluster(bract());
  const twigs = cluster(
    new T.CylinderGeometry(0.008, 0.018, 1, 4, 1, true).translate(0, 0.5, 0),
  );
  const dummy = new T.Object3D();
  function place(
    batch: ReturnType<typeof cluster>,
    at: number[],
    size: number[],
    pitch: number,
    yaw: number,
    colour: T.Color,
    centre?: T.Vector3,
    cell?: readonly [number, number],
  ) {
    dummy.position.set(at[0], at[1], at[2]);
    dummy.rotation.set(pitch, yaw, (random() - 0.5) * 0.7, "YXZ");
    dummy.scale.set(size[0], size[1], size[2]);
    dummy.updateMatrix();
    batch.add(dummy.matrix, colour, centre, cell);
  }
  function shrub(x: number, z: number, height: number, bloom: boolean) {
    const radius = 0.36 + height * 0.24;
    const base = new T.Color("#a3b583").lerp(new T.Color("#d2d098"), random());
    const accent = new T.Color(random() > 0.4 ? "#c22c6d" : "#d9557f");
    const centre = new T.Vector3(x, height * 0.3, z);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      place(
        twigs,
        [x, 0, z],
        [1, height * (0.75 + 0.2 * random()), 1],
        0.3,
        a,
        new T.Color("#5e5238"),
      );
    }
    const count = Math.round((34 + height * 44) * density);
    for (let i = 0; i < count; i++) {
      const a = random() * 6.283,
        t = random() ** 0.8;
      const depth = random();
      const r = radius * Math.sqrt(1 - t * t * 0.86) * (0.35 + 0.75 * depth);
      const at = [x + Math.sin(a) * r, t * height * 0.86, z + Math.cos(a) * r];
      const size = (0.34 + 0.24 * random()) / Math.sqrt(density);
      place(
        leaves,
        at,
        [size, size, size],
        1.35 - 1.1 * t + random() * 0.6,
        a,
        base
          .clone()
          .multiplyScalar(
            (0.36 + 0.62 * t) * (0.55 + 0.5 * depth) * (0.8 + 0.45 * random()),
          ),
        centre,
        i % 4 ? boughs[i % 2] : sprigs[(i >> 2) % 2],
      );
      if (bloom && t > 0.5 && depth > 0.45 && random() < 0.42) {
        for (let j = 0; j < 11; j++) {
          const s = 0.034 + random() * 0.022;
          place(
            flowers,
            [
              at[0] + Math.sin(a) * 0.17 + (random() - 0.5) * 0.26,
              at[1] + 0.13 + (random() - 0.4) * 0.2,
              at[2] + Math.cos(a) * 0.17 + (random() - 0.5) * 0.26,
            ],
            [s, s, s],
            random() * 1.6,
            a + random(),
            accent.clone().multiplyScalar(0.7 + random() * 0.6),
            centre,
          );
        }
      }
    }
  }
  function clump(x: number, z: number, h: number) {
    const c = new T.Color("#5f7f3c").lerp(new T.Color("#8b9a4e"), random());
    for (let j = 0; j < 20; j++) {
      const length = h * (0.6 + 0.55 * random());
      place(
        spikes,
        [x, 0, z],
        [length * 0.085, length, length],
        random() * 0.95,
        j * 2.4 + random(),
        c.clone().multiplyScalar(0.62 + 0.5 * random()),
      );
    }
  }
  function tuft(x: number, z: number, h: number, dry: number) {
    const c = new T.Color("#7d9443").lerp(
      new T.Color("#b7a463"),
      T.MathUtils.clamp(dry + random() * 0.35, 0, 1),
    );
    for (let j = 0; j < 6; j++) {
      const length = h * (0.55 + 0.7 * random());
      place(
        grass,
        [x + (random() - 0.5) * 0.12, -0.03, z + (random() - 0.5) * 0.12],
        [0.011 + 0.007 * random(), length, length],
        random() * 0.7,
        j * 2.4 + random(),
        c.clone().multiplyScalar(0.62 + random() * 0.55),
        new T.Vector3(x, -h * 2, z),
      );
    }
  }
  for (const side of [-1, 1]) {
    const extra = side > 0 ? plot.extra : 0;
    const more = Math.ceil(extra / 0.6);
    for (let i = 0; i < 13 + more; i++) {
      shrub(side * (4.12 + i * 0.57), 9.68, 1.35 + random() * 0.85, i % 5 < 3);
      if (i % 3 !== 1)
        shrub(
          side * (4.5 + i * 0.61),
          11.32,
          0.4 + 0.42 * random(),
          i % 4 === 2,
        );
      if (i % 2) clump(side * (4.1 + i * 0.6), 11.9, 0.32 + 0.35 * random());
    }
    for (let i = 0; i < 9; i++)
      clump(
        side * (3.91 + random() * 0.2),
        4.9 + i * 0.56,
        0.4 + 0.35 * random(),
      );
    for (let i = 0; i < 22; i++) {
      shrub(
        side * (8.5 + extra + random() * 0.75),
        -11.6 + i * 0.98,
        0.86 + random() * 1.4,
        i % 6 === 0,
      );
      if (i % 2)
        clump(
          side * (7.95 + extra + random() * 0.3),
          -11.6 + i * 0.98,
          0.5 * random() + 0.38,
        );
    }
    for (let i = 0; i < 9 + Math.ceil(extra / 0.88); i++)
      shrub(
        side * (0.48 + i * 0.88),
        plot.rear - random(),
        0.84 + 1.3 * random(),
        i % 5 === 0,
      );
  }
  // Grass thins out with the same bare patches that the ground shader paints.
  for (let i = 0; i < 3900 * density; i++) {
    const x = (random() - 0.5) * 34,
      z = -21 + random() * 39;
    const ax = Math.abs(x);
    if (ax < 7.7 && z > -10.4 && z < 4.6 && ax > 5.6 && random() < 0.7)
      continue;
    if (ax < 5.9 && z > -10.3 && z < 5.1) continue;
    if (plot.pool && ax < 6.1 && z < -11.8 && z > -18.6) continue;
    if (x > 6.1 && x < 7.5 && z > -12.7 && z < 6.9) continue;
    if (ax < 3.45 && z > 4.6 && z < 11) continue;
    // Keep paving and decks clear on each plot.
    if (plot.extra && x > 3 && x < 14.2 && z > 4.9 && z < 9.4) continue;
    if (plot.extra && x > 7.4 && x < 13.4 && z > -18 && z < -11.2) continue;
    if (!plot.pool && x < -0.9 && x > -5.4 && z > -12.6 && z < -9.2) continue;
    const sand = bare(x, z);
    if (sand > 0.35 + 0.55 * random()) continue;
    tuft(x, z, 0.06 + 0.13 * random() * (1.3 - sand), sand * 1.2);
  }
  // Broken clumps of broad-leaf plants under the palms, clear of the road.
  for (let i = 0; i < 96; i++) {
    const angle = i * 2.4,
      radius = 19 + random() * 16;
    const x = radius * Math.sin(angle),
      z = radius * Math.cos(angle);
    if (
      (z > 13 && (z < 29 || Math.abs(x) < 7)) ||
      (z < -14 && Math.abs(x) < 10)
    )
      continue;
    clump(x, z, 0.9 + random() * 0.9);
    shrub(x + 1.8 * random(), z + 1.8 * random(), 1.1 + random() * 1.5, false);
  }
  // A planted privacy strip between the open laundry bays and the pool deck.
  for (let i = 0; i < 9; i++)
    shrub(0.6 + i * 0.63, -11.13, 1.1 + 0.5 * random(), false);
  const foliage = leafMaterial(0.45);
  finish(foliage, "shrub");
  const blades = leafMaterial(0.55, false);
  function build(
    batch: ReturnType<typeof cluster>,
    material: T.Material,
    cast = false,
  ) {
    const mesh = new T.Mesh(batch.geometry(), material);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    mesh.raycast = () => {};
    scene.add(mesh);
  }
  build(leaves, foliage, true);
  build(spikes, blades, true);
  build(grass, blades);
  build(flowers, leafMaterial(0.5, false));
  build(twigs, blades);
}
