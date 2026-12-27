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

