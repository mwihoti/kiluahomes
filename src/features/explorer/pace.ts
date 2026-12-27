import type { WebGLRenderer } from "three";

// Choose how many pixels to draw while the camera moves. Step down only while
// that makes frames arrive sooner. When geometry or a busy processor is the
// limit, a blurrier picture would not be any smoother.
const least = 320000;
const step = 0.6;
const sampleSize = 12;

// Browsers without a graphics processor draw in software. They get the same
// scene with smaller shadows and no extra detail for still views.
export function limited(renderer: WebGLRenderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(
    gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  );
  return (
    /swiftshader|llvmpipe|software|basic render/i.test(name) ||
    renderer.capabilities.maxTextureSize < 8192
  );
}

export function pace(start = 1) {
  // Shares of the full size, from 1 down. Zero marks an unknown bound.
  let share = start,
    highest = 1,
    lowest = 0,
    last = 0,
    before = 0,
    gaps: number[] = [];
  return {
    pixels(time: number, full: number) {
      const gap = time - last;
      // Long gaps are pauses or hidden tabs, not a frame rate.
      if (last && gap > 0 && gap < 1000) gaps.push(gap);
      last = time;
      if (gaps.length === sampleSize) {
        const typical = gaps.sort((a, b) => a - b)[sampleSize / 2];
        gaps = [];
        const smaller = share * step;
        if (before && typical > before * 0.85) {
          // The last step down did not help. Undo it and stop there.
          share = lowest = share / step;
          before = 0;
        } else if (
          typical > 36 &&
          smaller >= lowest &&
          full * share > least * 1.05
        ) {
          share = highest = smaller;
          before = typical;
        } else {
          before = 0;
          if (typical < 19) share = Math.min(highest, share / step);
        }
      }
      return Math.min(full, Math.max(least, full * share));
    },
    rest() {
      last = before = 0;
      gaps = [];
    },
  };
}
