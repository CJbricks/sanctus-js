/**
 * viewport.js
 * Desktop and phone sizing for the SANCTUS playfield.
 *
 * WHY this is separate from Pixi:
 * The camera math is pure, so tests can lock the desktop framing
 * without a GPU. The engine and the overworld both call these helpers
 * so the canvas, the zoom, and the camera cannot drift apart.
 *
 * The idea matches Brick City's playfield (full window, integer zoom,
 * nearest-neighbor pixels) without using its colors or scenes.
 * A 32px tile wants about 72 screen pixels. Phones land on 1×.
 * A 1280×800 or 1440×900 desktop lands on 2×, so the courtyard fills
 * the window instead of sitting in a tiny stretched box.
 */

import { integerPixelScale } from "@/lib/scale";

/** Pixi v8 texture filter. Linear would blur every scaled tile. */
export const PIXEL_SCALE_MODE = "nearest";

/**
 * Screen pixels we aim for per tile. 72 is between a phone's 32 and a
 * huge monitor's 128, and it divides cleanly enough for a 32px tile at 2×.
 */
export const TARGET_TILE_PX = 72;

/** Never zoom in so far that the player sees a tiny patch of map. */
export const MIN_TILES_X = 8;
export const MIN_TILES_Y = 6;

/** Highest integer zoom we will consider. */
export const MAX_WORLD_SCALE = 4;

/**
 * Integer world zoom for a canvas of `cssW` × `cssH`.
 * Rejects a zoom that would show fewer than 8 tiles across or 6 down,
 * then picks the candidate closest to TARGET_TILE_PX.
 *
 * @param {number} cssW
 * @param {number} cssH
 * @param {number} [tileSize]
 * @returns {number}
 */
export function chooseWorldScale(cssW, cssH, tileSize = 32) {
  const w = Math.max(1, Number(cssW) || 1);
  const h = Math.max(1, Number(cssH) || 1);
  const tile = Math.max(1, Number(tileSize) || 32);
  let best = 1;
  let bestDist = Infinity;
  for (let candidate = 1; candidate <= MAX_WORLD_SCALE; candidate += 1) {
    const tilePx = candidate * tile;
    const tilesX = w / tilePx;
    const tilesY = h / tilePx;
    if (tilesX < MIN_TILES_X || tilesY < MIN_TILES_Y) continue;
    const dist = Math.abs(tilePx - TARGET_TILE_PX);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

/**
 * Largest integer scale that fits a fixed logical screen (title, calling)
 * inside the canvas. Falls back to 1× so we never shrink with a blurry
 * fraction — a too-small window may letterbox, but pixels stay whole.
 *
 * @param {number} cssW
 * @param {number} cssH
 * @param {number} logicalW
 * @param {number} logicalH
 */
export function fitIntegerScale(cssW, cssH, logicalW, logicalH) {
  // Same whole-number fit as scale.js. Menus stay on a 320×288 board;
  // the overworld uses chooseWorldScale instead, so a desktop can show
  // more of the courtyard than that board.
  return integerPixelScale(
    Math.max(1, Number(cssW) || 1),
    Math.max(1, Number(cssH) || 1),
    Math.max(1, logicalW),
    Math.max(1, logicalH),
  );
}

/**
 * Center a fixed logical screen on the canvas at an integer scale.
 * x/y are whole pixels so the scaled board does not sit on a half pixel.
 *
 * @param {number} cssW
 * @param {number} cssH
 * @param {number} logicalW
 * @param {number} logicalH
 */
export function placeFixedScreen(cssW, cssH, logicalW, logicalH) {
  const scale = fitIntegerScale(cssW, cssH, logicalW, logicalH);
  const drawW = logicalW * scale;
  const drawH = logicalH * scale;
  const w = Math.max(1, Number(cssW) || 1);
  const h = Math.max(1, Number(cssH) || 1);
  return {
    scale,
    x: Math.max(0, Math.round((w - drawW) / 2)),
    y: Math.max(0, Math.round((h - drawH) / 2)),
    drawW,
    drawH,
  };
}

/**
 * Camera offset in world pixels.
 *
 * When the view is smaller than the map, clamp so the player stays
 * centered without showing past the edge.
 * When the view is larger than the whole courtyard, center the map.
 * A negative camera is that even margin — pinning to 0 would shove
 * the map into a corner and leave an ugly empty strip.
 *
 * @param {object} frame
 * @param {number} frame.focusX
 * @param {number} frame.focusY
 * @param {number} frame.viewW
 * @param {number} frame.viewH
 * @param {number} frame.mapPixelW
 * @param {number} frame.mapPixelH
 */
export function frameCamera({
  focusX,
  focusY,
  viewW,
  viewH,
  mapPixelW,
  mapPixelH,
}) {
  const maxX = mapPixelW - viewW;
  const maxY = mapPixelH - viewH;
  const camX = maxX <= 0
    ? maxX / 2
    : Math.min(maxX, Math.max(0, focusX - viewW / 2));
  const camY = maxY <= 0
    ? maxY / 2
    : Math.min(maxY, Math.max(0, focusY - viewH / 2));
  return {
    camX: Math.round(camX),
    camY: Math.round(camY),
  };
}

/**
 * Crisp pixel rules on the canvas element Pixi created.
 * WebGL ignores imageSmoothingEnabled (nearest scaleMode covers that).
 * The canvas renderer uses a 2D context, and that one must be turned off
 * or the GPU-free path blurs the same art.
 *
 * @param {HTMLCanvasElement | { style?: { imageRendering?: string }, getContext?: Function } | null} canvas
 */
export function applyCrispCanvas(canvas) {
  if (!canvas) return;
  if (canvas.style) {
    canvas.style.imageRendering = "pixelated";
  }
  if (typeof canvas.getContext !== "function") return;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.imageSmoothingEnabled = false;
}
