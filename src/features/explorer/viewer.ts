import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { architecture } from "./architecture";
import { grounds } from "./grounds";
import { presets, type View } from "./angles";
export function createVillaViewer(canvas: HTMLCanvasElement, fail: () => void) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.1, 180);
  scene.background = new T.Color("#b4dcf4");
  scene.fog = new T.Fog("#b4dcf4", 32, 72);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const sun = new T.DirectionalLight("#ffedcd", 2.55);
  sun.position.set(-12, 21, 14);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  scene.add(new T.HemisphereLight("#fffdfa", "#dddbcd", 1.7), sun);
  const clearSight = grounds(scene, architecture(scene));
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 3.4, 0);
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 48;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.autoRotateSpeed = 1.4;
  let raf = 0,
    visible = true,
    dead = false,
    moving = false,
    last = 0;
  function schedule() {
    if (!dead && visible && !document.hidden && !raf)
      raf = requestAnimationFrame(render);
  }
  function render(time: number) {
    raf = 0;
    if (dead || !visible || document.hidden) return;
    try {
      controls.update(Math.min(0.08, (time - last) / 1000));
      last = time;
      const ratio =
        moving || controls.autoRotate ? 1 : Math.min(2, devicePixelRatio);
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      clearSight(camera);
      renderer.render(scene, camera);
      if (controls.autoRotate) schedule();
    } catch {
      fail();
    }
  }
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    schedule();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  watch.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  canvas.addEventListener("webglcontextlost", fail);
  controls.addEventListener("change", schedule);
  controls.addEventListener("start", () => {
    moving = true;
  });
  controls.addEventListener("end", () => {
    moving = false;
    schedule();
  });
  function view(name: View) {
    const [x, y, z] = presets[name];
    camera.position
      .set(x, y, z)
      .sub(controls.target)
      .multiplyScalar(Math.min(1.75, Math.max(1, 1.25 / camera.aspect)))
      .add(controls.target);
    controls.update();
    schedule();
  }
  resize();
  view("Poolside");
  return {
    view,
    spin: (active: boolean) => {
      controls.autoRotate = active;
      schedule();
    },
    adjust: (theta: number, phi: number, zoom = 1) => {
      const s = new T.Spherical().setFromVector3(
        camera.position.clone().sub(controls.target),
      );
      s.theta += theta;
      s.phi = T.MathUtils.clamp(s.phi + phi, 0.05, Math.PI / 2);
      s.radius *= zoom;
      camera.position.setFromSpherical(s).add(controls.target);
      controls.update();
      schedule();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      watch.disconnect();
      controls.dispose();
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", fail);
      scene.traverse((item) => {
        if (item instanceof T.Mesh) {
          item.geometry.dispose();
          item.material.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
