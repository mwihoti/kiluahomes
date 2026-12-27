import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { basin, mixer } from "./plumbing";
import * as T from "three";
import { doorway, suites, suiteDepth } from "./suites";
import type { Box, Soft } from "./bedrooms";

// Each room has a sliding door, wall-hung vanity, WC and screened walk-in shower.
// Build in local coordinates so mirrored layouts keep the same clearances.
export function ensuites(rooms: T.Group, box: Box, soft: Soft) {
  const dark = "#364340",
    brass = "#ae8557",
    oak = "#ab7249",
    porcelain = "#fffdf8";
  const glass = new T.MeshStandardMaterial({
    color: "#b4e2dc",
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    roughness: 0.14,
  });
  const trim = new T.MeshStandardMaterial({
    color: brass,
    metalness: 0.32,
    roughness: 0.34,
  });
  const screen = new T.BoxGeometry(0.018, 2.03, 1.08);
  const updates: Array<(camera: T.Vector3) => void> = [];
  const timber = new T.MeshStandardMaterial({ color: "#aa7146" });
  const handle = new T.MeshStandardMaterial({ color: "#433223" });
  for (const { name, side, start, direction, accent } of suites) {
    const x = (u: number) => side * (5.31 + u),
      z = (v: number) => start + direction * v,
      y = (h: number) => 4.46 + h;
    const part = (
      c: string,
      u: number,
      h: number,
      v: number,
      w: number,
      t: number,
      d: number,
    ) => box(c, x(u), y(h), z(v), w, t, d);
    const rounded = (
      c: string,
      u: number,
      h: number,
      v: number,
      w: number,
      t: number,
      d: number,
    ) => soft(c, x(u), y(h), z(v), w, t, d);
    const fitting = (
      label: string,
      u: number,
      h: number,
      v: number,
      geometry: T.BufferGeometry,
      material: T.Material,
    ) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x(u), y(h), z(v));
      mesh.name = name + " " + label;
      rooms.add(mesh);
      return mesh;
    };
    for (const v of [doorway - 0.54, doorway + 0.54])
      part("#8c603c", 0.095, 1.26, v, 0.235, 2.52, 0.065);
    part("#8c603c", 0.095, 2.53, doorway, 0.235, 0.07, 1.14);
    // The timber leaf slides along the bathroom side of the wall. Drive its
    // position from the camera so jumping and replaying also preserve privacy.
    const door = new T.Group();
    door.name = name + " sliding door";
    door.position.set(x(0.246), y(1.25), z(doorway + 1.11));
    rooms.add(door);
    door.add(new T.Mesh(new T.BoxGeometry(0.048, 2.5, 1.07), timber));
    for (const face of [-1, 1]) {
      const pull = new T.Mesh(new T.BoxGeometry(0.029, 0.33, 0.056), handle);
      pull.position.set(face * 0.032, -0.12, -direction * 0.423);
      door.add(pull);
    }
    updates.push((camera) => {
      const distance = Math.hypot(
        camera.x - door.position.x,
        camera.y - y(1.57),
        camera.z - z(doorway),
      );
      door.position.z = z(
        doorway + 1.11 * (1 - T.MathUtils.smoothstep(distance, 0.73, 1.85)),
      );
    });
    part("#d2c5b2", 1.08, 0.001, suiteDepth / 2, 1.91, 0.01, suiteDepth);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++) {
        part(
          (i + j) % 2 ? "#e4dacb" : "#e9dfd0",
          0.5 + i * 0.61,
          0.012,
          0.316 + j * 0.632,
          0.606,
          0.014,
          0.628,
        );
      }
    // Glazed tile behind the shower and a recessed shelf.
    part("#cabca9", 1.1, 1.38, 3.14, 1.84, 2.76, 0.04);
    for (let i = 0; i < 15; i++) {
      const shade = new T.Color(accent).multiplyScalar(
        0.85 + 0.25 * Math.sin(31 * i),
      );
      part(
        "#" + shade.getHexString(),
        0.262 + i * 0.121,
        1.38,
        3.107,
        0.117,
        2.76,
        0.028,
      );
    }
    for (let i = 1; i < 7; i++)
      part("#c6cbc3", 1.1, i * 0.4, 3.09, 1.82, 0.004, 0.012);
    part("#fff4e1", 1.48, 1.07, 3, 0.62, 0.052, 0.19);
    for (const [i, color] of ["#e2c996", "#594b40"].entries()) {
      part(color, 1.4 + i * 0.17, 1.205, 3, 0.09, 0.21, 0.073);
      part(dark, 1.4 + i * 0.17, 1.325, 3, 0.052, 0.04, 0.057);
    }
    // Shower head, mixer, linear drain and clear glass return.
    part(brass, 1.96, 1.59, 2.61, 0.039, 1.18, 0.039);
    part(brass, 1.76, 2.17, 2.61, 0.46, 0.035, 0.035);
    part(brass, 1.52, 2.14, 2.61, 0.29, 0.043, 0.29);
    part(dark, 1.52, 2.115, 2.61, 0.266, 0.01, 0.266);
    part(brass, 1.93, 1.02, 2.61, 0.1, 0.07, 0.29);
    part("#938d81", 1.12, 0.021, 2.99, 1.26, 0.009, 0.06);
    const panel = fitting("shower screen", 1.49, 1.055, 2.13, screen, glass);
    panel.rotation.y = Math.PI / 2;
    for (const u of [0.95, 2.01])
      part(brass, u, 1.055, 2.13, 0.025, 2.05, 0.026);
    part(brass, 1.48, 2.08, 2.13, 1.09, 0.027, 0.024);
    // Concealed cistern, flush plate and a rounded ceramic pan with a raised rim.
    part("#e5e0d5", 1.947, 0.62, 1.57, 0.15, 1.2, 0.88);
    part(brass, 1.865, 0.969, 1.57, 0.022, 0.15, 0.25);
    for (const v of [1.516, 1.624])
      part("#e2c693", 1.846, 0.969, v, 0.02, 0.094, 0.083);
    rounded(porcelain, 1.65, 0.24, 1.57, 0.49, 0.39, 0.347);
    rounded(porcelain, 1.59, 0.389, 1.57, 0.59, 0.152, 0.398);
    const pan = fitting(
      "pan",
      1.55,
      0.467,
      1.57,
      new T.CylinderGeometry(0.159, 0.159, 0.008, 40),
      new T.MeshStandardMaterial({ color: "#82928d" }),
    );
    pan.scale.x = 1.39;
    const rim = fitting(
      "pan rim",
      1.55,
      0.474,
      1.57,
      new T.TorusGeometry(0.135, 0.025, 12, 40),
      new T.MeshStandardMaterial({ color: "#d9dedb" }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.scale.x = 1.4;
    const seat = fitting(
      "toilet seat",
      1.55,
      0.483,
      1.57,
      new T.TorusGeometry(0.161, 0.035, 14, 48),
      new T.MeshStandardMaterial({ color: porcelain }),
    );
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.42, 1, 0.6);
    // Timber vanity and a backlit mirror.
    part(oak, 1.763, 0.55, 0.56, 0.505, 0.528, 0.951);
    for (let i = 0; i < 2; i++) {
      part("#c49368", 1.494, 0.422 + i * 0.264, 0.56, 0.032, 0.243, 0.938);
      part(brass, 1.47, 0.51 + i * 0.264, 0.56, 0.033, 0.018, 0.35);
    }
    part("#faf1de", 1.75, 0.835, 0.56, 0.576, 0.064, 1.016);
    basin(rooms, x(1.7), y(0.867), z(0.56));
    mixer(rooms, x(1.965), y(0.868), z(0.56), (-side * Math.PI) / 2, true);
    part("#ffedce", 2.003, 1.76, 0.56, 0.048, 1.09, 0.91);
    part(brass, 1.969, 1.76, 0.56, 0.042, 1.032, 0.855);
    part("#a4bfc1", 1.938, 1.76, 0.56, 0.027, 0.982, 0.807);
    // Only the occupied suite needs a reflection pass. The tinted backing
    // remains visible through the doorway from the bedroom.
    const mirror = new Reflector(new T.PlaneGeometry(0.807, 0.982), {
      textureWidth: 512,
      textureHeight: 384,
      multisample: 0,
      color: 0xb2bab9,
      clipBias: 0.001,
    });
    mirror.getRenderTarget().texture.type = T.UnsignedByteType;
    mirror.position.set(x(1.921), y(1.76), z(0.56));
    mirror.rotation.y = (-side * Math.PI) / 2;
    mirror.name = name + " vanity mirror";
    mirror.visible = false;
    rooms.add(mirror);
    updates.push((camera) => {
      mirror.visible =
        camera.x * side > 5.14 &&
        camera.y > 4.46 &&
        camera.y < 7.76 &&
        Math.abs(camera.z - z(suiteDepth / 2)) < suiteDepth / 2;
    });
    part(brass, 0.997, 1.37, 0.079, 0.73, 0.034, 0.04);
    rounded(accent, 1.03, 1.057, 0.107, 0.51, 0.663, 0.048);
    part("#eee1cd", 1.03, 0.795, 0.14, 0.494, 0.026, 0.009);
    fitting(
      "ceiling light",
      0.97,
      3.24,
      1.6,
      new T.CylinderGeometry(0.14, 0.14, 0.04, 24),
      trim,
    );
    const light = new T.PointLight("#fff4e2", 3.45, 3.65);
    light.position.set(x(0.88), y(2.55), z(1.37));
    rooms.add(light);
  }
  return (camera: T.Vector3) => {
    for (const update of updates) update(camera);
  };
}
