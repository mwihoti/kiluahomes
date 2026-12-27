import * as T from "three";
import type { Finish } from "./surfaces";

// A folded blade with a shaded root, used for both grass and broad-leaf plants.
function blade() {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.5, 0.56, 0.16, 0, 0.5, 0.11, 0.5, 0.56, 0.16, 0, 0.88, 0.78],
      3,
    ),
  );
  geometry.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      [
        0.23, 0.23, 0.23, 0.92, 0.92, 0.92, 0.69, 0.69, 0.69, 1, 1, 1, 1.25,
        1.25, 1.25,
      ],
      3,
    ),
  );
  geometry.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  geometry.computeVertexNormals();
  return geometry;
}

// Merge static plant parts once. Thousands of tiny instances are expensive
// on mobile drivers and software WebGL, including in the shadow pass.
function cluster(part: T.BufferGeometry, mat: T.MeshLambertMaterial) {
  const { position, uv, color } = part.attributes;
  const points: number[] = [],
    colours: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  const v = new T.Vector3();
  function add(matrix: T.Matrix4, tint: T.Color) {
    const first = points.length / 3;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      points.push(v.x, v.y, v.z);
      const shade = color ? color.getX(i) : 1;
      colours.push(tint.r * shade, tint.g * shade, tint.b * shade);
      if (uv) coords.push(uv.getX(i), uv.getY(i));
    }
    if (part.index) for (const i of part.index.array) indices.push(first + i);
  }
  function build(scene: T.Scene, cast = false) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
    if (coords.length)
      geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
    if (indices.length) geo.setIndex(indices);
    geo.computeVertexNormals();
    mat.vertexColors = true;
    const mesh = new T.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    mesh.raycast = () => {};
    scene.add(mesh);
  }
  return { add, build };
}

export function planting(scene: T.Scene, finish: Finish, random: () => number) {
  const leaf = new T.PlaneGeometry(1, 1, 2, 1);
  const { position, uv } = leaf.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i),
      uv.getY(i),
      0.22 * Math.abs(position.getX(i)) - 0.24 * uv.getY(i) ** 2,
    );
    // Individual leaf from the lower left of the shrub atlas.
    uv.setXY(i, 0.2 + uv.getX(i) * 0.274, 0.214 + uv.getY(i) * 0.383);
  }
  leaf.computeVertexNormals();
  const foliage = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.42,
    emissive: "#1d3914",
  });
  finish(foliage, "shrub", 1, 1, 3.25);
  const leaves = cluster(leaf, foliage);
  const spikes = cluster(
    blade(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  const twigs = cluster(
    new T.CylinderGeometry(0.008, 0.018, 1, 4, 1, true).translate(0, 0.5, 0),
    new T.MeshLambertMaterial(),
  );
  const flowers = cluster(
    new T.OctahedronGeometry(1),
    new T.MeshLambertMaterial(),
  );
  const dummy = new T.Object3D();
  function place(
    batch: ReturnType<typeof cluster>,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch: number,
    yaw: number,
    colour: T.Color,
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(pitch, yaw, random() - 0.5, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batch.add(dummy.matrix, colour);
  }
  function shrub(x: number, z: number, height: number, bloom: boolean) {
    const radius = 0.38 + height * 0.235;
    const base = new T.Color("#80ab57").lerp(new T.Color("#3a712d"), random());
    const accent = new T.Color(random() > 0.48 ? "#ed3865" : "#cf1873");
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      place(
        twigs,
        x,
        0,
        z,
        1,
        height * (0.78 + 0.18 * Math.sin(a)),
        1,
        0.32,
        a,
        new T.Color("#584b27"),
      );
    }
    const count = Math.round(64 + height * 53);
    for (let i = 0; i < count; i++) {
      const a = random() * 6.283,
        t = random();
      const r = radius * Math.sqrt(1 - t * t) * (0.54 + 0.52 * random());
      const y = t * height,
        dx = x + Math.sin(a) * r,
        dz = z + Math.cos(a) * r;
      const size = 0.207 + 0.22 * random();
      place(
        leaves,
        dx,
        y,
        dz,
        size * 0.72,
        size,
        size,
        1.85 - 1.45 * t + random() * 0.68,
        a,
        base.clone().multiplyScalar((0.64 + t * 1.62) * (0.6 + random())),
      );
      if (bloom && t > 0.53 && random() < 0.12) {
        for (let j = 0; j < 5; j++) {
          place(
            flowers,
            dx + 0.14 * Math.sin(j),
            y + 0.12 + 0.15 * random(),
            dz + 0.14 * Math.cos(j),
            0.07,
            0.055,
            0.064,
            a,
            j,
            accent.clone().multiplyScalar(0.66 + random() * 1.2),
          );
        }
      }
    }
  }
  function tuft(x: number, z: number, h: number, wide = false) {
    const c = new T.Color(wide ? "#598741" : "#a6aa49");
    for (let j = 0; j < (wide ? 24 : 9); j++) {
      const length = h * (0.54 + 0.55 * random());
      place(
        spikes,
        x,
        0.002,
        z,
        length * (wide ? 0.18 : 0.074),
        length,
        length,
        random() * (wide ? 0.97 : 0.68),
        j * 2.4,
        c.clone().multiplyScalar(0.44 + random()),
      );
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      shrub(side * (4.06 + i * 0.57), 9.78, 1.26 + random() * 0.84, true);
      shrub(
        side * (4.38 + i * 0.61),
        11.26,
        0.43 + 0.47 * random(),
        i % 4 === 1,
      );
      tuft(side * (3.85 + i * 0.6), 11.87, 0.29 + 0.46 * random(), true);
    }
    for (let i = 0; i < 9; i++) {
      tuft(
        side * (3.91 + random() * 0.2),
        4.9 + i * 0.56,
        0.45 + 0.42 * random(),
        true,
      );
    }
    for (let i = 0; i < 22; i++) {
      shrub(
        side * (8.48 + random() * 0.75),
        -11.6 + i * 0.98,
        0.86 + random() * 1.46,
        i % 6 === 0,
      );
      tuft(
        side * (7.9 + random() * 0.34),
        -11.6 + i * 0.98,
        0.78 * random() + 0.38,
        true,
      );
    }
    for (let i = 0; i < 9; i++)
      shrub(
        side * (0.48 + i * 0.88),
        -19.7 - random(),
        0.84 + 1.38 * random(),
        i % 5 === 0,
      );
    for (let i = 0; i < 290; i++) {
      const x = side * (3.36 + random() ** 2 * 11.5),
        z = 10.98 + random() * 6.52;
      tuft(x, z, 0.06 + 0.24 * random());
    }
  }
  // Broken clumps of broad-leaf plants under the palms, clear of the road.
  for (let i = 0; i < 96; i++) {
    const angle = i * 2.4,
      radius = 20 + random() * 17;
    const x = radius * Math.sin(angle),
      z = radius * Math.cos(angle);
    if (
      (z > 14 && (z < 29 || Math.abs(x) < 7)) ||
      (z < -14 && Math.abs(x) < 10)
    )
      continue;
    for (let j = 0; j < 4; j++) {
      tuft(x + 3 * random(), z + 3 * random(), 1.06 + random() * 2.07, true);
    }
  }
  // A planted privacy strip between the open laundry bays and the pool deck.
  for (let i = 0; i < 9; i++)
    shrub(0.6 + i * 0.63, -11.13, 1.5 + 0.86 * random(), false);
  leaves.build(scene, true);
  flowers.build(scene);
  twigs.build(scene);
  spikes.build(scene);
}
