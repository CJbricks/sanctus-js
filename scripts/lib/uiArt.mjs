/**
 * uiArt.mjs
 * Dialogue box, Start menu, title mock, and Choose Your Calling emblems.
 *
 * Dialogue: Yellow layout — full width at the bottom, 2 text lines,
 * blinking-arrow frame, speaker-name tab. Thin double-line rounded frame,
 * light fill, 1-bit font on the same pixel grid as the art.
 *
 * Emblems are original Christian images (not real order coats of arms):
 * Wolf of Gubbio, dog with torch, clasped hands.
 */

import { createPen, bakeMap, hexToRgb } from "./pixelPen.mjs";
import { drawText, drawChar, wrapText } from "./font8.mjs";
import { UI_PALETTE, TITLE_PALETTE, EMBLEM_PALETTE } from "./palettes.mjs";

/** 16×16 Franciscan emblem — calm Wolf of Gubbio. */
export const EMBLEM_WOLF = [
  "................",
  "....333333......",
  "...32222223.....",
  "..3220000223....",
  "..3201111023....",
  "..3201111023....",
  "...30111103.....",
  "....300003......",
  "...32222223.....",
  "..3222222223....",
  "..3222222223....",
  "...32222223.....",
  "...32....23.....",
  "...33....33.....",
  "................",
  "................",
];

/** 16×16 Dominican emblem — dog with a lit torch. */
export const EMBLEM_DOG = [
  "................",
  "..........0.....",
  ".........010....",
  "..........0.....",
  "....3333..1.....",
  "...322223.1.....",
  "..3200023.1.....",
  "..3201103.3.....",
  "..3201103.......",
  "...301103.......",
  "....3003........",
  "...322223.......",
  "..32222223......",
  "..32....23......",
  "..33....33......",
  "................",
];

/** 16×16 Carmelite emblem — clasped praying hands. */
export const EMBLEM_HANDS = [
  "................",
  "................",
  "...33......33...",
  "..3003....3003..",
  "..30103..30103..",
  "..30100300103...",
  "...301111103....",
  "....3011103.....",
  "....3011103.....",
  "....3011103.....",
  "....3011103.....",
  ".....30003......",
  "......333.......",
  "................",
  "................",
  "................",
];

export const EMBLEMS = [
  { id: "franciscan", label: "Franciscans", rows: EMBLEM_WOLF },
  { id: "dominican", label: "Dominicans", rows: EMBLEM_DOG },
  { id: "carmelite", label: "Carmelites", rows: EMBLEM_HANDS },
];

/**
 * Draw a Yellow-style dialogue box into a pen.
 * @param {ReturnType<typeof createPen>} pen
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {{ speaker?: string, lines: string[], showArrow?: boolean }} content
 */
export function drawDialogueBox(pen, x, y, w, h, content) {
  const [lightest, light, dark, ink] = UI_PALETTE.colors.map(hexToRgb);

  // Outer ink frame
  pen.fillRect(x, y, w, h, ink);
  // Inner light line (double-line look)
  pen.fillRect(x + 1, y + 1, w - 2, h - 2, light);
  // Fill
  pen.fillRect(x + 2, y + 2, w - 4, h - 4, lightest);
  // Soft inner dark edge for the "rounded" pixel corners
  pen.put(x + 2, y + 2, ink);
  pen.put(x + w - 3, y + 2, ink);
  pen.put(x + 2, y + h - 3, ink);
  pen.put(x + w - 3, y + h - 3, ink);

  // Speaker-name tab on the top edge
  if (content.speaker) {
    const tabW = Math.min(w - 16, content.speaker.length * 8 + 12);
    const tabH = 12;
    const tx = x + 10;
    const ty = y - tabH + 2;
    pen.fillRect(tx, ty, tabW, tabH, ink);
    pen.fillRect(tx + 1, ty + 1, tabW - 2, tabH - 2, light);
    pen.fillRect(tx + 2, ty + 2, tabW - 4, tabH - 3, lightest);
    drawText(pen, content.speaker, tx + 4, ty + 2, ink);
  }

  // Two lines of dialogue text
  const textX = x + 10;
  let textY = y + 10;
  for (const line of content.lines.slice(0, 2)) {
    drawText(pen, line, textX, textY, ink);
    textY += 12;
  }

  // Blinking-arrow frame (shown "on" in the mock)
  if (content.showArrow !== false) {
    drawChar(pen, "↓", x + w - 16, y + h - 14, dark);
  }
}

/**
 * Start menu panel with ▶ cursor.
 * @param {ReturnType<typeof createPen>} pen
 * @param {number} x
 * @param {number} y
 */
