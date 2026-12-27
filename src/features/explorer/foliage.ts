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
          "#include <map_fragment>",
          `#ifdef USE_MAP
            vec4 leaf = texture2D(map, vMapUv);
            // Transparent texels are black, so undo their share at the edge.
            leaf.rgb /= max(leaf.a, 0.12);
            diffuseColor *= leaf;
          #endif`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          // Waxy tropical leaves photograph greyer than a flat scan.
          diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),
            diffuseColor.rgb, .76);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          cards
            ? "vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;"
            : "#include <normal_fragment_begin>",
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          // Leaves see the sky even where the walls need little ambient light.
          float upward = .5 + .5*dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
          reflectedLight.indirectDiffuse = diffuseColor.rgb
            * mix(vec3(.42,.43,.28),vec3(.78,.88,.95),upward);
          #if NUM_DIR_LIGHTS > 0
            float through = clamp(.35 - .65*dot(normal,directLight.direction),0.,1.);
            reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color
              * vec3(1.05,1.12,.42) * through * glow * RECIPROCAL_PI;
          #endif`,
        );
  };
  return material;
}

// Merge static plant parts once. Thousands of tiny instances are expensive
// on mobile drivers and software WebGL, including in the shadow pass.
export function cluster(part: T.BufferGeometry) {
  const { position, uv, color, normal } = part.attributes;
  const points: number[] = [],
    normals: number[] = [],
    colours: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  const v = new T.Vector3(),
    n = new T.Vector3();
  const turn = new T.Matrix3();
  return {
    add(
      matrix: T.Matrix4,
      tint: T.Color,
      centre?: T.Vector3,
      cell: readonly [number, number] = [0, 0],
    ) {
      const first = points.length / 3;
      turn.getNormalMatrix(matrix);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        points.push(v.x, v.y, v.z);
        n.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
        if (centre) n.multiplyScalar(0.35).add(v.sub(centre).normalize());
        n.normalize();
        normals.push(n.x, n.y, n.z);
        const shade = color ? color.getX(i) : 1;
        colours.push(tint.r * shade, tint.g * shade, tint.b * shade);
        if (uv) coords.push(cell[0] + uv.getX(i) / 2, cell[1] + uv.getY(i) / 2);
      }
      if (part.index) for (const i of part.index.array) indices.push(first + i);
    },
    geometry() {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
      if (coords.length)
        geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
      if (indices.length) geo.setIndex(indices);
      return geo;
    },
  };
}

// The atlas has two open sprigs above two dense boughs.
export const sprigs = [
  [0, 0.5],
  [0.5, 0.5],
] as const;
export const boughs = [
  [0, 0],
  [0.5, 0],
] as const;

// A card growing from its stem and arching over at the tip.
export function card() {
  const leaf = new T.PlaneGeometry(1, 1, 2, 1);
  const { position } = leaf.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i) + 0.5;
    position.setXYZ(i, x, y, 0.3 * Math.abs(x) - 0.22 * y);
  }
  leaf.computeVertexNormals();
  return leaf;
}
