import * as T from "three";
export function architecture(scene: T.Scene) {
  const cube = new T.BoxGeometry(),
    materials = new Map<string, T.MeshStandardMaterial>();
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent: T.Object3D = scene,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: color === "#29454b" ? 0.2 : 0.85,
        }),
      );
    const mesh = new T.Mesh(cube, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const white = "#fff9ec",
    trim = "#f0e6d5",
    black = "#282523";
  box(trim, 0, 0.27, 0, 11, 0.55, 8.4);
  box(white, 0, 2.3, -0.8, 11, 3.6, 6.8);
  box(white, -3.43, 2.3, 3.35, 4.14, 3.6, 1.5);
  box(white, 3.43, 2.3, 3.35, 4.14, 3.6, 1.5);
  box(white, 0, 4.23, 0, 11.2, 0.46, 8.4);
  box(white, 0.5, 6.12, -0.92, 10, 3.4, 6.36);
  box(trim, 0.5, 7.88, -0.92, 10.55, 0.24, 6.9);
  box(white, 0.5, 8.08, -0.92, 10.65, 0.2, 7);
  for (let i = 0; i < 3; i++)
    box(trim, 0, 0.09 + i * 0.18, 4.82 - i * 0.38, 3.1, 0.18, 0.4);
  function windowAt(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotation: number,
    panes: number,
  ) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, y, z);
    g.rotation.y = rotation;
    box(black, 0, 0, 0, w, h, 0.08, g);
    for (let i = 0; i < panes; i++) {
      const u = ((i + 0.5) * w) / panes - w / 2;
      box("#29454b", u, 0, 0.046, w / panes - 0.11, h - 0.18, 0.03, g);
      box("#486068", u, h * 0.29, 0.065, w / panes - 0.11, h * 0.32, 0.012, g);
    }
    box(trim, 0, -h / 2, 0, w + 0.1, 0.09, 0.35, g);
  }
  for (const x of [-3.43, 3.43]) {
    windowAt(x, 2.34, 4.12, 2.73, 2.1, 0, 2);
    box(white, x, 3.82, 4.19, 3.32, 0.13, 0.32);
  }
  for (const x of [-2.55, 0.65, 3.81])
    windowAt(x, 5.95, 2.27, 2.15, 2.75, 0, 2);
  box(black, 0, 2.03, 2.65, 2.23, 3, 0.14);
  for (let i = 0; i < 11; i++)
    box(
      i % 3 === 0 ? "#834a2d" : "#955636",
      0,
      0.727 + i * 0.26,
      2.74,
      1.93,
      0.251,
      0.08,
    );
  box(black, 0.69, 1.95, 2.84, 0.051, 1.08, 0.12);
  for (const side of [-1, 1]) {
    box(black, side * 1.54, 2.65, 4.16, 0.16, 0.45, 0.11);
    box("#ffedc7", side * 1.54, 2.65, 4.22, 0.115, 0.28, 0.024);
    box("#bfad91", side * 3.43, 0.33, 4.12, 4.14, 0.48, 0.055);
  }
  box(trim, 0, 4.46, 4.19, 11.4, 0.12, 0.28);
  box("#b6a78e", 0, 4, 4.13, 11.17, 0.04, 0.11);
  for (const side of [-1, 1]) {
    for (const z of [-2.1, 0.8, 3.1])
      windowAt(5.51 * side, 2.28, z, 1.45, 2.35, (side * Math.PI) / 2, 2);
    for (const z of [-2.3, 0.55])
      windowAt(
        side === 1 ? 5.51 : -4.51,
        6.22,
        z,
        1.5,
        2,
        (side * Math.PI) / 2,
        2,
      );
    for (const x of [-3.15, 0.4, 3.8])
      windowAt(
        x,
        side === 1 ? 6.18 : 2.2,
        -4.21 + (side === 1 ? 0.1 : 0),
        2.05,
        2.26,
        Math.PI,
        2,
      );
    box(black, 5.44 * side, 5.46, 3.1, 0.06, 0.06, 2.16);
  }
  for (let i = 0; i <= 8; i++)
    box(black, -5.44 + 1.36 * i, 4.96, 4.13, 0.045, 1, 0.045);
  box(black, 0, 5.46, 4.13, 10.95, 0.065, 0.065);
  const glass = box("#9ad6de", 0, 4.97, 4.13, 10.84, 0.92, 0.02);
  glass.material.transparent = true;
  glass.material.opacity = 0.23;
  glass.castShadow = false;
  return box;
}
