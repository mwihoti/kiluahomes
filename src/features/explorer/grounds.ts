import * as T from "three";
import type { architecture } from "./architecture";

// A single arched stem with pairs of tapering leaflets.
function frond() {
  const vertices: number[] = [];
  function point(t: number, x = 0, drop = 0) {
    return [x, 1.18 * Math.sin(t * Math.PI) - t * 0.95 - drop, t * 3.15];
  }
  for (let i = 0; i < 34; i++) {
    const t = i / 34,
      end = (i + 1) / 34;
    const w = 0.5 * Math.sin((0.08 + t * 0.92) * Math.PI) ** 0.65;
    for (const side of [-1, 1]) {
      const a = point(t),
        b = point(end),
        c = point(end + 0.075, w * side, w * 0.74),
        d = point(t + 0.08, w * side, w * 0.78);
      vertices.push(
        ...a,
        ...b,
        ...c,
        ...c,
        ...d,
        ...a,
        ...a,
        ...point(t, 0.026 * side),
        ...b,
      );
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
export function grounds(scene: T.Scene, box: ReturnType<typeof architecture>) {
  box("#819851", 0, -0.18, 0, 180, 0.3, 180);
  box("#e8dfc7", 0, 0, -8.7, 12, 0.09, 6.5);
  box("#3fbcc7", 0, 0.05, -8.7, 10.8, 0.08, 5.42);
  for (let i = 0; i < 12; i++)
    box(
      "#69c9cf",
      Math.sin(i * 7) * 3.8,
      0.095,
      -6.4 - i * 0.42,
      1.25,
      0.01,
      0.045,
    );
  for (let i = 0; i < 9; i++)
    box("#dfd6bd", 6.8, 0, -5 + i * 1.4, 1.25, 0.12, 1.24);

  const bush = new T.IcosahedronGeometry(1, 1);
  const colors = ["#3e6639", "#759439", "#315736", "#89a943"].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  const crown = frond();
  const greens = ["#426933", "#668634", "#2a512d"].map(
    (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
  );
  const bark = new T.MeshStandardMaterial({ color: "#8a715a" });
  const trunk = new T.CylinderGeometry(0.105, 0.21, 1, 10);
  const palms: T.Group[] = [];
  function palm(x: number, z: number, h: number) {
    const group = new T.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    palms.push(group);
    const stem = new T.Mesh(trunk, bark);
    stem.scale.y = h;
    stem.position.y = h / 2;
    stem.castShadow = true;
    group.add(stem);
    for (let j = 0; j < 17; j++) {
      const f = new T.Mesh(crown, greens[j % greens.length]);
      f.position.y = h;
      f.rotation.set(-0.61 + j * 0.076, j * 2.4 + x, 0.1 * Math.cos(j), "YXZ");
      f.scale.setScalar(0.84 + 0.17 * Math.sin(j * 7));
      f.castShadow = true;
      group.add(f);
    }
  }
  for (const [x, z, h] of [
    [-6.1, 6.45, 6.9],
    [7, 6, 8],
    [-10, -3, 9.5],
    [10, -9, 8],
    [1, -15, 8],
    [-9, -11, 7.4],
    [13, 4, 10.4],
    [7, 13, 11.6],
    [-5.3, 16, 10.25],
    [-12.8, -13, 11.7],
    [17, -3, 11.2],
    [13, 15, 9.9],
  ])
    palm(x, z, h);
  function plant(x: number, z: number, h: number, i: number) {
    const m = new T.Mesh(bush, colors[i % 4]);
    m.position.set(x, 0, z);
    m.scale.set(h * 0.88, h, h * 0.92);
    m.rotation.y = i;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  for (let i = 0; i < 12; i++) {
    for (const side of [-1, 1]) {
      plant(
        side * (3.75 + 0.12 * Math.cos(i)),
        4.75 + i * 0.47,
        0.54 + 0.14 * Math.sin(i * 3.5),
        i,
      );
      plant(side * (4.2 + i * 0.55), 9.8, 0.85 + 0.15 * Math.cos(i), i + 1);
    }
  }
  // Keep the entire tree line beyond the farthest possible orbit, including zoom-out.
  const horizon = new T.InstancedMesh(bush, new T.MeshStandardMaterial(), 240);
  const matrix = new T.Matrix4();
  for (let i = 0; i < horizon.count; i++) {
    const a = (2 * Math.PI * i) / horizon.count;
    const r = 58 + 2 * Math.sin(i * 23),
      h = 5.1 + 2.8 * Math.cos(i * 7);
    matrix
      .makeScale(3.9, h, 3.9)
      .setPosition(Math.sin(a) * r, 0, Math.cos(a) * r);
    horizon.setMatrixAt(i, matrix);
    horizon.setColorAt(i, colors[i % 4].color);
  }
  scene.add(horizon);
  const garden = new T.InstancedMesh(bush, new T.MeshStandardMaterial(), 135);
  for (let i = 0; i < garden.count; i++) {
    const a = i * 2.4,
      r = 14.5 + Math.sin(i * 11) * 2.5;
    const h = 1.68 + Math.sin(i * 5) * 0.77;
    matrix
      .makeScale(h * 0.75, h, h * 0.75)
      .setPosition(r * Math.sin(a), 0, r * Math.cos(a));
    garden.setMatrixAt(i, matrix);
    garden.setColorAt(i, colors[i % 4].color);
  }
  scene.add(garden);
  return (camera: T.Camera, inside = false) => {
    garden.visible = inside;
    const axis = camera.position.clone().setY(0).normalize();
    for (const group of palms) {
      const center = group.position;
      const side = Math.abs(axis.x * center.z - axis.z * center.x);
      group.visible = inside || axis.dot(center) <= 0 || side > 5.7;
    }
  };
}
