import * as T from "three";
import type { Finish } from "./surfaces";

// Batch only like finishes together. Instance colours still vary from board
// to board and from one shower tile to the next.
const palette = new Map<string, string>();
for (const [material, colours] of Object.entries({
  plaster: "fff9ec fffaf0 f6f8f6 f0e6d5 efe4ce fcf1de",
  oak: "9b603b 995836 794631 91583a ab734b 836042 bc885c b98155 b78357 96603c a06a46 bc8859 b67e52 be865b bc895e c69469 8c603c aa7146 ab7249 c49368 c68f60 a76c45",
  timber: "834a2d 955636 b17b52 825338 493a2e c89f70",
  linen:
    "e6d6bc f4e8d3 f2e5d0 597762 bc724e efdebb fbf2de f9e9ce 467f85 b76648 567f71 e3d6ba f6edd7 4b8384 ad6c51 50786b",
  sisal: "bdab88 cfad82",
  stone: "eee5d4 eee9df e6e2d6 c4bbab f1ebe2 faf1de e5e0d5 f7f6ef f3e9d6",
  ceramic: "fffdf8 b2bbb6 879d9a",
  metal:
    "ae8557 e2c693 a97d52 bf8751 475454 868d87 98a7a9 393d37 553c28 434343",
  lamp: "ffe5b3 fff6db fff8de ffedce",
}))
  for (const c of colours.split(" ")) palette.set("#" + c, material);

export function finishFor(colour: string) {
  return palette.get(colour) ?? "matte";
}

