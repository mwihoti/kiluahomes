import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { architecture } from "./architecture";
import { entrance } from "./entrance";
import { villaFinishes } from "./finishes";
import { surfaces } from "./surfaces";
import { skyLight } from "./reflections";
import { limited, pace } from "./pace";
import { batch } from "./batch";
import { plotShots, plotTypes, type PlotType } from "./plots";
import { grounds } from "./grounds";
import { frontTargetHeight, presets, type View } from "./angles";
import { walkthrough } from "./walk";
import type { WalkState } from "./route";
export function createVillaViewer(
  canvas: HTMLCanvasElement,
  fail: () => void,
  onWalk: (state: WalkState | null) => void,
  type: PlotType = "standard",
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.1, 180);
  scene.background = new T.Color("#b4dcf4");
  scene.fog = new T.Fog("#b9cbd6", 38, 190);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const modest = limited(renderer);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = modest ? T.BasicShadowMap : T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const sun = new T.DirectionalLight("#fff0dc", 2.44);
  sun.position.set(-19, 20, 15.2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 25,
    bottom: -25,
  });
  sun.shadow.mapSize.setScalar(modest ? 1024 : 4096);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.024;
  const ambient = new T.HemisphereLight("#e1efff", "#f7efe4", 1.86);
  scene.add(ambient, sun);
  let sky: T.WebGLRenderTarget | undefined;
  // Rooms rely on even ambient light. Outdoors, let the sky and sun shape the
  // walls. Blend over a short distance so there is no jump at a doorway.
  const mix = T.MathUtils.lerp;
  function expose() {
    const { x, y, z } = camera.position;
    const terrace = x > -0.59 && z < -4.2 && y > 4.5;
    const away = Math.max(
      Math.abs(x) - 7.4,
      z - 2.4,
      -8.4 - z,
      y - 7.8,
      terrace ? Math.min(x + 0.59, -4.2 - z) : -1,
    );
    const outside = walk.active() ? T.MathUtils.smoothstep(away, -0.1, 1.6) : 1;
    sun.intensity = mix(2.9, 4.1, outside);
    ambient.intensity = mix(2.5, sky ? 0.3 : 1.6, outside);
    scene.environmentIntensity = mix(0.12, 1.2, outside);
    renderer.toneMappingExposure = mix(0.82, 0.86, outside);
  }
  // Batch texture arrivals into one shadow pass. Show untextured geometry
  // after a short wait if any of the requests are slow.
  let ready = false;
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
  const box = architecture(scene);
  const finishes = villaFinishes(finish);
  finishes.apply(scene);
  const setGate = entrance(scene, box, finish, plotTypes[type].extra);
  const clearSight = grounds(
    scene,
    box,
    manager,
    finish,
    (texture) => {
      if (dead || modest) return;
      sky = skyLight(renderer, texture);
      scene.environment = sky.texture;
    },
    modest ? 0.45 : 1,
    type,
  );
  batch(scene);
  if (modest)
    for (const tree of scene.children.filter((o) => o.name === "Shade tree")) {
      if (Math.hypot(tree.position.x, tree.position.z) > 42) scene.remove(tree);
      for (const part of tree.children) part.castShadow = false;
    }
  let gate = 0,
    destination = 0,
    gateTime = 0;
  function moveGate(open: boolean) {
    destination = Number(open);
    gateTime = performance.now();
    schedule();
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 3.4, 0);
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 48;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.autoRotateSpeed = 1.4;
  const budget = pace(modest ? 0.4 : 1);
  let raf = 0,
    visible = true,
    dead = false,
    moving = false,
    last = 0;
  function schedule() {
    if (ready && !dead && visible && !document.hidden && !raf)
      raf = requestAnimationFrame(render);
  }
  const walk = walkthrough(
    scene,
    camera,
    canvas,
    schedule,
    onWalk,
    () => {
      renderer.shadowMap.needsUpdate = true;
    },
    reduced,
    finishes.apply,
  );
  function render(time: number) {
    raf = 0;
    if (dead || !visible || document.hidden) return;
    try {
      const dt = Math.min(0.08, (time - last) / 1000);
      if (walk.active()) walk.frame(time);
      else controls.update(dt);
      if (gate !== destination) {
        // Time the gate independently of the orbit frame cap, including
        // the first frame after an idle period.
        const elapsed = Math.max(0, time - gateTime) / 1000;
        gateTime = time;
        const amount = reduced.matches ? 1 : Math.min(0.38, elapsed) * 1.15;
        gate =
          amount >= Math.abs(destination - gate)
            ? destination
            : gate + Math.sign(destination - gate) * amount;
        setGate(gate * gate * (3 - 2 * gate));
        if (gate === destination) renderer.shadowMap.needsUpdate = true;
        if (gate !== destination) schedule();
      }
      last = time;
      // Keep movement as sharp as the device can sustain. The last frame
      // restores the full detail of the still view.
      const animating =
        walk.moving() || moving || controls.autoRotate || gate !== destination;
      const pixels = Math.max(1, canvas.clientWidth * canvas.clientHeight);
      const sharpest = Math.min(
        1.5,
        Math.max(1, devicePixelRatio),
        Math.sqrt(1500000 / pixels),
      );
      const ratio = animating
        ? Math.sqrt(budget.pixels(time, sharpest ** 2 * pixels) / pixels)
        : modest
          ? Math.min(1, Math.sqrt(500000 / pixels))
          : Math.min(
              2,
              Math.max(1.5, devicePixelRatio),
              Math.sqrt(2800000 / pixels),
            );
      if (!animating) budget.rest();
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      clearSight(
        camera,
        walk.active() && camera.position.z < 3.9,
        reduced.matches ? 0 : time / 1000,
      );
      expose();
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
    if (active && !walk.active()) view(active);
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
    walk.leave();
    controls.enabled = true;
    canvas.style.cursor = "";
    active = name;
    const rear = name === "Rear" || name === "Poolside";
    controls.target.set(
      0,
      name === "Front" ? frontTargetHeight : rear ? 4.05 : 3.4,
      rear ? -7 : name === "Above" ? -2 : 0,
    );
    const shot = plotShots[type][name];
    if (shot) controls.target.set(shot.to[0], shot.to[1], shot.to[2]);
    const [x, y, z] = shot?.from ?? presets[name];
    camera.position
      .set(x, y, z)
      .sub(controls.target)
      .multiplyScalar(Math.min(1.75, Math.max(1, 1.4 / camera.aspect)))
      .add(controls.target);
    controls.update();
    schedule();
  }
  function enter(fromDoor = false) {
    if (walk.active()) return;
    if (!fromDoor && (!active || !["Front", "Entrance"].includes(active)))
      view("Front");
    controls.autoRotate = false;
    controls.enabled = false;
    active = undefined;
    moveGate(true);
    canvas.style.cursor = "grab";
    walk.enter();
  }
  const pointers = new Map<number, T.Vector2>();
  let press: T.Vector2 | undefined;
  function down(event: PointerEvent) {
    if (event.button !== 0) return;
    const p = new T.Vector2(event.clientX, event.clientY);
    pointers.set(event.pointerId, p);
    press = pointers.size === 1 ? p.clone() : undefined;
    if (walk.active()) {
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
      moving = true;
    }
  }
  function move(event: PointerEvent) {
    const { clientX: x, clientY: y, pointerId: id } = event;
    const prev = pointers.get(id);
    if (!prev) {
      if (!walk.active() && event.pointerType === "mouse" && !moving)
        canvas.style.cursor = walk.pointsAtDoor(x, y) ? "pointer" : "";
      return;
    }
    const current = new T.Vector2(x, y);
    if (press && press.distanceTo(current) > 7) press = undefined;
    if (walk.active() && !press) {
      const other = Array.from(pointers.values()).find((p) => p !== prev);
      if (other)
        walk.look(
          0,
          0,
          (other.distanceTo(prev) - other.distanceTo(current)) * 0.16,
        );
      else {
        const scale = camera.fov / canvas.clientHeight;
        walk.look((prev.x - x) * scale, (y - prev.y) * scale);
      }
    }
    pointers.set(id, current);
  }
  function up(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return;
    const tap =
      press &&
      event.type === "pointerup" &&
      press.distanceTo(new T.Vector2(event.clientX, event.clientY)) <= 7;
    press = undefined;
    if (walk.active()) {
      moving = pointers.size > 0;
      canvas.style.cursor = moving ? "grabbing" : "grab";
      schedule();
    } else if (
      tap &&
      walk.pointsAtDoor(
        event.clientX,
        event.clientY,
        event.pointerType !== "mouse",
      )
    )
      enter(true);
  }
  function wheel(event: WheelEvent) {
    if (walk.active()) {
      event.preventDefault();
      walk.look(0, 0, event.deltaY * 0.036);
    }
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener("pointerdown", down, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerup", up, options);
  canvas.addEventListener("pointercancel", up, options);
  canvas.addEventListener("lostpointercapture", up, options);
  canvas.addEventListener("wheel", wheel, { ...options, passive: false });
  resize();
  view("Front");
  return {
    view,
    enter: () => enter(),
    jump: walk.jump,
    toggle: walk.toggle,
    gate: moveGate,
    spin: (enabled: boolean) => {
      if (enabled) active = undefined;
      controls.autoRotate = enabled;
      schedule();
    },
    adjust: (theta: number, phi: number, zoom = 1) => {
      if (walk.active()) {
        walk.look(theta * 60, -phi * 60, Math.log(zoom) * 55);
        return;
      }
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
      clearTimeout(fallback);
      cancelAnimationFrame(raf);
      observer.disconnect();
      watch.disconnect();
      events.abort();
      walk.destroy();
      controls.dispose();
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", fail);
      scene.traverse((item) => {
        if (item instanceof T.InstancedMesh || item instanceof Reflector)
          item.dispose();
        if (item instanceof T.Mesh) {
          item.geometry.dispose();
          item.material.map?.dispose();
          item.material.dispose();
        }
      });
      finishes.dispose();
      sky?.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
