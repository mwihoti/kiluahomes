import * as T from "three";

// Leaves are photographed cut-outs. Neighbouring cards share the rounded
// normals of the whole plant, and light also passes through from behind.
export function leafMaterial(glow = 0.4, cards = true) {
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    ...(cards ? { alphaTest: 0.36, alphaToCoverage: true } : {}),
  });
  return material;
}
