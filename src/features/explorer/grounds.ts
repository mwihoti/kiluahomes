import * as T from "three";
import type { architecture } from "./architecture";
import { palms } from "./palms";
import { planting } from "./planting";
import { horizon } from "./reflections";
import { surfaces } from "./surfaces";

function lawn(scene: T.Scene, finish: ReturnType<typeof surfaces>) {
  const ground = new T.PlaneGeometry(140, 140, 100, 100).rotateX(-Math.PI / 2);
  const p = ground.attributes.position;
  const tones = [];
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      z = p.getZ(i);
    const patch =
      Math.cos(x * 0.71 + z * 0.28) +
      Math.sin(z * 1.7 + x * 0.7) +
      Math.cos(3 * x - z);
    const verge = Math.min(
      1,
      Math.abs(z - 10.6),
      Math.abs(x - 8.7),
      Math.abs(z + 19.5),
    );
    const edge = Math.min(1, Math.max(0, x - 5.5, Math.abs(z + 2.1) - 6.22));
    const shade = (0.57 + 0.43 * edge) * (0.67 + 0.33 * verge);
    const dry = T.MathUtils.smoothstep(Math.hypot(x, z) + patch * 2, 8, 31);
    tones.push(
      shade * (0.94 + 0.12 * patch + dry * 0.47),
      shade * (1.22 + 0.14 * patch),
      shade * (1.28 + 0.09 * patch),
      1 - T.MathUtils.smoothstep(Math.hypot(x, z) + patch, 24, 58),
    );
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(tones, 4));
  const grass = new T.MeshStandardMaterial({
    color: "#91ad66",
    vertexColors: true,
    transparent: true,
    fog: false,
  });
  finish(grass, "grass", 27, 27, 2.88);
  const lawn = new T.Mesh(ground, grass);
  lawn.position.y = -0.025;
  lawn.receiveShadow = true;
  lawn.renderOrder = -1;
  scene.add(lawn);
}

export function grounds(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  manager?: T.LoadingManager,
  finish = surfaces(manager),
) {
  let seed = 324928;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  lawn(scene, finish);
  const deck = box("#e8dfc7", 0, 0, -15.15, 12, 0.09, 6.5);
  finish(deck.material, "lime", 4, 2, 1.4);
  const pool = box("#3fbcc7", 0, 0.05, -15.15, 10.8, 0.08, 5.42);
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
  for (let i = 0; i < 14; i++)
    box("#dfd6bd", 6.8, 0, -12 + i * 1.4, 1.25, 0.12, 1.24);
  const sky = horizon(scene, pool, manager);
  const bark = new T.MeshStandardMaterial({ color: "#a38c75" });
  finish(bark, "palm", 1, 5, 2.5);
  const clear = palms(scene, bark, random);
  planting(scene, finish, random);
  return (camera: T.Camera, inside = false) => {
    if (sky) sky.position.copy(camera.position);
    clear(camera, inside);
  };
}
