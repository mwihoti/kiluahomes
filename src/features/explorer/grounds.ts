import * as T from "three";
import type { architecture } from "./architecture";
import { palms } from "./palms";
import { planting } from "./planting";
import { horizon } from "./reflections";
import { surfaces } from "./surfaces";
import { terrain } from "./terrain";
import { trees } from "./trees";
import { outdoor } from "./outdoor";
import { plotTypes, type PlotType } from "./plots";

export function grounds(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  manager?: T.LoadingManager,
  finish = surfaces(manager),
  onSky?: (sky: T.Texture) => void,
  density = 1,
  type: PlotType = "standard",
) {
  const plot = plotTypes[type];
  let seed = 324928;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  terrain(scene, manager);
  let water: ReturnType<typeof box> | undefined;
  if (plot.pool) {
    const deck = box("#e8dfc7", 0, 0, -15.15, 12, 0.09, 6.5);
    finish(deck.material, "lime", 4, 2, 1.4);
    water = box("#3fbcc7", 0, 0.05, -15.15, 10.8, 0.08, 5.42);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 18; i++)
        box(
          "#f3ebd9",
          -5.1 + 0.6 * i,
          0.083,
          -15.15 + side * 2.86,
          0.592,
          0.06,
          0.3,
        );
      for (let i = 0; i < 10; i++)
        box("#f3ebd9", side * 5.55, 0.083, -17.85 + i * 0.6, 0.3, 0.06, 0.592);
    }
  }
  for (let i = 0; i < 14; i++)
    box("#dfd6bd", 6.8, 0, -12 + i * 1.4, 1.25, 0.12, 1.24);
  const sky = horizon(scene, water, manager, onSky);
  const bark = new T.MeshStandardMaterial({ color: "#a39a8a", roughness: 1 });
  finish(bark, "palm", 1, 5, 2.1);
  // Move planting on the open side beyond a wider plot.
  const spread = (x: number, z: number) =>
    plot.extra && x > 7 && x < 24 && z > -22 && z < 10 ? x + plot.extra + 2 : x;
  const shade = trees(scene, finish, bark, random, spread);
  const clear = palms(scene, bark, random, shade, spread);
  planting(scene, finish, random, density, plot);
  outdoor(scene, box, finish, type);
  return (camera: T.Camera, inside = false, time = 0) => {
    sky?.follow(camera, time);
    clear(camera, inside);
  };
}
