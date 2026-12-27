import { mixer } from "./plumbing";
import * as T from "three";
import { finishFor } from "./finishes";
import { upholstery } from "./upholstery";
import { bedrooms } from "./bedrooms";

// Tile joints are drawn in world units, including where a slab is divided by a stair opening.
function tileMaterial(clay: boolean) {
  const n = 512,
    data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x % 64,
        v = y % 64,
        k = (x + y * n) * 4;
      const sample = Math.sin(
        Math.floor(x / 64) * 732 + Math.floor(y / 64) * 31,
      );
      const shade =
        (clay ? 10 : 3) * sample +
        Math.sin(x * 7 + y * 391) * (clay ? 5 : 2.1) +
        Math.sin(x * 0.082 + Math.sin(y * 0.053) * 1.3) *
          Math.cos(y * 0.097 + x * 0.023) *
          (clay ? 7 : 2.3) +
        (u === 1 || v === 1 ? 6 : 0);
      const grout = u < 1 || v < 1;
      const color = clay
        ? grout
          ? [130, 99, 83]
          : [172, 117, 92]
        : grout
          ? [135, 132, 124]
          : [224, 220, 211];
      for (let c = 0; c < 3; c++) data[k + c] = color[c] + shade;
      data[k + 3] = 255;
    }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({ map, roughness: clay ? 0.77 : 0.36 });
}
export function interior(scene: T.Scene) {
  const rooms = new T.Group();
  rooms.name = "Villa interior";
  scene.add(rooms);
  const white = "#fffaf0",
    wood = "#9b603b",
    dark = "#493a2e",
    tile = "#e6e2d6",
    iron = "#393d37";
  const ceramic = tileMaterial(false),
    clay = tileMaterial(true);
  function floor(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    terrace = false,
  ) {
    const geometry = new T.PlaneGeometry(x1 - x0, z1 - z0);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate((x1 + x0) / 2, y + 0.004, (z0 + z1) / 2);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      uv.setXY(
        i,
        terrace ? x / 3.2 : (x + z) / 6.8,
        terrace ? z / 3.2 : (z - x) / 6.8,
      );
    }
    const plane = new T.Mesh(geometry, terrace ? clay : ceramic);
    plane.receiveShadow = true;
    rooms.add(plane);
  }
  floor(-5.4, 5.4, -8.31, 4.14, 0.55);
  floor(-0.2, 5.35, -9.97, -8.31, 0.55);
  floor(-5.41, 5.42, 0.48, 2.14, 4.46);
  floor(-5.41, 5.42, 2.14, 4.17, 4.46, true);
  floor(-5.41, -0.49, -8.31, 0.48, 4.46);
  floor(2.2, 5.42, -4.11, 0.48, 4.46);
  floor(-0.49, 2.2, -4.11, -3.96, 4.46);
  floor(-0.49, 5.41, -8.4, -4.11, 4.46, true);
  floor(-0.49, 2.2, -3.96, -2.55, 2.505);
  floor(-5.61, 5.61, -4.36, 2.42, 8.18, true);
  floor(-5.61, -0.38, -8.52, -4.36, 8.18, true);
  const batches = new Map<string, { matrix: T.Matrix4; color: T.Color }[]>();
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
    m.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    const finish = finishFor(color);
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish)!.push({
      matrix: m,
      color: new T.Color(finish === "plaster" ? "#fbfbfb" : color),
    });
  }
  // Stair flights rise from the centre of the living room to the covered passage.
  function flight(
    x: number,
    z: number,
    run: number,
    base: number,
    rise: number,
    count: number,
    width: number,
  ) {
    for (let i = 0; i < count; i++) {
      const h = (rise * (i + 1)) / count,
        mid = z + (run * (i + 0.5)) / count,
        depth = Math.abs(run) / count;
      box("#c4bbab", x, base + h / 2, mid, width, h, depth);
      box(tile, x, base + h - 0.014, mid, width, 0.03, depth + 0.024);
      box(
        "#a7a296",
        x,
        base + h - 0.04,
        mid - (Math.sign(run) * depth) / 2,
        width,
        0.018,
        0.012,
      );
      for (const dx of [-0.21, 0.21])
        box("#aaa496", x + dx, base + h + 0.003, mid, 0.009, 0.003, depth);
    }
  }
  flight(0.15, 0.48, -3.03, 0.55, 1.955, 11, 1.28);
  flight(1.55, -2.55, 3.03, 2.505, 1.955, 11, 1.3);

  box(white, 1.55, 1.525, -1.035, 1.3, 1.96, 3.03);
  for (let i = 0; i < 14; i++)
    box(
      i % 2 ? "#91583a" : "#ab734b",
      0.938 + i * 0.094,
      1.53,
      0.511,
      0.086,
      1.93,
      0.044,
    );
  box(iron, 1.59, 1.56, 0.56, 0.025, 0.39, 0.055);
  box(white, 0.86, 1.48, -3.26, 2.7, 2.04, 1.42);
  box(white, -0.575, 3.01, -1.72, 0.17, 4.94, 4.47);
  box(white, 2.29, 3.01, -1.72, 0.18, 4.94, 4.47);
  box(white, 0.85, 2.87, -1.03, 0.115, 4.65, 3.03);
  const updateDoors = bedrooms(rooms, box, disc);
  box(wood, -0.575, 5.505, -1.73, 0.2, 0.06, 4.49);
  box(wood, 0.85, 5.21, -1.03, 0.15, 0.055, 3.03);
  box(white, 0.14, 4.98, 0.46, 1.39, 1.04, 0.14);
  box(wood, 0.14, 5.52, 0.46, 1.42, 0.052, 0.17);
  // Continuous timber handrails on the outer stair walls.
  for (const [x, y, z, run, rise] of [
    [-0.39, 2.53, -1.035, 3.03, 1.955],
    [2.1, 4.48, -1.035, -3.03, 1.955],
  ]) {
    box(
      wood,
      x,
      y,
      z,
      0.065,
      0.072,
      Math.hypot(rise, run),
      Math.atan(rise / run),
    );
  }
  // Black window reveals, deep sills and mullions framing the garden.
  for (const item of scene.children) {
    if (item.name !== "exterior glazing") continue;
    const { x, y, z } = item.position;
    const [w, h] = item.children[0].scale.toArray();
    const across = Math.abs(Math.sin(item.rotation.y)) > 0.5;
    const strip = (
      c: string,
      u: number,
      v: number,
      a: number,
      b: number,
      d: number,
    ) =>
      box(
        c,
        x + (across ? 0 : u),
        y + v,
        z + (across ? u : 0),
        across ? d : a,
        b,
        across ? a : d,
      );
    for (const u of [-w / 2, 0, w / 2]) strip(iron, u, 0, 0.048, h, 0.1);
    for (const v of [-h / 2, h / 2]) strip(iron, 0, v, w, 0.055, 0.1);
    strip("#f3e9d6", 0, -h / 2, w + 0.09, 0.07, 0.57);
  }
  for (const side of [-1, 1]) {
    box("#bbae97", side * 5.31, 0.61, -2.1, 0.045, 0.12, 12.1);

    box("#bbae97", side * 3.46, 0.61, 3.9, 3.78, 0.12, 0.045);
  }
  // A light oak kitchen beneath two adjoining corner windows.
  for (let j = 0; j < 2; j++) {
    const side = j === 1;
    const unit = (
      c: string,
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
    ) =>
      box(
        c,
        side ? 4.94 + v : 3.54 + u,
        y,
        side ? -5.64 + u : -7.87 + v,
        side ? d : w,
        h,
        side ? w : d,
      );
    const length = side ? 4.02 : 2.28;
    unit(dark, 0, 0.64, 0, length, 0.16, 0.58);
    unit("#836042", 0, side ? 1.04 : 0.95, 0, length, side ? 0.72 : 0.54, 0.64);
    if (side) unit("#eee5d4", 0, 1.456, 0, length + 0.04, 0.106, 0.77);
    else {
      // Separate counter strips leave a real opening into the stainless bowl.
      for (const [u, v, w, d] of [
        [-0.705, 0, 0.91, 0.77],
        [0.855, 0, 0.61, 0.77],
        [0.15, -0.28, 0.8, 0.21],
        [0.15, 0.31, 0.8, 0.15],
      ])
        unit("#eee5d4", u, 1.456, v, w, 0.106, d);
    }
    const count = side ? 7 : 4;
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) / count - 0.5) * length;
      unit(
        i % 2 === 0 ? "#bc885c" : "#b98155",
        u,
        1.055,
        side ? -0.32 : 0.32,
        length / count - 0.014,
        0.698,
        0.036,
      );
      unit(iron, u, 1.31, side ? -0.35 : 0.35, 0.18, 0.026, 0.035);
    }
  }
  for (const side of [-1, 1]) {
    box("#868d87", 3.69 + side * 0.396, 1.425, -7.84, 0.014, 0.184, 0.407);
    box("#868d87", 3.69, 1.425, -7.84 + side * 0.2, 0.804, 0.184, 0.014);
    box("#b8bfbe", 3.69 + side * 0.408, 1.514, -7.84, 0.034, 0.012, 0.443);
    box("#b8bfbe", 3.69, 1.514, -7.84 + side * 0.211, 0.79, 0.012, 0.021);
  }
  box("#697575", 3.69, 1.332, -7.84, 0.8, 0.021, 0.41);
  disc("#384541", 3.69, 1.344, -7.84, 0.052, 0.004);
  mixer(rooms, 3.69, 1.51, -8.11);
  for (let i = 0; i < 6; i++)
    box("#c4bbab", 2.72 + 0.081 * i, 1.51, -7.84, 0.013, 0.003, 0.41);
  box(iron, 4.908, 1.523, -4.89, 0.52, 0.022, 0.84);
  for (const z of [-5.1, -4.68])
    for (const x of [4.79, 5.03]) disc("#6d7165", x, 1.538, z, 0.094, 0.008);
  box("#d5c4ac", 4.29, 0.99, -2.44, 2, 0.9, 0.75);
  box("#eee9df", 4.29, 1.48, -2.44, 2.14, 0.09, 0.86);
  // Dining area beyond the lounge, looking out through the rear picture window.
  box(wood, -3.35, 1.33, -6.3, 1.1, 0.1, 2.59);
  for (const side of [-1, 1]) {
    box(dark, -3.35, 0.94, -6.3 + side * 0.91, 0.76, 0.77, 0.11);
    for (let j = -1; j <= 1; j++) {
      const z = -6.3 + j * 0.79;
      box(wood, -3.35 + side * 0.95, 1.01, z, 0.53, 0.13, 0.52);
      box("#c89f70", -3.35 + side * 1.19, 1.24, z, 0.09, 0.61, 0.54);
      for (const dx of [-0.19, 0.19])
        for (const dz of [-0.19, 0.19])
          box(dark, -3.35 + side * 0.95 + dx, 0.75, z + dz, 0.05, 0.46, 0.05);
    }
  }
  // Low seating leaves a clear line from the threshold to the stairs.
  box("#bdab88", -3.18, 0.568, -0.67, 3.67, 0.022, 3.88);
  for (const x of [-4.89, -1.47])
    box("#886643", x, 0.582, -0.67, 0.04, 0.008, 3.8);
  const cushion = upholstery(rooms);
  for (const z of [-2.13, 0.93]) {
    for (const x of [-4.9, -4.16]) box(dark, x, 0.644, z, 0.075, 0.138, 0.075);
    cushion("#e6d6bc", -4.52, 1.003, z, 1.05, 0.615, 0.165);
  }
  box(wood, -4.54, 0.762, -0.6, 1.04, 0.139, 3.21);
  cushion("#e6d6bc", -4.88, 1.07, -0.6, 0.29, 0.82, 3.13);
  for (let i = -1; i <= 1; i++) {
    cushion("#f4e8d3", -4.434, 0.96, -0.6 + i * 0.966, 0.84, 0.25, 0.961);
    cushion(
      "#f2e5d0",
      -4.705,
      1.315,
      -0.6 + i * 0.99,
      0.32,
      0.64,
      0.986,
      0,
      0,
      0.2,
      true,
    );
    if (i)
      cushion(
        i === 1 ? "#597762" : "#bc724e",
        -4.4,
        1.304,
        -0.6 + i * 1.11,
        0.28,
        0.48,
        0.56,
        0.16,
        0.09,
        0.25,
        true,
      );
  }
  disc("#825338", -2.97, 0.765, -0.58, 0.34, 0.38);
  disc(dark, -2.97, 0.94, -0.58, 0.685, 0.039);
  disc("#b17b52", -2.97, 0.977, -0.58, 0.72, 0.061);
  disc("#b17b52", -2.97, 1.01, -0.58, 0.72, 0.009, 0.707);
  disc("#996641", -3.25, 1.02, -0.41, 0.157, 0.013);
  disc("#fffdf8", -3.25, 1.077, -0.41, 0.066, 0.107, 0.079);
  disc("#493a2e", -3.25, 1.131, -0.41, 0.071, 0.002);
  const handle = new T.Mesh(
    new T.TorusGeometry(0.037, 0.008, 8, 20),
    new T.MeshStandardMaterial({ color: "#fffdf8" }),
  );
  handle.position.set(-3.172, 1.082, -0.41);
  rooms.add(handle);
  box("#e1d4b9", -2.72, 1.04, -0.73, 0.39, 0.063, 0.27, 0, 0.3);
  box("#526859", -2.7, 1.087, -0.72, 0.36, 0.04, 0.26, 0, 0.19);
  // A slatted timber screen beside the lounge.
  for (let i = 0; i < 20; i++)
    box(
      i % 2 ? "#96603c" : "#a06a46",
      -0.701,
      2.28,
      -1.98 + i * 0.115,
      0.076,
      3.4,
      0.074,
    );
  function disc(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
  ) {
    const shape = new T.CylinderGeometry(top, r, h, 28);
    const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color: c }));
    mesh.position.set(x, y, z);
    if (c === "#b17b52") mesh.material.name = "timber";
    mesh.castShadow = mesh.receiveShadow = true;
    rooms.add(mesh);
  }
  function pot(x: number, y: number, z: number, size: number) {
    disc(
      "#bc7751",
      x,
      y + 0.29 * size,
      z,
      0.22 * size,
      0.58 * size,
      0.32 * size,
    );
    disc("#a76645", x, y + 0.55 * size, z, 0.329 * size, 0.052 * size);
    disc("#4e402e", x, y + 0.576 * size, z, 0.296 * size, 0.021 * size);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4;
      const mesh = new T.Mesh(blade, foliage[i % 3]);
      mesh.position.set(
        x + size * 0.21 * Math.sin(angle),
        y + (0.93 + 0.16 * Math.cos(i * 8)) * size,
        z + size * 0.21 * Math.cos(angle),
      );
      mesh.rotation.set(0.35 + i * 0.048, angle, 0, "YXZ");
      mesh.scale.set(
        0.127 * size,
        (0.42 + 0.13 * Math.sin(i)) * size,
        0.031 * size,
      );
      mesh.castShadow = true;
      rooms.add(mesh);
    }
  }
  const blade = new T.PlaneGeometry(2, 2, 6, 12);
  const vertices = blade.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i),
      v = vertices.getY(i);
    vertices.setXYZ(
      i,
      u * (1 - v * v),
      v,
      1.8 * Math.abs(u) * (1 - v * v) + 2.3 * v * v,
    );
  }
  blade.computeVertexNormals();
  const foliage = ["#335738", "#688741", "#507547"].map(
    (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
  );
  pot(-4.59, 0.56, -3.24, 1.27);
  pot(-1.38, 0.56, -3.26, 1);
  pot(4.88, 1.5, -7.36, 0.55);
  pot(-3.35, 1.39, -6.3, 0.42);
  pot(4.92, 4.47, -7.84, 1.18);
  pot(0.05, 4.47, -7.9, 0.83);
  pot(4.97, 4.47, 3.54, 0.92);
  pot(-4.93, 4.47, 3.54, 0.92);

  pot(-1.95, 8.19, 0.94, 1.18);
  pot(4.94, 8.19, 1.71, 1.33);
  for (const x of [-3.28, 3.78]) {
    for (const z of [-6.2, -2.8, 0.2, 2.76]) {
      disc("#b29462", x, 3.975, z, 0.104, 0.035);
      disc("#fff8de", x, 3.95, z, 0.08, 0.023);
    }
  }
  // Terrace bench, timber seat and cushions.
  box("#fcf1de", 5.02, 8.42, -1.43, 0.78, 0.46, 4);
  for (let i = 0; i < 6; i++)
    box("#a76c45", 4.69 + i * 0.127, 8.68, -1.43, 0.115, 0.069, 4.04);
  for (let i = -1; i < 2; i++)
    cushion("#efdebb", 4.98, 8.786, -1.43 + i * 1.27, 0.73, 0.149, 1.224);
  for (const [name, batch] of batches) {
    const material = new T.MeshStandardMaterial();
    material.name = name;
    const solids = new T.InstancedMesh(
      new T.BoxGeometry(),
      material,
      batch.length,
    );
    batch.forEach(({ matrix, color }, i) => {
      solids.setMatrixAt(i, matrix);
      solids.setColorAt(i, color);
    });
    solids.castShadow = solids.receiveShadow = true;
    rooms.add(solids);
  }
  for (const [x, y, z, power] of [
    [-2.6, 3.48, 0.24, 15],
    [3.7, 3.43, -5.38, 19],
    [0.7, 5.52, -2.59, 8],
    [-1.6, 7, 1.4, 8],
    [-3.4, 7.19, -6.22, 10],
    [-3.74, 7.19, -1.66, 8],
    [3.66, 7.19, -2.06, 9],
    [2.8, 3.03, -9.13, 2.1],
  ]) {
    const luminaire = new T.PointLight("#fffaf1", power * 0.76, 6);
    luminaire.position.set(x, y, z);
    rooms.add(luminaire);
  }
  return Object.assign(rooms, { updateDoors });
}
