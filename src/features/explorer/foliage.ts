import * as T from "three";

// Leaves are photographed cut-outs. Neighbouring cards share the rounded
// normals of the whole plant, and light also passes through from behind.
export function leafMaterial(glow = 0.4, cards = true) {
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    ...(cards ? { alphaTest: 0.36, alphaToCoverage: true } : {}),
  });
  material.customProgramCacheKey = () => "leaf-" + cards;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.glow = { value: glow };
    shader.fragmentShader =
      "uniform float glow;\n" +
      shader.fragmentShader
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            float through = clamp(.35 - .65*dot(normal,directLight.direction),0.,1.);
            reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color
              * vec3(1.05,1.12,.42) * through * glow * RECIPROCAL_PI;
          #endif`,
        );
  };
  return material;
}
