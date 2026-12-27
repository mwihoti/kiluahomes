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
  return group;
}
