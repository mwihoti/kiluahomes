import * as T from "three";
import type { Finish } from "./surfaces";

// Batch only like finishes together. Instance colours still vary from board
// to board and from one shower tile to the next.
const palette = new Map<string, string>();
for (const [material, colours] of Object.entries({
  plaster: "fff9ec fffaf0 f6f8f6 f0e6d5 efe4ce fcf1de",
  oak: "9b603b 995836 794631 91583a ab734b 836042 bc885c b98155 b78357 96603c a06a46 bc8859 b67e52 be865b bc895e c69469 8c603c aa7146 ab7249 c49368 c68f60 a76c45",
  timber: "834a2d 955636 b17b52 825338 493a2e c89f70",
  linen:
    "e6d6bc f4e8d3 f2e5d0 597762 bc724e efdebb fbf2de f9e9ce 467f85 b76648 567f71 e3d6ba f6edd7 4b8384 ad6c51 50786b",
  sisal: "bdab88 cfad82",
  stone: "eee5d4 eee9df e6e2d6 c4bbab f1ebe2 faf1de e5e0d5 f7f6ef f3e9d6",
  ceramic: "fffdf8 b2bbb6 879d9a",
  metal:
    "ae8557 e2c693 a97d52 bf8751 475454 868d87 98a7a9 393d37 553c28 434343",
  lamp: "ffe5b3 fff6db fff8de ffedce",
}))
  for (const c of colours.split(" ")) palette.set("#" + c, material);

export function finishFor(colour: string) {
  return palette.get(colour) ?? "matte";
}

// Alternating warp and weft, with a little unevenness in the spun thread.
function weave() {
  const n = 256,
    data = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const warp = ((x >> 3) + (y >> 3)) % 2;
      const u = warp ? x : y,
        v = warp ? y : x;
      const thread = Math.sin((((u % 8) + 0.5) * Math.PI) / 8);
      data[x + y * n] =
        140 +
        thread * 77 +
        17 * Math.sin(v * 1.5) +
        14 * Math.sin(73 * x + 13 * y);
    }
  const map = new T.DataTexture(data, n, n, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
