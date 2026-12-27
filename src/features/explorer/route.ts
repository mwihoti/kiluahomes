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
  { label: "Kitchen", photo: 8, at: 10.4 },
  { label: "Covered laundry", photo: 12, at: 14 },
  { label: "Wash station", at: 15.66 },
  { label: "Staircase", photo: 13, at: 22 },
  { label: "Twin bedroom", at: 31.9 },
  { label: "Twin wardrobe", at: 33.55 },
  { label: "Twin en suite", at: 36.05 },
  { label: "Upper walkway", at: 40.75 },
  { label: "Guest bedroom", at: 44.25 },
  { label: "Guest wardrobe", at: 45.95 },
  { label: "Guest en suite", at: 48.5 },
  { label: "Main bedroom", at: 56.4 },
  { label: "Main en suite", at: 60.25 },
  { label: "Main wardrobe", at: 63.05 },
  { label: "Balcony", photo: 11, at: 67.2 },
  { label: "Rooftop", photo: 20, at: 72.9 },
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
  [8, 2.8, 2.1, 0.8, 8, -8, 72],
  [9.3, 2.82, 2.13, -2.42, 0, -8, 72],
  [10.4, 2.46, 2.14, -4.62, 18, -12, 71],
  [11.55, 1.31, 2.12, -6.38, -13, -7, 72],
  [12.65, 1.14, 2.13, -8.54, 9, -9, 72],
  [14, 1.1, 2.03, -8.99, 81, -6, 65],
  [14.7, 2.31, 2.04, -9.21, 132, -12, 64],
  [15.66, 2.42, 2.04, -9.22, 270, -15, 65],
  [16.15, 1.31, 2.07, -9.12, 211, -10, 68],
  [16.75, 1.15, 2.14, -7.07, 154, -8, 70],
  [18.1, 2.81, 2.13, -4.37, 176, -6, 70],
  [20, 2.84, 2.12, 0.48, 195, -7, 72],
  [21.1, 1.71, 2.1, 1.71, 263, -9, 75],
  [22, 0.15, 2.1, 2.35, 353, -10, 76],
  [22.95, 0.15, 2.14, 0.49, 360, 6, 74],
  [24.89, 0.15, 4.09, -2.59, 363, 0, 74],
  [25.5, 0.2, 4.1, -3.24, 402, -5, 73],
  [26.18, 0.9, 4.1, -3.32, 453, -5, 74],
  [26.92, 1.53, 4.1, -3.18, 518, 0, 74],
  [27.4, 1.55, 4.14, -2.54, 540, 6, 74],
  [29.24, 1.55, 6.05, 0.49, 526, -6, 72],
  [29.8, 1.52, 6.05, 1.32, 468, -9, 70],
  [30.96, 3.02, 6.04, 1.2, 369, -6, 72],
  [31.9, 2.75, 6.03, -0.22, 382, -15, 73],
  [33.55, 2.82, 6.03, -1.39, 491, -4, 78],
  [35, 4.48, 6.03, -1.05, 446, -11, 73],
  [36.05, 5.53, 6.01, -1.05, 444, -18, 85],
  [37.45, 4.66, 6.03, -1.05, 486, -11, 72],
  [38.8, 3.06, 6.03, -0.91, 590, -9, 71],
  [39.5, 3.05, 6.05, 0.49, 551, -6, 71],
  [40.75, 2.68, 6.05, 1.14, 620, -8, 65],
  [42.23, -1.23, 6.05, 1.33, 661, -9, 72],
  [43.39, -1.28, 6.05, -0.47, 655, -8, 72],
  [44.25, -2.48, 6.04, -0.27, 694, -14, 71],
  [45.95, -2.5, 6.04, -1.39, 587, -4, 78],
  [47.5, -4.45, 6.04, -1.05, 633, -12, 72],
  [48.5, -5.53, 6.01, -1.05, 636, -18, 85],
  [49.66, -4.55, 6.03, -1.05, 582, -12, 73],
  [51.45, -2.36, 6.04, -0.6, 465, -8, 73],
  [52.32, -1.29, 6.04, -0.47, 427, -9, 72],
  [54.2, -1.29, 6.04, -3.88, 361, -6, 70],
  [55.08, -1.55, 6.04, -5, 349, -8, 71],
  [56.4, -1.98, 6.04, -7.52, 222, -14, 71],
  [58.72, -4.46, 6.04, -6.88, 270, -11, 72],
  [60.25, -5.53, 6.01, -6.84, 264, -18, 85],
  [61.4, -4.62, 6.04, -6.84, 183, -8, 71],
  [63.05, -3.64, 6.04, -7.31, 109, -6, 66],
  [64.61, -1.82, 6.04, -7.1, 158, -8, 68],
  [65.95, -1.36, 6.04, -5.19, 80, -6, 73],
  [67.2, 0.46, 6.06, -5.24, 47, -12, 67],
  // Rise in open air over the balcony before crossing the upper parapet.
  [68.8, 2.95, 6.12, -6.42, 87, -13, 72],
  [70.7, 3.18, 10.85, -6.11, 172, -27, 72],
  [71.9, 2.56, 10.86, -3.39, 198, -23, 71],
  [72.9, 1.19, 9.8, -2.93, 222, -12, 68],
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
