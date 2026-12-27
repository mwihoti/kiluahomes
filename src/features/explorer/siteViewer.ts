import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { surfaces } from "./surfaces";
import { terrain } from "./terrain";
import { horizon, skyLight } from "./reflections";
import { palms } from "./palms";
import { trees } from "./trees";
import { siteModel } from "./siteModel";
import { siteSample, videoLength } from "./siteRoute";
import { limited, pace } from "./pace";

export type SiteState = { time: number; playing: boolean; orbiting: boolean };

// Follow the video's route, or orbit the model freely. While the video plays
// it sets the time, so both pictures stay together through any buffering.
export function createSiteViewer(
  canvas: HTMLCanvasElement,
  fail: () => void,
  report: (state: SiteState) => void,
  videoTime: () => number | null,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.1, 180);
  scene.background = new T.Color("#7fb2e2");
  scene.fog = new T.Fog("#b9cbd6", 45, 200);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const modest = limited(renderer);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.84;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = modest ? T.BasicShadowMap : T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  // The high sun in the video lights the long side of the house.
  const sun = new T.DirectionalLight("#fff4e4", 4.3);
  sun.target.position.set(5, 0, -2);
  sun.position.set(22, 24, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
  });
  sun.shadow.mapSize.setScalar(modest ? 1024 : 4096);
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.024;
  const ambient = new T.HemisphereLight("#dcebff", "#d9c8ab", 1.5);
  scene.add(sun, sun.target, ambient);

  return {
  };
}
