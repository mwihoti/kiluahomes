import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Give the centre of the cover some loft and gather the fabric towards its
// seams. The short axis can be vertical (seat), sideways (back) or fore/aft.
function filledCover(w: number, h: number, d: number) {
  const sizes = [w, h, d];
  const axis = sizes.indexOf(Math.min(...sizes));
  const a = (axis + 1) % 3,
    b = (axis + 2) % 3;
  const segments = sizes.map((size, i) =>
    i === axis ? 8 : Math.min(36, Math.ceil(size * 24) + 10),
  );
  const geo = new T.BoxGeometry(2, 2, 2, ...segments);
  const p = geo.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const u = v.getComponent(a),
      t = v.getComponent(b),
      z = v.getComponent(axis);
    const edge = Math.max(Math.abs(u), Math.abs(t));
    const loft = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - t ** 4)));
    const seam = (1 - Math.abs(z)) ** 3;
    const fold = Math.sin(21 * u + 3 * t) * Math.sin(15 * t + u) * edge ** 4;
    v.setComponent(
      axis,
      z * sizes[axis] * 0.5 * (0.34 + 0.71 * loft + 0.078 * fold),
    );
    v.setComponent(
      a,
      u * (sizes[a] * 0.5 - 0.022 * z * z - 0.026 * t * t + 0.006 * seam),
    );
    v.setComponent(
      b,
      t * (sizes[b] * 0.5 - 0.022 * z * z - 0.026 * u * u + 0.006 * seam),
    );
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function upholstery(group: T.Group) {
  const fabrics = new Map<string, T.MeshStandardMaterial>();
  function cushion(
    colour: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    loose = false,
  ) {
    if (!fabrics.has(colour)) {
      const material = new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.96,
      });
      material.name = "linen";
      fabrics.set(colour, material);
    }
    const mesh = new T.Mesh(
      loose ? filledCover(w, h, d) : new RoundedBoxGeometry(w, h, d, 3, 0.085),
      fabrics.get(colour),
    );
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  return cushion;
}
