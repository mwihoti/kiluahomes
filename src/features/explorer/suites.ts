// Distances into a private bathroom are measured outwards from the bedroom.
// The main suite is reversed so its entrance clears the garden window.
export const suites = [
  { name: "Twin", side: 1, start: 0.29, direction: -1, accent: "#4b8384" },
  { name: "Guest", side: -1, start: 0.29, direction: -1, accent: "#ad6c51" },
  { name: "Main", side: -1, start: -8.18, direction: 1, accent: "#50786b" },
] as const;
export const suiteDepth = 3.16;
export const doorway = 1.34;
