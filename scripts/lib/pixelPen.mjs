/**
 * pixelPen.mjs
 * Tiny RGBA pixel pen for Sanctus art sheets (Node, no canvas).
 *
 * WHY this exists:
 * CJ wants Pokémon Yellow–style discipline — flat 4-colour shapes baked
 * into ImageData-like buffers, then scaled with nearest-neighbour.
 * Marathon City's pixelPen.js is the *technique* reference (write RGBA,
 * bake once). We do NOT copy its cities, palettes, or logos.
 *
 * A pen holds one picture buffer. You put() pixels or blit() string maps
 * that use palette indices ('0','1','2','3', '.' = empty).
 */

/**
 * Parse "#RRGGBB" into [r,g,b] (0–255).
 * @param {string} h
 * @returns {[number, number, number]}
 */
export function hexToRgb(h) {
  const s = h.startsWith("#") ? h.slice(1) : h;
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

/**
 * Format [r,g,b] as "#RRGGBB" (always lowercase for deterministic labels).
 * @param {[number, number, number]|number[]} rgb
 */
export function rgbToHex(rgb) {
  return (
    "#" +
    rgb
      .map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Create an empty RGBA buffer (all zeros = fully transparent).
 * @param {number} width
 * @param {number} height
 */
export function createBuffer(width, height) {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  };
}

/**
 * Create a pen that draws into an existing buffer (or a new one).
 * @param {number} width
 * @param {number} height
 * @param {{ width: number, height: number, data: Uint8ClampedArray }} [buffer]
 */
export function createPen(width, height, buffer) {
  const img = buffer || createBuffer(width, height);
  const { data } = img;

  /** Write one opaque pixel. Coordinates are rounded to whole numbers. */
  function put(x, y, rgb, alpha = 255) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= width || y >= height || !rgb) return;
    const i = (y * width + x) * 4;
    data[i] = rgb[0];
    data[i + 1] = rgb[1];
    data[i + 2] = rgb[2];
    data[i + 3] = alpha;
  }

  /** Fill a solid rectangle (inclusive of edges via width/height). */
  function fillRect(x, y, w, h, rgb, alpha = 255) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let row = 0; row < h; row += 1) {
      for (let col = 0; col < w; col += 1) {
        put(x0 + col, y0 + row, rgb, alpha);
      }
    }
  }

  /**
   * Bake a string-map grid into the buffer at (ox, oy).
   * Each character is a palette index: '0'..'3' (or more), '.' / ' ' = skip.
   *
   * WHY string maps: CJ can edit the silhouette in the source file and
   * re-run `npm run art:sheets` — no image editor required for drafts.
   *
   * @param {string[]} rows
   * @param {string[]} paletteHex  index 0 = lightest, last often = ink
   * @param {number} [ox]
   * @param {number} [oy]
   * @param {{ mirrorX?: boolean }} [opts]
   */
  function blitMap(rows, paletteHex, ox = 0, oy = 0, opts = {}) {
    const colors = paletteHex.map(hexToRgb);
    const mirrorX = Boolean(opts.mirrorX);
    const w = rows[0]?.length || 0;
    for (let y = 0; y < rows.length; y += 1) {
      const row = rows[y];
      for (let x = 0; x < row.length; x += 1) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const idx = ch >= "0" && ch <= "9" ? ch.charCodeAt(0) - 48 : -1;
        if (idx < 0 || idx >= colors.length) continue;
        const dx = mirrorX ? w - 1 - x : x;
        put(ox + dx, oy + y, colors[idx]);
      }
    }
  }

  /** Copy another buffer onto this one (skips transparent source pixels). */
  function blitBuffer(src, ox = 0, oy = 0) {
    for (let y = 0; y < src.height; y += 1) {
      for (let x = 0; x < src.width; x += 1) {
        const si = (y * src.width + x) * 4;
        if (src.data[si + 3] === 0) continue;
        put(ox + x, oy + y, [src.data[si], src.data[si + 1], src.data[si + 2]], src.data[si + 3]);
      }
    }
  }

  return {
    width,
    height,
    data,
    buffer: img,
    put,
    fillRect,
    blitMap,
    blitBuffer,
  };
}

/**
 * Nearest-neighbour scale. Whole-number scale only — that is what keeps
 * pixels crisp (no half-pixel blending).
 * @param {{ width: number, height: number, data: Uint8ClampedArray }} src
 * @param {number} scale  must be a positive integer
 */
export function scaleNearest(src, scale) {
  const s = scale | 0;
  if (s < 1) throw new Error("scaleNearest needs a whole-number scale >= 1");
  const dw = src.width * s;
  const dh = src.height * s;
  const out = createBuffer(dw, dh);
  for (let y = 0; y < dh; y += 1) {
    const sy = Math.floor(y / s);
    for (let x = 0; x < dw; x += 1) {
      const sx = Math.floor(x / s);
      const si = (sy * src.width + sx) * 4;
      const di = (y * dw + x) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = src.data[si + 3];
    }
  }
  return out;
}

/**
 * Count unique opaque RGB colours in a buffer (ignores alpha 0).
 * Used by tests to enforce the 4-colour discipline per asset.
 * @param {{ width: number, height: number, data: Uint8ClampedArray }} buf
 */
export function countOpaqueColors(buf) {
  const set = new Set();
  const { data, width, height } = buf;
  for (let i = 0; i < width * height; i += 1) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    set.add((data[o] << 16) | (data[o + 1] << 8) | data[o + 2]);
  }
  return set.size;
}

/**
 * Bake a string map into a fresh buffer sized to the grid.
 * @param {string[]} rows
 * @param {string[]} paletteHex
 * @param {{ mirrorX?: boolean }} [opts]
 */
export function bakeMap(rows, paletteHex, opts = {}) {
  const h = rows.length;
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const pen = createPen(w, h);
  pen.blitMap(rows, paletteHex, 0, 0, opts);
  return pen.buffer;
}

/**
 * Simple FNV-1a style hash of pixel bytes — stable across runs for tests.
 * @param {Uint8ClampedArray|Uint8Array} data
 */
export function pixelHash(data) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < data.length; i += 1) {
    h ^= data[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
