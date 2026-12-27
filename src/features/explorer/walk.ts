import * as T from "three";
import { interior } from "./interior";
import { rooms, sample, type Pose, type WalkState } from "./route";

export function walkthrough(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  schedule: () => void,
  report: (state: WalkState | null) => void,
  refreshShadow: () => void,
  reduced: MediaQueryList,
  finishRooms?: (rooms: T.Group) => void,
) {
  // Input is enabled while garden textures load, before the first render.
  scene.updateMatrixWorld();
  const door = scene.getObjectByName("front door")!;
  const glazing = scene.children.filter((o) => o.name === "exterior glazing");
  let inside: ReturnType<typeof interior> | undefined;
  let start: Pose = [0, 5.3, 22.2, 0, -7, 43];
  let active = false,
    time = 0,
    index = 0,
    playing = false,
    heading = 0,
    pitch = 0,
    zoom = 0;
  let last = 0,
    wait: ReturnType<typeof setTimeout> | undefined;
  const travelling = () => time < rooms[index].at;
  function update() {
    report(active ? { index, playing, travelling: travelling() } : null);
  }
  function resetLook() {
    heading = pitch = zoom = 0;
  }
  function move() {
    const [x, y, z, yaw, tilt, fov] = sample(time, start);
    camera.position.set(x, y, z);
    inside?.updateDoors(camera.position);
    camera.rotation.set(
      T.MathUtils.degToRad(T.MathUtils.clamp(tilt + pitch, -82, 82)),
      -T.MathUtils.degToRad(yaw + heading),
      0,
      "YXZ",
    );
    camera.fov = T.MathUtils.clamp(
      fov +
        zoom +
        Math.max(0, 1.33 - camera.aspect) *
          22 *
          T.MathUtils.smoothstep(time, 0, 2),
      36,
      96,
    );
    camera.updateProjectionMatrix();
    const turn = T.MathUtils.smoothstep(time, 1.35, 2.85);
    door.rotation.y = (-turn * Math.PI) / 2;
    const glass = time < 3.45;
    if (glazing[0].visible !== glass) {
      for (const pane of glazing) pane.visible = glass;
      refreshShadow();
    }
  }
  function stop() {
    clearTimeout(wait);
    playing = false;
    last = 0;
    update();
  }
  function arrive() {
    last = 0;
    if (index === rooms.length - 1) playing = false;
    update();
    if (playing)
      wait = setTimeout(
        () => {
          if (!playing) return;
          if (document.hidden) {
            stop();
            return;
          }
          index++;
          update();
          schedule();
        },
        rooms[index].label.endsWith("wardrobe") ||
          rooms[index].label === "Staircase" ||
          rooms[index].label === "Wash station"
          ? 2500
          : 4000,
      );
  }
  function enter() {
    if (active) return;
    if (!inside) {
      inside = interior(scene);
      finishRooms?.(inside);
    }
    inside.visible = true;
    const { x, y, z } = camera.position;
    const dir = camera.getWorldDirection(new T.Vector3());
    start = [
      x,
      y,
      z,
      T.MathUtils.radToDeg(Math.atan2(dir.x, -dir.z)),
      T.MathUtils.radToDeg(Math.asin(dir.y)),
      camera.fov,
    ];
    active = true;
    time = reduced.matches ? rooms[0].at : 0;
    index = 0;
    last = 0;
    resetLook();
    playing = !reduced.matches;
    refreshShadow();
    move();
    update();
    schedule();
  }
  function leave() {
    if (!active) return;
    clearTimeout(wait);
    playing = false;
    active = false;
    last = 0;
    if (inside) inside.visible = false;
    door.rotation.y = 0;

    for (const pane of glazing) pane.visible = true;
    camera.fov = 43;
    camera.updateProjectionMatrix();
    refreshShadow();
    update();
  }
  function jump(target: number) {
    if (!active) return;
    clearTimeout(wait);
    index = T.MathUtils.clamp(target, 0, rooms.length - 1);
    time = rooms[index].at;
    resetLook();
    playing = false;
    last = 0;
    move();
    update();
    schedule();
  }
  function toggle() {
    if (playing) {
      stop();
      return;
    }
    if (!travelling()) {
      if (index === rooms.length - 1) {
        jump(0);
      } else index++;
    }
    resetLook();
    last = 0;
    playing = true;
    update();
    schedule();
  }
  function frame(now: number) {
    if (playing && travelling()) {
      const delta = last ? Math.min(0.38, (now - last) / 1000) : 0;
      last = now;
      time = Math.min(rooms[index].at, time + delta);
      if (travelling()) schedule();
      else arrive();
    }
    move();
  }
  function look(dx: number, dy: number, dfov = 0) {
    if (playing) stop();
    heading += dx;
    pitch = T.MathUtils.clamp(pitch + dy, -80, 80);
    zoom = T.MathUtils.clamp(zoom + dfov, -36, 18);
    schedule();
  }
  const ray = new T.Raycaster();
  function pointsAtDoor(clientX: number, clientY: number, touch = false) {
    if (active || camera.position.z < 4.2) return false;
    const bounds = canvas.getBoundingClientRect();
    const point = new T.Vector2(
      ((clientX - bounds.left) * 2) / bounds.width - 1,
      1 - ((clientY - bounds.top) * 2) / bounds.height,
    );
    camera.updateMatrixWorld();
    ray.setFromCamera(point, camera);
    if (!touch && !ray.intersectObject(door).length) return false;
    const hit = ray.intersectObjects(
      scene.children.filter((item) => item.visible),
    )[0];
    if (hit?.object.parent === door) return true;
    // Allow a finger-sized hit area on small screens only if the door is in view.
    if (!touch) return false;
    const centre = new T.Vector3(0, 2, 2.78).project(camera);
    if (
      Math.hypot(
        (point.x - centre.x) * bounds.width,
        (point.y - centre.y) * bounds.height,
      ) > 46
    )
      return false;
    ray.setFromCamera(new T.Vector2(centre.x, centre.y), camera);
    return (
      ray.intersectObjects(scene.children.filter((item) => item.visible))[0]
        ?.object.parent === door
    );
  }
  return {
    enter,
    leave,
    frame,
    toggle,
    jump,
    look,
    pointsAtDoor,
    active: () => active,
    moving: () => playing && travelling(),
    destroy() {
      clearTimeout(wait);
    },
  };
}