// Alternating warp and weft, with a little unevenness in the spun thread.
function weave() {
  const n = 256,
    data = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const warp = ((x >> 3) + (y >> 3)) % 2;
      const u = warp ? x : y,
        v = warp ? y : x;
      const thread = Math.sin((((u % 8) + 0.5) * Math.PI) / 8);
      data[x + y * n] =
        140 +
        thread * 77 +
        17 * Math.sin(v * 1.5) +
        14 * Math.sin(73 * x + 13 * y);
    }
  const map = new T.DataTexture(data, n, n, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// A small occupancy volume follows the actual walls, stairs and furniture.
// Mip levels average the nearby solid fraction at successively larger radii.
// This keeps contact shading stable while orbiting without a screen-space pass.
export function villaFinishes(finish: Finish) {
  const width = 256,
    height = 160,
    depth = 256;
  const data = new Uint8Array(width * height * depth);
  const volume = new T.Data3DTexture(data, width, height, depth);
  volume.format = T.RedFormat;
  volume.minFilter = T.LinearMipmapNearestFilter;
  volume.magFilter = T.LinearFilter;
  volume.generateMipmaps = true;
  const fabric = weave();
  const materials = new Set<T.MeshStandardMaterial>();
  const matrix = new T.Matrix4(),
    bounds = new T.Box3();
  const origin = new T.Vector3(-8.5, -0.5, -11);
  const span = new T.Vector3(17, 10.625, 17);
  function fill(box: T.Box3) {
    const lo = box.min.sub(origin).multiplyScalar(width / span.x);
    const hi = box.max.sub(origin).multiplyScalar(width / span.x);
    const x0 = Math.max(0, Math.floor(lo.x)),
      x1 = Math.min(width, hi.x);
    for (
      let z = Math.max(0, Math.floor(lo.z));
      z < Math.min(depth, hi.z);
      z++
    ) {
      const dz = Math.min(1, hi.z - z, z + 1 - lo.z, hi.z - lo.z);
      for (
        let y = Math.max(0, Math.floor(lo.y));
        y < Math.min(height, hi.y);
        y++
      ) {
        const coverage =
          255 * dz * Math.min(1, hi.y - y, y + 1 - lo.y, hi.y - lo.y);
        let i = x0 + width * (y + height * z);
        for (let x = x0; x < x1; x++, i++)
          data[i] = Math.max(
            data[i],
            coverage * Math.min(1, hi.x - x, x + 1 - lo.x, hi.x - lo.x),
          );
      }
    }
  }
  function decorate(mat: T.MeshStandardMaterial) {
    if (materials.has(mat)) return;
    materials.add(mat);
    const kind = mat.name || finishFor("#" + mat.color.getHexString());
    const wood = kind === "oak" || kind === "timber";
    const masonry = kind === "plaster" || kind === "stone";
    const woven = kind === "linen" || kind === "sisal";
    if (wood) finish(mat, "teak");
    if (masonry) finish(mat, "lime");
    if (woven) mat.map = fabric;
    if (kind === "plaster") mat.color.set("#f7f7f5");
    if (kind === "lamp") {
      mat.emissive.copy(mat.color);
      mat.emissiveIntensity = 0.62;
    }
    if (kind === "metal") mat.metalness = 0.27;
    if (wood || woven || masonry || kind === "metal" || kind === "ceramic")
      mat.roughness = woven
        ? 0.96
        : wood
          ? 0.48
          : kind === "plaster"
            ? 0.91
            : kind === "stone"
              ? 0.35
              : 0.26;
    const project = wood || masonry || woven;
    mat.customProgramCacheKey = () => (project ? "villa-projected" : "villa");
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.solids = { value: volume };
      shader.uniforms.villaOrigin = { value: origin };
      shader.uniforms.villaSpan = { value: span };
      const varying = "varying vec3 housePosition, houseNormal;\n";
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        housePosition = (mvPosition.xyz * mat3(viewMatrix)) + cameraPosition;
        houseNormal = normalize(transformedNormal * mat3(viewMatrix));
      `,
        );
      shader.fragmentShader =
        varying +
        `
        uniform highp sampler3D solids;
        uniform vec3 villaOrigin, villaSpan;
      ` +
        shader.fragmentShader.replace(
          "#include <aomap_fragment>",
          `
        #include <aomap_fragment>
        vec3 p = (housePosition - villaOrigin)/villaSpan;
        vec3 stepUV = normalize(houseNormal) * 0.072/villaSpan;
        float enclosure = textureLod(solids,p+stepUV,0.).r * .91
          + textureLod(solids,p+2.*stepUV,1.).r * .77
          + textureLod(solids,p+4.*stepUV,2.).r * .73
          + textureLod(solids,p+8.*stepUV,3.).r * .91;
        float visibility = .09 + .91 * exp(-enclosure);
        reflectedLight.indirectDiffuse *= visibility;
        reflectedLight.directDiffuse *= mix(0.21,1.,visibility);
      `,
        );
      if (!project) return;
      // Use metres, not a single image stretched to the full extent of every
      // panel. Moving leaves use local coordinates so grain travels with them.
      const scale = kind === "sisal" ? 1.17 : kind === "linen" ? 2.85 : 0.69;
      const amount = kind === "stone" ? 1.15 : woven ? 1.75 : 0.65;
      // Neutralise the colour cast of the two reference textures while
      // preserving the furniture palette and the grain's tonal variation.
      shader.uniforms.patternScale = {
        value: wood ? new T.Vector2(0.63, 1.32) : new T.Vector2(scale, scale),
      };
      shader.uniforms.patternTint = {
        value: wood
          ? new T.Vector3(2.33, 4.5, 9.9).multiplyScalar(0.76)
          : new T.Vector3().setScalar(amount),
      };
      shader.uniforms.patternBase = {
        value: wood ? 0.24 : 1 - amount * (woven ? 0.74 : 0.625),
      };
      shader.uniforms.verticalGrain = { value: kind === "oak" };
      shader.uniforms.localPattern = { value: !!mat.userData.moving };
      shader.uniforms.fabric = { value: woven };
      shader.fragmentShader =
        `
        uniform vec2 patternScale;
        uniform vec3 patternTint;
        uniform float patternBase;
        uniform bool verticalGrain, localPattern, fabric;
      ` +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        #ifdef USE_MAP
          vec3 axis=abs(houseNormal);
          vec2 st = axis.y>max(axis.x,axis.z) ? housePosition.xz :
            (axis.x>axis.z ? housePosition.zy : housePosition.xy);
          if(localPattern) st=vMapUv*(verticalGrain?vec2(1.,2.5):vec2(1.93,.25));
          if(verticalGrain) st=st.yx;
          vec3 pattern=texture2D(map,st*patternScale).rgb;
          diffuseColor.rgb *= patternBase + (fabric?pattern.rrr:pattern)*patternTint;
        #endif
      `,
        );
    };
  }
  function apply(group: T.Object3D) {
    group.updateMatrixWorld();
    group.traverse((mesh) => {
      if (
        !(mesh instanceof T.Mesh) ||
        !(mesh.material instanceof T.MeshStandardMaterial) ||
        mesh.material.transparent
      )
        return;
      const parent = mesh.parent?.name;
      if (parent === "exterior glazing") return;
      const moving =
        parent === "front door" || parent?.endsWith("sliding door");
      if (moving) mesh.material.userData.moving = true;
      decorate(mesh.material);
      if (moving || mesh.geometry instanceof T.PlaneGeometry) return;
      const geo = mesh.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (mesh instanceof T.InstancedMesh) {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          // Avoid filling the entire run below a sloped rail.
          if (Math.abs(matrix.elements[6]) > 0.5) continue;
          fill(
            bounds
              .copy(geo.boundingBox)
              .applyMatrix4(matrix.premultiply(mesh.matrixWorld)),
          );
        }
      } else fill(bounds.copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld));
    });
    volume.needsUpdate = true;
  }
  return {
    apply,
    dispose() {
      volume.dispose();
      fabric.dispose();
    },
  };
}
