/**
 * scale.js
 * Integer pixel scale for the 320×288 canvas.
 *
 * WHY whole numbers only:
 * A 1.5× CSS stretch lands pixels between device pixels and the browser
 * blurs them. Flooring the fit keeps every tile on the pixel grid.
 */

/**
 * Largest integer multiplier that fits in the space, at least 1.
 * @param {number} availableWidth
 * @param {number} availableHeight
 * @param {number} viewW
 * @param {number} viewH
 */
export function integerPixelScale(availableWidth, availableHeight, viewW, viewH) {
  const w = Math.floor(Number(availableWidth) / viewW);
  const h = Math.floor(Number(availableHeight) / viewH);
  if (!Number.isFinite(w) || !Number.isFinite(h)) return 1;
  return Math.max(1, Math.min(w, h));
}
