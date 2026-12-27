import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { architecture } from "./architecture";
import { entrance } from "./entrance";
import { grounds } from "./grounds";
import { presets, type View } from "./angles";
export function createVillaViewer(canvas: HTMLCanvasElement, fail: () => void) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.1, 180);
  scene.background = new T.Color("#b4dcf4");
  scene.fog = new T.Fog("#b4dcf4", 36, 97);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const sun = new T.DirectionalLight("#ffedcd", 2.55);
  sun.position.set(-15, 22, 12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  scene.add(new T.HemisphereLight("#fffdfa", "#dddbcd", 1.7), sun);
  const box = architecture(scene);
  const clearSight = grounds(scene, box);
  const setGate = entrance(scene, box);
  let gate = 0,
    destination = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
      const dt = Math.min(0.08, (time - last) / 1000);
      controls.update(dt);
      if (gate !== destination) {
        const amount = reduced.matches
          ? 1
          : Math.min(dt * 1.05, Math.abs(destination - gate));
        gate =
          amount >= Math.abs(destination - gate)
            ? destination
            : gate + Math.sign(destination - gate) * amount;
        setGate(gate * gate * (3 - 2 * gate));
        renderer.shadowMap.needsUpdate = true;
        if (gate !== destination) schedule();
      }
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
  let active: View | undefined;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (active) view(active);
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
    active = undefined;
    moving = true;
  });
  controls.addEventListener("end", () => {
    moving = false;
    schedule();
  });
  function view(name: View) {
    active = name;
    controls.target.y = name === "Front" ? 2.35 : 3.4;
    const [x, y, z] = presets[name];
    camera.position
      .set(x, y, z)
      .sub(controls.target)
      .multiplyScalar(Math.min(1.75, Math.max(1, 1.4 / camera.aspect)))
      .add(controls.target);
    controls.update();
    schedule();
  }
  resize();
  view("Front");
  return {
    view,
    gate: (open: boolean) => {
      destination = Number(open);
      schedule();
    },
    spin: (enabled: boolean) => {
      if (enabled) active = undefined;
      controls.autoRotate = enabled;
      schedule();
    },
    adjust: (theta: number, phi: number, zoom = 1) => {
      active = undefined;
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
        if (item instanceof T.InstancedMesh) item.dispose();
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
