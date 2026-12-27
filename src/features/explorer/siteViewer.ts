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

  let dead = false,
    ready = false,
    visible = true,
    raf = 0;
  let sky: T.WebGLRenderTarget | undefined;
  function schedule() {
    if (ready && !dead && visible && !document.hidden && !raf)
      raf = requestAnimationFrame(render);
  }
  function reveal() {
    ready = true;
    renderer.shadowMap.needsUpdate = true;
    schedule();
  }
  const fallback = setTimeout(reveal, 1200);
  const manager = new T.LoadingManager(() => {
    clearTimeout(fallback);
    reveal();
  });
  const finish = surfaces(manager);
  let seed = 90210;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  terrain(scene, manager, true);
  const dome = horizon(scene, undefined, manager, (texture) => {
    if (dead || modest) return;
    sky = skyLight(renderer, texture);
    scene.environment = sky.texture;
    scene.environmentIntensity = 0.95;
    ambient.intensity = 0.25;
  });
  const bark = new T.MeshStandardMaterial({ color: "#a39a8a", roughness: 1 });
  finish(bark, "palm", 1, 5, 2.1);
  const shade = trees(scene, finish, bark, random);
  // Keep the yard, slab and filming route open.
  for (const tree of shade) {
    const { x, z } = tree.position;
    const distance = Math.hypot(x - 4, z + 2);
    if (distance < 25 || (modest && distance > 42)) scene.remove(tree);
    if (modest) for (const part of tree.children) part.castShadow = false;
  }
  const clearSight = palms(scene, bark, random, shade, undefined, [
    [-5.4, 6.8, 5.2],
    [7.4, -17, 5.6],
    [-11, 2, 9],
    [-12, -9, 10],
    [24, -11, 11],
    [27, 3, 9],
  ]);
  siteModel(scene, finish, bark, random);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 11;
  controls.maxDistance = 44;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.enabled = false;
  const budget = pace(modest ? 0.4 : 1);
  let time = 0,
    playing = false,
    orbiting = false,
    dragging = false,
    last = 0,
    heading = 0,
    pitch = 0,
    zoom = 0;
  function update() {
    report({ time, playing, orbiting });
  }
  function render(now: number) {
    raf = 0;
    if (dead || !visible || document.hidden) return;
    try {
      const delta = last ? Math.min(0.2, (now - last) / 1000) : 0;
      last = playing ? now : 0;
      if (playing) {
        time = Math.min(videoLength, videoTime() ?? time + delta);
        if (time >= videoLength - 0.02) playing = false;
        update();
      }
      if (orbiting) controls.update();
      else {
        const [x, y, z, yaw, tilt] = siteSample(time);
        camera.position.set(x, y, z);
        camera.rotation.set(
          T.MathUtils.clamp(tilt + pitch, -1.4, 1.4),
          -(yaw + heading),
          0,
          "YXZ",
        );
        camera.fov = T.MathUtils.clamp(
          58 + Math.max(0, 1.2 - camera.aspect) * 24 + zoom,
          30,
          85,
        );
        camera.updateProjectionMatrix();
      }
      const pixels = Math.max(1, canvas.clientWidth * canvas.clientHeight);
      const sharpest = Math.min(
        1.5,
        Math.max(1, devicePixelRatio),
        Math.sqrt(1500000 / pixels),
      );
      const moving = playing || dragging;
      const ratio = moving
        ? Math.sqrt(budget.pixels(now, sharpest ** 2 * pixels) / pixels)
        : Math.min(
            modest ? 1 : 2,
            Math.max(1.5, devicePixelRatio),
            Math.sqrt((modest ? 500000 : 2800000) / pixels),
          );
      if (!moving) budget.rest();
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      dome?.follow(camera, 0);
      clearSight(camera, !orbiting);
      renderer.render(scene, camera);
      if (playing) schedule();
    } catch {
      fail();
    }
  }
  function look(dx: number, dy: number, dz = 0) {
    heading += dx;
    pitch = T.MathUtils.clamp(pitch + dy, -1.2, 1.2);
    zoom = T.MathUtils.clamp(zoom + dz, -28, 20);
    schedule();
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    schedule();
  });
  resize.observe(canvas);
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  watch.observe(canvas);
  controls.addEventListener("change", schedule);
  const events = new AbortController();
  const options = { signal: events.signal };
  document.addEventListener("visibilitychange", schedule, options);
  canvas.addEventListener("webglcontextlost", fail, options);
  let pointer: { id: number; x: number; y: number } | undefined;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button) return;
      dragging = true;
      if (orbiting) return;
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (orbiting || pointer?.id !== e.pointerId) return;
      const scale = T.MathUtils.degToRad(camera.fov) / canvas.clientHeight;
      look((pointer.x - e.clientX) * scale, (e.clientY - pointer.y) * scale);
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    options,
  );
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(
      name,
      () => {
        pointer = undefined;
        dragging = false;
        schedule();
      },
      options,
    );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (orbiting) return;
      e.preventDefault();
      look(0, 0, e.deltaY * 0.03);
    },
    { ...options, passive: false },
  );
  function orbit(value: boolean) {
    orbiting = controls.enabled = value;
    playing = false;
    heading = pitch = zoom = 0;
    if (value) {
      camera.fov = 45;
      camera.updateProjectionMatrix();
      controls.target.set(4.5, 2, -2.5);
      const wide = Math.min(1.7, Math.max(1, 1.4 / camera.aspect));
      camera.position
        .set(14.5, 6.6, 15)
        .multiplyScalar(wide)
        .add(controls.target);
      controls.update();
    }
    update();
    schedule();
  }
  return {
    orbit,
    look,
    play(value: boolean) {
      if (value && orbiting) orbit(false);
      if (value) heading = pitch = zoom = 0;
      if (value && time >= videoLength - 1) time = 0;
      playing = value;
      last = 0;
      update();
      schedule();
      return time;
    },
    seek(value: number) {
      if (orbiting) orbit(false);
      time = T.MathUtils.clamp(value, 0, videoLength);
      heading = pitch = zoom = 0;
      update();
      schedule();
    },
    adjust(dx: number, dy: number, dz = 0) {
      if (!orbiting) return look(dx, dy, dz);
      const s = new T.Spherical().setFromVector3(
        camera.position.clone().sub(controls.target),
      );
      s.theta += dx;
      s.phi = T.MathUtils.clamp(s.phi + dy, 0.1, Math.PI / 2 - 0.04);
      s.radius *= 1 + dz / 60;
      camera.position.setFromSpherical(s).add(controls.target);
      controls.update();
      schedule();
    },
    destroy() {
      dead = true;
      clearTimeout(fallback);
      cancelAnimationFrame(raf);
      resize.disconnect();
      watch.disconnect();
      events.abort();
      controls.dispose();
      scene.traverse((item) => {
        if (item instanceof T.InstancedMesh) item.dispose();
        if (item instanceof T.Mesh) {
          item.geometry.dispose();
          item.material.map?.dispose();
          item.material.dispose();
        }
      });
      sky?.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
