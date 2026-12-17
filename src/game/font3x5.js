/**
 * font3x5.js
 * A tiny 3×5 bitmap font for signs and the dialogue box.
 *
 * WHY a bitmap font:
 * Browser text antialiases. Filling exact pixels keeps the friary sign
 * and the dialogue box on the same integer grid as the tiles.
 * Each glyph is 3 wide and 5 tall. Drawing adds a 1px gap (advance 4).
 */

/** @type {Record<string, string[]>} */
export const FONT_3X5 = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  J: ["001", "001", "001", "101", "010"],
  K: ["101", "110", "100", "110", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "101", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  Q: ["010", "101", "101", "011", "001"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "011"],
  V: ["101", "101", "101", "010", "010"],
  W: ["101", "101", "101", "111", "101"],
  X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
  Z: ["111", "001", "010", "100", "111"],
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["110", "001", "010", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "110"],
  "6": ["011", "100", "111", "101", "010"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "010", "101", "111"],
  "9": ["010", "101", "111", "001", "110"],
  ".": ["000", "000", "000", "000", "010"],
  ",": ["000", "000", "000", "010", "100"],
  ":": ["000", "010", "000", "010", "000"],
  "'": ["010", "010", "000", "000", "000"],
  "!": ["010", "010", "010", "000", "010"],
  "?": ["111", "001", "010", "000", "010"],
  "-": ["000", "000", "111", "000", "000"],
  " ": ["000", "000", "000", "000", "000"],
};

export const GLYPH_W = 3;
export const GLYPH_H = 5;

/** 3px glyph + 1px gap. The last glyph's gap is not part of the ink width. */
export function textPixelWidth(text, scale = 1) {
  const n = String(text || "").length;
  if (!n) return 0;
  return (n * (GLYPH_W + 1) - 1) * scale;
}

const PUNCT = {
  "“": "'",
  "”": "'",
  "‘": "'",
  "’": "'",
  "\"": "'",
  "—": "-",
  "–": "-",
  ";": ",",
};

/**
 * Draw uppercase text. `fill(x, y, w, h, color)` stamps pixels.
 * Unknown marks become a blank advance so a missing glyph cannot
 * smash the next letter into this one.
 */
export function blitText(fill, text, x, y, color, scale = 1) {
  const advance = (GLYPH_W + 1) * scale;
  let cx = x;
  const raw = String(text || "");
  for (const ch of raw) {
    const mapped = PUNCT[ch] || ch.toUpperCase();
    const rows = FONT_3X5[mapped];
    if (rows) {
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < GLYPH_W; rx += 1) {
          if (row[rx] === "1") {
            fill(cx + rx * scale, y + ry * scale, scale, scale, color);
          }
        }
      });
    }
    cx += advance;
  }
}

/**
 * Word-wrap to a character count. Used by the dialogue box so a long
 * sentence breaks on spaces instead of running off the frame.
 */
export function wrapText(text, maxChars) {
  const limit = Math.max(1, maxChars | 0);
  const words = String(text || "").split(/\s+/).filter(Boolean);
  /** @type {string[]} */
  const lines = [];
  let cur = "";
  for (const word of words) {
    if (!cur) {
      cur = word;
      continue;
    }
    if (`${cur} ${word}`.length <= limit) cur = `${cur} ${word}`;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}
