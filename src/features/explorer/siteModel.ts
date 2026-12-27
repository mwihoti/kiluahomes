import * as T from "three";
import type { Finish } from "./surfaces";
import { car } from "./cars";
import { cluster, leafMaterial } from "./foliage";
import { crown } from "./trees";
import { blade } from "./planting";
import { rough } from "./terrain";

type Opening = [left: number, right: number, sill: number, top: number];

// The villa and its surroundings during construction, modelled by eye from
// the site video and photos 6, 7 and 9. Sizes are estimates.
export function siteModel(
  scene: T.Scene,
  finish: Finish,
  bark: T.Material,
  random: () => number,
) {
  const materials = new Map<string, T.MeshStandardMaterial>();
  function material(colour: string, map = "", scale = 1, brightness = 1) {
    let mat = materials.get(colour);
    if (!mat) {
      mat = new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.93,
        side: T.DoubleSide,
      });
      if (map) finish(mat, map, scale, scale, brightness);
      materials.set(colour, mat);
    }
    return mat;
  }
  const white = material("#f8f8f5", "lime", 0.35, 1.32),
    room = material("#8f8c86", "lime", 0.5, 1.2),
    cement = material("#a5a099", "lime", 0.8, 1.35),
    slab = material("#b3aea2", "lime", 0.23, 1.4),
    steel = material("#6e4d38"),
    ladderWood = material("#b08a55"),
    black = material("#1b1d1f");
  const unit = new T.BoxGeometry();
  function box(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent: T.Object3D = scene,
  ) {
    const mesh = new T.Mesh(unit, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}
