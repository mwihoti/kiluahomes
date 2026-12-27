import * as T from "three";

// Positions are at eye level. Unwrapped headings keep the turn at the half landing continuous.
export type Pose = [
  x: number,
  y: number,
  z: number,
  heading: number,
  pitch: number,
  fov: number,
];
export const rooms = [
  { label: "Living room", photo: 10, at: 5.4 },
  { label: "Kitchen", photo: 8, at: 8 },
  { label: "Staircase", photo: 13, at: 10.7 },
  { label: "Upper walkway", photo: 12, at: 18.5 },
  { label: "Rooftop", photo: 11, at: 26.6 },
];
export type WalkState = {
  index: number;
  playing: boolean;
  travelling: boolean;
};
type Key = [time: number, ...Pose];
export const path: Key[] = [
  [1.7, 0, 1.79, 8.6, 0, 1, 57],
  [2.6, 0, 1.77, 5.05, 0, 5, 62],
  [3.35, 0, 2.17, 3.97, 0, 0, 66],
  [3.92, 0, 2.16, 2.58, -17, -6, 70],
  [5.4, -1.68, 2.11, 1.58, -39, -13, 66],
  [6.45, -0.06, 2.12, 1.44, 3, -10, 71],
  [7.18, 1.84, 2.12, 1.45, 37, -9, 68],
  [8, 2.88, 2.1, 1.22, 23, -12, 68],
  [9.22, 1.92, 2.12, 1.63, -18, -9, 71],
  [10.7, 0.15, 2.1, 2.35, -7, -10, 76],
  [11.65, 0.15, 2.14, 0.49, 0, 6, 74],
  [13.59, 0.15, 4.09, -2.59, 3, 0, 74],
  [14.2, 0.2, 4.1, -3.24, 42, -5, 73],
  [14.88, 0.9, 4.1, -3.32, 93, -5, 74],
  [15.62, 1.53, 4.1, -3.18, 158, 0, 74],
  [16.1, 1.55, 4.14, -2.54, 180, 6, 74],
  [17.94, 1.55, 6.05, 0.49, 190, -6, 72],
  [18.5, 1.38, 6.05, 1.28, 256, -11, 72],
  [20, -0.67, 6.06, 1.32, 270, -9, 72],
  [21.21, -2.91, 6.25, 1.26, 318, 0, 73],
  [21.81, -3.39, 6.59, 0.83, 360, 11, 75],
  [24.25, -3.4, 9.78, -2.96, 369, 0, 71],
  [25, -3.16, 9.8, -3.52, 419, -10, 70],
  [25.7, -2.35, 9.8, -3.57, 454, -14, 69],
  [26.6, -1.35, 9.8, -3.37, 499, -13, 67],
];
export function sample(time: number, start: Pose): Pose {
  const frames: Key[] = [[0, ...start], ...path];
  const next = frames.findIndex((frame) => frame[0] >= time);
  if (next <= 0) return next === 0 ? start : (path.at(-1)!.slice(1) as Pose);
  const a = frames[next - 1],
    b = frames[next],
    before = frames[next - 2] || a,
    after = frames[next + 1] || b;
  const span = b[0] - a[0],
    t = (time - a[0]) / span;
  // Hermite interpolation with level tangents at viewing stops and sharp reversals.
  const tangent = (l: Key, m: Key, r: Key, i: number) => {
    if (
      rooms.some((room) => room.at === m[0]) ||
      (r[i] - m[i]) * (m[i] - l[i]) <= 0
    )
      return 0;
    return (span * (r[i] - l[i])) / (r[0] - l[0]);
  };
  return start.map((_, i) => {
    const k = i + 1;
    return (
      T.MathUtils.lerp(a[k], b[k], t * t * (3 - 2 * t)) +
      t * (1 - t) * (1 - t) * tangent(before, a, b, k) -
      t * t * (1 - t) * tangent(a, b, after, k)
    );
  }) as Pose;
}