export function drawStartMenu(pen, x, y) {
  const [lightest, light, dark, ink] = UI_PALETTE.colors.map(hexToRgb);
  const w = 104;
  const h = 72;
  pen.fillRect(x, y, w, h, ink);
  pen.fillRect(x + 1, y + 1, w - 2, h - 2, light);
  pen.fillRect(x + 2, y + 2, w - 4, h - 4, lightest);
  pen.put(x + 2, y + 2, ink);
  pen.put(x + w - 3, y + 2, ink);
  pen.put(x + 2, y + h - 3, ink);
  pen.put(x + w - 3, y + h - 3, ink);

  const items = ["POCKET", "SAVE", "OPTION", "EXIT"];
  items.forEach((label, i) => {
    const iy = y + 10 + i * 14;
    if (i === 0) drawChar(pen, "*", x + 8, iy, ink);
    drawText(pen, label, x + 20, iy, ink);
  });
  // unused dark kept for palette completeness in the sheet region
  void dark;
}

/**
 * Title screen mock: SANCTUS + visible chapel silhouette (contrast colours).
 * No stray cursor squares.
 * @param {number} w
 * @param {number} h
 */
export function bakeTitleScreen(w = 160, h = 144) {
  const pen = createPen(w, h);
  const [skyL, skyM, skyD, skyInk] = TITLE_PALETTE.colors.map(hexToRgb);
  const [c0, c1, c2, c3] = ["#f0e8d0", "#c8b090", "#685848", "#201810"].map(hexToRgb);

  // Sky gradient as flat bands (not a true gradient — 2 sky tones only from the 4)
  pen.fillRect(0, 0, w, h, skyM);
  pen.fillRect(0, 0, w, 40, skyL);
  pen.fillRect(0, h - 36, w, 36, skyD);

  // Chapel silhouette — light stone against mid sky so it actually reads
  const cx = Math.floor(w / 2);
  // Cross
  pen.fillRect(cx - 1, 28, 3, 14, c0);
  pen.fillRect(cx - 5, 32, 11, 3, c0);
  // Bell-cote
  pen.fillRect(cx - 6, 42, 13, 16, c0);
  pen.fillRect(cx - 4, 44, 3, 4, skyInk);
  pen.fillRect(cx + 1, 44, 3, 4, skyInk);
  // Nave
  pen.fillRect(cx - 28, 58, 56, 40, c0);
  pen.fillRect(cx - 28, 58, 56, 4, c1);
  // Door
  pen.fillRect(cx - 6, 78, 12, 20, c3);
  pen.fillRect(cx - 4, 80, 8, 16, c2);
  // Windows
  pen.fillRect(cx - 20, 68, 8, 10, skyInk);
  pen.fillRect(cx + 12, 68, 8, 10, skyInk);

  // Ground strip
  pen.fillRect(0, h - 28, w, 28, ["#78a848"].map(hexToRgb)[0]);
  pen.fillRect(0, h - 28, w, 3, ["#3a6830"].map(hexToRgb)[0]);

  // Title
  drawText(pen, "SANCTUS", cx - textCenter("SANCTUS"), 12, skyInk);
  drawText(pen, "Press A", cx - textCenter("Press A"), h - 20, c0);

  return pen.buffer;
}

function textCenter(s) {
  return Math.floor((s.length * 8) / 2);
}

/**
 * Choose Your Calling mock strip with emblems + labels.
 * @param {number} [w]
 * @param {number} [h]
 */
export function bakeCallingMock(w = 320, h = 120) {
  const pen = createPen(w, h);
  const [lightest, light, , ink] = UI_PALETTE.colors.map(hexToRgb);
  // Outer frame + parchment fill (same double-line idea as dialogue).
  pen.fillRect(0, 0, w, h, ink);
  pen.fillRect(1, 1, w - 2, h - 2, light);
  pen.fillRect(2, 2, w - 4, h - 4, lightest);
  drawText(pen, "Choose Your Calling", 16, 10, ink);

  EMBLEMS.forEach((em, i) => {
    const x = 24 + i * 100;
    const y = 36;
    if (i === 0) drawChar(pen, "*", x - 12, y + 4, ink);
    pen.blitMap(em.rows, EMBLEM_PALETTE.colors, x, y);
    drawText(pen, em.label, x - 8, y + 40, ink);
  });
  return pen.buffer;
}

/**
 * Build dialogue lines for the friary knock line (correct wrap).
 * @param {number} maxWidth
 */
export function friaryDialogueLines(maxWidth = 288) {
  const text =
    "You knock at the door of Our Lady Mary Untier of Knots Friary.";
  return wrapText(text, maxWidth);
}

/** Bake one emblem for palette-count tests. */
export function bakeEmblem(rows) {
  return bakeMap(rows, EMBLEM_PALETTE.colors);
}
