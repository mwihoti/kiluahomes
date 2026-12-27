import * as T from "three";

// The camera route in the site video: past the front corner, along the new
// slab beside the house, then round to the mango tree and back over the slab.
export const videoLength = 25.9;
type Key = [t: number, from: number[], to: number[]];
export const siteKeys: Key[] = [
  [0, [11.6, 1.7, 12.4], [4.4, 2.35, 3]],
  [3, [11.3, 1.7, 9.6], [4.9, 2.2, 2.6]],
  [6, [11.7, 1.7, 5.4], [5.4, 1.95, 2.4]],
  [8, [11.6, 1.75, 2.2], [5.5, 2.1, 0.2]],
  [9.5, [11.9, 1.8, -1.7], [5.5, 3.3, -4.4]],
  [11.5, [10.6, 1.8, -3.1], [5.8, 2.7, -9.2]],
  [16, [9.9, 1.75, -4.7], [6.9, 2.3, -11.5]],
  [18.5, [9.6, 1.7, -6.4], [9.7, 2, -14.5]],
  [21, [9.8, 1.7, -7.2], [15, 2.5, -13.5]],
  [23, [9.6, 1.75, -7.6], [17, 2, -4.6]],
  [25.9, [9.4, 1.8, -7.4], [15.2, 2, 3]],
];
const facing = siteKeys.map(([, a, b]) => {
  const d = b.map((v, i) => v - a[i]);
  return [Math.atan2(d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2]))];
});
// Keep turning the same way instead of jumping by a full circle.
for (let i = 1; i < facing.length; i++)
  while (facing[i][0] < facing[i - 1][0] - Math.PI) facing[i][0] += Math.PI * 2;
const values = siteKeys.map(([, from], i) => [...from, ...facing[i]]);

export type SitePose = [
  x: number,
  y: number,
  z: number,
  heading: number,
  pitch: number,
];
export function siteSample(time: number): SitePose {
  const t = T.MathUtils.clamp(time, 0, videoLength);
  let i = 0;
  while (i < siteKeys.length - 2 && siteKeys[i + 1][0] <= t) i++;
  const at = (n: number) => siteKeys[n][0];
  const span = at(i + 1) - at(i),
    u = (t - at(i)) / span;
  function slope(n: number, k: number) {
    if (n === 0 || n === values.length - 1) return 0;
    const before = (values[n][k] - values[n - 1][k]) / (at(n) - at(n - 1)),
      after = (values[n + 1][k] - values[n][k]) / (at(n + 1) - at(n));
    // Never overshoot a key where the camera changes direction.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  }
  return values[i].map((a, k) => {
    const b = values[i + 1][k];
    const u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * a +
      (u3 - 2 * u2 + u) * span * slope(i, k) +
      (3 * u2 - 2 * u3) * b +
      (u3 - u2) * span * slope(i + 1, k)
    );
  }) as SitePose;
}
