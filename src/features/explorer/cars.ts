import * as T from "three";

function profile(points: number[][], width: number, bevel: number) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return new T.ExtrudeGeometry(shape, {
    depth: width - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  }).translate(0, 0, bevel - width / 2);
}

// A plain family estate car, 4.5 m long, facing along its x axis.
export function car(colour: string) {
  const group = new T.Group();
  group.name = "Car";
  const paint = new T.MeshStandardMaterial({
    color: colour,
    metalness: 0.35,
    roughness: 0.24,
  });
  const dark = new T.MeshStandardMaterial({ color: "#15181a", roughness: 0.7 });
  const glass = new T.MeshStandardMaterial({
    color: "#10181c",
    metalness: 0.2,
    roughness: 0.08,
  });
  const metal = new T.MeshStandardMaterial({
    color: "#aab0b3",
    metalness: 0.7,
    roughness: 0.3,
  });
  function add(geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  // Arches are cut into the lower edge of the body.
  const lower: number[][] = [
    [-2.15, 0.42],
    [-2.2, 0.78],
    [-2.1, 1],
    [0.95, 1.02],
    [1.95, 0.9],
    [2.17, 0.72],
    [2.17, 0.38],
  ];
  for (const centre of [1.35, -1.35])
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 8;
      lower.push([centre + 0.41 * Math.cos(a), 0.34 + 0.41 * Math.sin(a)]);
    }
  add(profile(lower, 1.76, 0.07), paint);
  const cabin = [
    [-2.02, 0.98],
    [-1.82, 1.56],
    [0.12, 1.58],
    [1.02, 0.98],
  ];
  add(profile(cabin, 1.56, 0.06), glass);
  add(
    profile(
      [
        [-1.9, 1.54],
        [-1.78, 1.64],
        [0.05, 1.65],
        [0.24, 1.55],
      ],
      1.52,
      0.05,
    ),
    paint,
  );
  for (const x of [-0.75])
    for (const side of [-1, 1])
      add(new T.BoxGeometry(0.09, 0.6, 0.02), paint).position.set(
        x,
        1.28,
        side * 0.785,
      );
  const tyre = new T.CylinderGeometry(0.33, 0.33, 0.22, 24).rotateX(
    Math.PI / 2,
  );
  const hub = new T.CylinderGeometry(0.2, 0.2, 0.235, 10).rotateX(Math.PI / 2);
  for (const x of [-1.35, 1.35])
    for (const z of [-0.77, 0.77]) {
      add(tyre, dark).position.set(x, 0.33, z);
      add(hub, metal).position.set(x, 0.33, z);
    }
  add(new T.BoxGeometry(3.6, 0.2, 1.4), dark).position.y = 0.4;
  for (const side of [-1, 1]) {
    add(new T.BoxGeometry(0.06, 0.13, 0.36), metal).position.set(
      2.17,
      0.74,
      side * 0.62,
    );
    const lamp = new T.MeshStandardMaterial({
      color: "#7d1713",
      roughness: 0.25,
    });
    add(new T.BoxGeometry(0.05, 0.22, 0.22), lamp).position.set(
      -2.2,
      0.84,
      side * 0.7,
    );
  }
  return group;
}
