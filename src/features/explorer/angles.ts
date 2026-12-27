export const stops = [14, 15, 6, 7, 9, 4, 10, 5, 8, 13, 12, 11];
export const wrap = (n: number, length: number) =>
  ((n % length) + length) % length;
export const frontTargetHeight = 2.77;
export const presets = {
  Front: [0, 5.3, 22.2],
  Entrance: [0, 4.4, 16],
  Poolside: [14, 9, -25],
  Garden: [-20, 7, 11],
  Rear: [6.4, 3.3, -24.8],
  Above: [6, 30, 9],
} as const;
export type View = keyof typeof presets;
