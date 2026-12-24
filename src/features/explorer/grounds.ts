import * as T from "three";
import type { architecture } from "./architecture";
export function grounds(scene: T.Scene, box: ReturnType<typeof architecture>) {
  box("#8aa56a", 0, -0.18, 0, 140, 0.3, 140);
  box("#e8dfc7", 0, 0, 8.9, 12, 0.09, 6.5);
  box("#3fbcc7", 0, 0.05, 8.9, 10.8, 0.08, 5.42);
  for (let i = 0; i < 12; i++)
    box(
      "#69c9cf",
      Math.sin(i * 7) * 3.8,
      0.095,
      6.6 + i * 0.42,
      1.25,
      0.01,
      0.045,
    );
  for (let i = 0; i < 9; i++)
    box("#dfd6bd", 6.8, 0, -5 + i * 1.4, 1.25, 0.12, 1.24);
  const trunk = new T.CylinderGeometry(0.14, 0.32, 1, 9),
    leaf = new T.SphereGeometry(1, 10, 7);
  const colors = ["#39754a", "#5f903d", "#285636", "#7eaa48", "#846345"].map(
    (color) => new T.MeshStandardMaterial({ color }),
  );
  function plant(x: number, y: number, z: number, size: number, index: number) {
    const m = new T.Mesh(leaf, colors[index % 4]);
    m.position.set(x, y, z);
    m.scale.set(size * 0.6, size, size * 0.6);
    m.castShadow = true;
    scene.add(m);
    return m;
  }
  for (let i = 0; i < 24; i++) {
    const x = -5.7 + i * 0.5;
    if (x < -2.9 || x > 0.4) plant(x, 0.22, 4.56, 0.39 + 0.18 * Math.cos(i), i);
    const a = (i * 2 * Math.PI) / 24;
    plant(Math.sin(a) * 20, 0, Math.cos(a) * 20, 4 + Math.cos(i * 13) * 1.5, i);
  }
  const palms: T.Group[] = [];
  for (const [x, z, h] of [
    [-9, 4, 8],
    [10, -3, 10],
    [-7, -9, 11],
    [13, 5, 8],
    [0, -12, 8],
    [-11, 9, 9],
  ]) {
    const palm = new T.Group();
    scene.add(palm);
    palms.push(palm);
    const m = new T.Mesh(trunk, colors[4]);
    m.scale.y = h;
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    palm.add(m);
    for (let j = 0; j < 18; j++) {
      const a = (j * Math.PI) / 9,
        t = j % 2 ? 0.2 : -0.45;
      const f = plant(
        x + 1.55 * Math.sin(a),
        h + 1.55 * t,
        z + 1.55 * Math.cos(a),
        1,
        j,
      );
      palm.add(f);
      f.scale.set(0.29, 0.115, 2.1);
      f.rotation.set(-t, a, 0, "YXZ");
    }
  }
  return (camera: T.Camera) => {
    const axis = camera.position.clone().normalize();
    for (const group of palms) {
      const center = group.children[0].position;
      const depth = axis.dot(center);
      const side = Math.abs(axis.x * center.z - axis.z * center.x);
      group.visible = depth <= 0 || side > 8;
    }
  };
}
