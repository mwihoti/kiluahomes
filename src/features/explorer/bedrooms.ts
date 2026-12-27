import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { upholstery } from "./upholstery";
import { ensuites } from "./ensuites";
export type Box = (
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rx?: number,
  ry?: number,
  rz?: number,
) => void;
export type Soft = (
  colour: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  angle?: number,
) => void;
type Disc = (
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  top?: number,
) => void;
export function bedrooms(rooms: T.Group, box: Box, disc: Disc) {
  const plaster = "#fffaf0",
    oak = "#995836",
    trim = "#794631",
    cream = "#fbf2de";
  // A clear corridor beside the stairwell serves both west bedrooms.
  function partition(
    x: number,
    z: number,
    alongZ: boolean,
    length: number,
    door: number,
  ) {
    const piece = (
      colour: string,
      u: number,
      y: number,
      w: number,
      h: number,
      d: number,
    ) => {
      box(
        colour,
        x + (alongZ ? 0 : u),
        y,
        z + (alongZ ? u : 0),
        alongZ ? d : w,
        h,
        alongZ ? w : d,
      );
    };
    const left = door - 0.58,
      right = door + 0.58;
    piece(plaster, (left - length / 2) / 2, 6.11, left + length / 2, 3.3, 0.14);
    piece(
      plaster,
      (right + length / 2) / 2,
      6.11,
      length / 2 - right,
      3.3,
      0.14,
    );
    piece(plaster, door, 7.44, 1.16, 0.64, 0.14);
    for (const u of [left, right]) piece(trim, u, 5.79, 0.075, 2.68, 0.205);
    piece(trim, door, 7.11, 1.23, 0.08, 0.205);
  }
  partition(3.84, 0.39, false, 3.12, -0.81);
  partition(-2.04, -1.86, true, 4.49, 1.37);
  partition(-3, -4.1, false, 4.99, 1.68);
  box(plaster, -3.74, 6.11, 0.39, 3.44, 3.3, 0.14);
  // Enclose the stair on the bedroom side and leave daylight above the half landing.
  box(plaster, 2.29, 6.11, -1.83, 0.18, 3.3, 4.54);
  box(plaster, 0.85, 4.02, -4.05, 2.7, 3.04, 0.16);
  box(oak, 0.85, 5.55, -4.05, 2.7, 0.07, 0.19);

  const fabrics = new Map<string, T.MeshStandardMaterial>();
  function soft(
    colour: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    if (!fabrics.has(colour))
      fabrics.set(
        colour,
        new T.MeshStandardMaterial({ color: colour, roughness: 0.94 }),
      );
    const obj = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.075),
      fabrics.get(colour),
    );
    obj.position.set(x, y, z);
    obj.rotation.x = angle;
    obj.castShadow = obj.receiveShadow = true;
    rooms.add(obj);
  }
  const cushion = upholstery(rooms);
  const updateDoors = ensuites(rooms, box, soft);
  // Rotate the beds towards the wardrobes to leave a clear cross passage.
  function bed(
    cx: number,
    back: number,
    sign: number,
    width: number,
    accent: string,
  ) {
    const z = (d: number) => back + sign * d;
    const twin = width < 1.2;
    box(oak, cx, 5.12, z(0.092), width + 0.19, 1.31, 0.15);
    for (let j = -5; j <= 5; j++)
      box("#bc8859", cx + (j * width) / 11, 5.21, z(0.176), 0.053, 1.11, 0.043);
    box(trim, cx, 4.65, z(1.16), width + 0.06, 0.26, 2.14);
    cushion(cream, cx, 4.91, z(1.16), width, 0.31, 2.07);
    cushion("#fff9ec", cx, 5.08, z(1.38), width + 0.08, 0.17, 1.68);
    // Turned-back top sheet, piped edge and a runner falling over each side.
    cushion("#f6f1e6", cx, 5.171, z(0.98), width + 0.094, 0.071, 0.266);
    cushion("#e6dcc7", cx, 5.147, z(1.11), width + 0.084, 0.025, 0.033);
    for (const side of [-1, 1]) {
      const edge = cx + side * (width / 2 + 0.04);
      cushion("#fff9ec", edge, 4.967, z(1.4), 0.046, 0.32, 1.58);
      cushion(accent, edge + side * 0.024, 5.018, z(1.86), 0.04, 0.316, 0.54);
      for (const trim of [-0.182, -0.14, 0.14, 0.182])
        box(
          "#e4d7bb",
          edge + side * 0.045,
          5.018,
          z(1.86 + trim),
          0.003,
          0.308,
          0.014,
        );
    }
    cushion(accent, cx, 5.17, z(1.86), width + 0.13, 0.075, 0.55);
    for (const offset of [-0.182, -0.14, 0.14, 0.182])
      box("#e4d7bb", cx, 5.21, z(1.86 + offset), width + 0.05, 0.006, 0.014);
    for (const j of twin ? [0] : [-1, 1]) {
      cushion(
        "#f9e9ce",
        cx + j * width * 0.245,
        5.21,
        z(0.43),
        width * (twin ? 0.79 : 0.46),
        0.26,
        0.47,
        sign * 0.3,
        0,
        0,
        true,
      );
      cushion(
        accent,
        cx + j * width * 0.19,
        5.29,
        z(0.72),
        0.47,
        0.42,
        0.235,
        sign * 0.3,
        0,
        0,
        true,
      );
    }
    if (!twin)
      for (const d of [-1, 1]) {
        const x = cx + d * (width / 2 + 0.39);
        box(oak, x, 4.75, z(0.41), 0.54, 0.52, 0.56);
        box("#c68f60", x, 4.86, z(0.697), 0.51, 0.21, 0.025);
        box("#634534", x, 4.88, z(0.72), 0.14, 0.025, 0.038);
        box("#c68f60", x, 4.629, z(0.697), 0.51, 0.21, 0.025);
        box("#634534", x, 4.655, z(0.72), 0.14, 0.025, 0.038);
        box(trim, x, 5.024, z(0.41), 0.57, 0.035, 0.582);
        disc("#bf8751", x, 5.05, z(0.39), 0.12, 0.06);
        disc("#a97d52", x, 5.22, z(0.39), 0.024, 0.36);
        disc("#ffe5b3", x, 5.44, z(0.39), 0.192, 0.27, 0.135);
        disc("#bf8751", x, 5.308, z(0.39), 0.193, 0.008);
        disc("#bf8751", x, 5.576, z(0.39), 0.136, 0.008);
      }
  }
  bed(3.08, -4.01, 1, 1, "#467f85");
  bed(4.61, -4.01, 1, 1, "#467f85");
  bed(-3.72, -4.01, 1, 1.56, "#b76648");
  bed(-3.66, -4.18, -1, 1.9, "#567f71");
  for (const [x, z, w, d] of [
    [3.88, -2.61, 2.72, 2.46],
    [-3.74, -2.61, 2.76, 2.46],
    [-3.66, -5.6, 3, 2.58],
  ]) {
    box("#cfad82", x, 4.476, z, w, 0.02, d);
    for (const s of [-1, 1])
      for (const gap of [0.08, 0.15])
        box("#8f6850", x + s * (w / 2 - gap), 4.489, z, 0.023, 0.007, d);
    disc("#ac895c", x, 7.74, z, 0.19, 0.03);
    disc("#fff6db", x, 7.71, z, 0.15, 0.04);
  }
  for (const z of [-4.002, -4.196]) {
    const direction = z < -4.1 ? -1 : 1;
    for (const x of [-4.15, -3.27]) {
      box(trim, x, 6.43, z, 0.71, 1.06, 0.048);
      box(cream, x, 6.43, z + 0.032 * direction, 0.65, 1, 0.028);
      for (let i = 0; i < 21; i++) {
        const u = i / 20 - 0.5;
        box(
          i % 2 ? "#b76e4d" : "#c3825e",
          x + u * 0.49,
          6.42 + 0.1 * Math.sin(4 * u + x),
          z + 0.051 * direction,
          0.021,
          0.76 * Math.sqrt(1 - 4 * u * u) + 0.015,
          0.012,
        );
      }
    }
  }
  // Floor-length linen curtains flank the large garden opening.
  for (const side of [-1, 1])
    for (let j = 0; j < 6; j++) {
      disc(
        j % 2 ? "#e3d6ba" : "#f6edd7",
        -3.76 + side * (1.01 + 0.076 * j),
        5.96,
        -8.08 + 0.04 * Math.cos(Math.PI * j),
        0.068,
        2.91,
        0.054,
      );
    }
  // The main suite has a return wall. The smaller rooms use the wall beside the entry.
  function wardrobe(cx: number, cz: number, width: number, alongZ = false) {
    const panel = (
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
        cx + (alongZ ? -v : u),
        y,
        cz + (alongZ ? u : -v),
        alongZ ? d : w,
        h,
        alongZ ? w : d,
      );
    panel(trim, 0, 5.85, 0, width, 2.76, 0.55);
    for (let i = 0; i < 4; i++) {
      const w = width / 4,
        u = (i - 1.5) * w;
      panel(
        i % 2 ? "#b67e52" : "#be865b",
        u,
        5.67,
        0.284,
        w - 0.014,
        2.29,
        0.036,
      );
      panel("#bc895e", u, 7.018, 0.284, w - 0.014, 0.38, 0.036);
      for (const s of [-1, 1])
        panel(
          "#c69469",
          u + s * (w / 2 - 0.038),
          5.67,
          0.312,
          0.032,
          2.22,
          0.018,
        );
      for (const edge of [-1, 1]) {
        panel("#c69469", u, 5.67 + edge * 1.095, 0.312, w - 0.102, 0.03, 0.018);
        panel(
          "#553c28",
          u + (i % 2 ? -1 : 1) * (w / 2 - 0.078),
          5.73 + edge * 0.27,
          0.339,
          0.027,
          0.028,
          0.077,
        );
      }
      panel(
        "#553c28",
        u + (i % 2 ? -1 : 1) * (w / 2 - 0.078),
        5.73,
        0.381,
        0.026,
        0.6,
        0.025,
      );
    }
  }
  wardrobe(4.474, 0.028, 1.54);
  wardrobe(-4.245, 0.028, 1.93);
  wardrobe(-0.97, -7.09, 1.86, true);
  return updateDoors;
}
