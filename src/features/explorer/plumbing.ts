import * as T from "three";

// Local +Z faces the user. Rotate the fitting to suit either run of cabinets.
export function mixer(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  angle = 0,
  brass = false,
) {
  const group = new T.Group();
  group.position.set(x, y, z);
  group.rotation.y = angle;
  if (brass) group.scale.setScalar(0.78);
  parent.add(group);
  const metal = new T.MeshStandardMaterial({
    color: brass ? "#c3965e" : "#b7c1c5",
    roughness: 0.23,
    metalness: 0.38,
  });
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.09, 0),
    new T.Vector3(0, 0.334, 0),
    new T.Vector3(0, 0.405, 0.046),
    new T.Vector3(0, 0.424, 0.126),
    new T.Vector3(0, 0.399, 0.192),
    new T.Vector3(0, 0.33, 0.212),
  ]);
  const spout = new T.Mesh(
    new T.TubeGeometry(curve, 24, 0.016, 12, false),
    metal,
  );
  spout.castShadow = true;
  group.add(spout);
  for (const [r, h, u, v, t] of [
    [0.048, 0.014, 0, 0.007, 0],
    [0.029, 0.154, 0, 0.077, 0],
    [0.022, 0.062, 0, 0.31, 0.212],
    [0.009, 0.14, 0.048, 0.147, 0],
  ]) {
    const part = new T.Mesh(new T.CylinderGeometry(r, r, h, 20), metal);
    part.position.set(u, v, t);
    group.add(part);
  }
  const lever = new T.Mesh(
    new T.CylinderGeometry(0.022, 0.022, 0.058, 16),
    metal,
  );
  lever.rotation.z = Math.PI / 2;
  lever.position.set(0.027, 0.096, 0);
  group.add(lever);
}

// Sweep the porcelain rim into a sloped, hollow bowl, leaving a chrome waste
// visible from eye level.
export function basin(parent: T.Group, x: number, y: number, z: number) {
  const profile = [
    [0, 0],
    [0.13, 0],
    [0.156, 0.012],
    [0.18, 0.052],
    [0.197, 0.126],
    [0.196, 0.138],
    [0.19, 0.144],
    [0.18, 0.142],
    [0.172, 0.132],
    [0.15, 0.068],
    [0.117, 0.036],
    [0.08, 0.027],
    [0.022, 0.021],
    [0, 0.021],
  ];
  const shape = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    48,
  );
  const bowl = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({ color: "#fffdf8", roughness: 0.23 }),
  );
  bowl.scale.z = 1.63;
  bowl.position.set(x, y, z);
  bowl.castShadow = bowl.receiveShadow = true;
  const waste = new T.Mesh(
    new T.CylinderGeometry(0.026, 0.026, 0.006, 24),
    new T.MeshStandardMaterial({ color: "#899390", roughness: 0.2 }),
  );
  waste.position.set(x, y + 0.024, z);
  parent.add(bowl, waste);
}
