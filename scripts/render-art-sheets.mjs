/**
 * render-art-sheets.mjs
 * Deterministic Node script that bakes Sanctus PNG contact sheets.
 *
 * WHY art sheets before game code:
 * CJ approves the look first (Yellow-style 4-colour discipline). Game
 * rendering ports these specs later. This PR does not change Pixi draw code.
 *
 * Run:  npm run art:sheets
 * Out:  docs/art/*.png  (also committed)
 *
 * Technique: string maps → pixel pen RGBA → nearest-neighbour ×4 → PNG.
 * Marathon City / Brick City are read-only technique references only.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  createPen,
  createBuffer,
  bakeMap,
  scaleNearest,
  hexToRgb,
  countOpaqueColors,
  pixelHash,
} from "./lib/pixelPen.mjs";
import { encodePng } from "./lib/pngEncode.mjs";
import { drawText, drawChar } from "./lib/font8.mjs";
import {
  SHEET,
  AREA_PALETTES,
  SPRITE_PALETTES,
  UI_PALETTE,
  TITLE_PALETTE,
  EMBLEM_PALETTE,
  allPalettes,
  paletteById,
} from "./lib/palettes.mjs";
import { TILES, TREE_2X2 } from "./lib/tiles.mjs";
import {
  FRIARY,
  CHAPEL,
  HOUSE_A,
  HOUSE_B,
  ALTAR,
  OUR_LADY,
  CANDLES,
  PEW,
  BUILD_YARD,
} from "./lib/buildings.mjs";
import { CHARACTERS, FRAME_ORDER, OPTION_A_PLAYER } from "./lib/characters.mjs";
import {
  EMBLEMS,
  drawDialogueBox,
  drawStartMenu,
  bakeTitleScreen,
  bakeCallingMock,
  friaryDialogueLines,
} from "./lib/uiArt.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "docs", "art");

/** Whole-number display scale for every sheet (logical → PNG pixels). */
export const SHEET_SCALE = 4;

const ink = hexToRgb(SHEET.ink);
const muted = hexToRgb(SHEET.muted);
const bg = hexToRgb(SHEET.bg);
const panel = hexToRgb(SHEET.panel);
const line = hexToRgb(SHEET.line);

/**
 * Pad all rows of a map to equal width (trailing '.').
 * @param {string[]} rows
 */
function normalizeRows(rows) {
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map((r) => r.padEnd(w, "."));
}

/**
 * @param {string[]} rows
 * @param {string[]} palette
 * @param {{ mirrorX?: boolean }} [opts]
 */
function bake(rows, palette, opts) {
  return bakeMap(normalizeRows(rows), palette, opts);
}

/**
 * Label helper — 8px font in sheet ink.
 * @param {ReturnType<typeof createPen>} pen
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {[number,number,number]} [color]
 */
function label(pen, text, x, y, color = ink) {
  drawText(pen, text, x, y, color);
}

/**
 * Finish a logical sheet: scale ×4, encode PNG, return metadata.
 * @param {string} name
 * @param {{ width: number, height: number, data: Uint8ClampedArray }} logical
 */
function finish(name, logical) {
  const scaled = scaleNearest(logical, SHEET_SCALE);
  const png = encodePng(scaled.width, scaled.height, scaled.data);
  return {
    name,
    file: `${name}.png`,
    logicalWidth: logical.width,
    logicalHeight: logical.height,
    width: scaled.width,
    height: scaled.height,
    rgba: scaled.data,
    logical,
    png,
    hash: pixelHash(scaled.data),
  };
}

/** 1) Palettes sheet */
export function buildPalettesSheet() {
  const groups = [
    { title: "Area palettes", list: AREA_PALETTES },
    { title: "Sprite palettes", list: SPRITE_PALETTES },
    { title: "UI / Title / Emblem", list: [UI_PALETTE, TITLE_PALETTE, EMBLEM_PALETTE] },
  ];
  const sw = 28;
  const sh = 28;
  const gap = 8;
  const rowH = 56;
  const left = 12;
  let y = 28;
  const width = 360;
  let height = 40;
  for (const g of groups) {
    height += 20 + g.list.length * rowH + 12;
  }
  const pen = createPen(width, height);
  pen.fillRect(0, 0, width, height, bg);
  label(pen, "SANCTUS palettes (4 colours each)", 12, 8);

  for (const g of groups) {
    label(pen, g.title, left, y, muted);
    y += 16;
    for (const pal of g.list) {
      pen.fillRect(left, y, width - 24, rowH - 8, panel);
      label(pen, pal.label, left + 6, y + 4);
      pal.colors.forEach((hex, i) => {
        const x = left + 6 + i * (sw + gap + 40);
        pen.fillRect(x, y + 18, sw, sh, hexToRgb(hex));
        pen.fillRect(x, y + 18, sw, 1, ink);
        pen.fillRect(x, y + 18 + sh - 1, sw, 1, ink);
        pen.fillRect(x, y + 18, 1, sh, ink);
        pen.fillRect(x + sw - 1, y + 18, 1, sh, ink);
        label(pen, hex.toLowerCase(), x + sw + 4, y + 26);
      });
      y += rowH;
    }
    y += 8;
  }
  return finish("palettes", pen.buffer);
}

/** 2) Tiles sheet */
export function buildTilesSheet() {
  const cell = 16;
  const cols = 4;
  const items = [...TILES, TREE_2X2];
  const rows = Math.ceil(items.length / cols);
  // Extra horizontal room so labels like "flower bed A" are not clipped.
  const cellPitchX = 100;
  const cellPitchY = 80;
  const width = 24 + cols * cellPitchX;
  const height = 36 + rows * cellPitchY + 40;
  const pen = createPen(width, height);
  pen.fillRect(0, 0, width, height, bg);
  label(pen, "SANCTUS tiles (16px cells, calm flats)", 12, 8);

  items.forEach((tile, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 16 + col * cellPitchX;
    const y = 28 + row * cellPitchY;
    const pal = paletteById(tile.paletteId);
    const baked = bake(tile.rows, pal.colors);
    pen.fillRect(x - 2, y - 2, baked.width + 4, baked.height + 4, panel);
    pen.blitBuffer(baked, x, y);
    label(pen, tile.label, x, y + baked.height + 4);
  });

  // WHY show 16px rule: future port maps one tile → one cell at Option B.
  label(pen, `cell ${cell}px  ·  no dither / no mortar noise`, 12, height - 16, muted);
  return finish("tiles", pen.buffer);
}

/** 3) Buildings sheet */
export function buildBuildingsSheet() {
  const pieces = [
    FRIARY,
    CHAPEL,
    HOUSE_A,
    HOUSE_B,
    ALTAR,
    OUR_LADY,
    CANDLES,
    PEW,
  ];
  let y = 28;
  const width = 420;
  let height = 40;
  for (const b of pieces) {
    const rows = normalizeRows(b.rows);
    height += rows.length + 28;
  }
  const pen = createPen(width, Math.max(height, 200));
  pen.fillRect(0, 0, width, pen.height, bg);
  label(pen, "SANCTUS buildings (multi-tile, pitched roofs)", 12, 8);

  for (const b of pieces) {
    const baked = bake(b.rows, b.palette);
    label(pen, b.label, 12, y);
    y += 12;
    pen.fillRect(12, y, baked.width + 4, baked.height + 4, panel);
    pen.blitBuffer(baked, 14, y + 2);
    y += baked.height + 16;
  }
  return finish("buildings", pen.buffer);
}

/** 4) Characters sheet */
export function buildCharactersSheet() {
  const frameW = 16;
  const frameH = 24;
  const colW = 22;
  const blockW = 8 * colW + 24;
  const width = 20 + CHARACTERS.length * blockW;
  const height = 48 + 40;
  const pen = createPen(Math.max(width, 640), 120);
  pen.fillRect(0, 0, pen.width, pen.height, bg);
  label(pen, "SANCTUS characters (16x24, hood as shape, side mirrored)", 12, 8);
  label(pen, "frames: down stand/step  up stand/step  side stand/step + mirror", 12, 20, muted);

  CHARACTERS.forEach((ch, ci) => {
    const pal = paletteById(ch.paletteId);
    const bx = 12 + ci * blockW;
    let x = bx;
    label(pen, ch.label, bx, 36);
    FRAME_ORDER.forEach((fid) => {
      const rows = ch.frames[fid];
      const baked = bake(rows, pal.colors);
      pen.blitBuffer(baked, x, 48);
      x += colW;
      if (fid.startsWith("side-")) {
        const mirrored = bake(rows, pal.colors, { mirrorX: true });
        pen.blitBuffer(mirrored, x, 48);
        x += colW;
      }
    });
  });

  // Grow height if needed — recreate with measured size
  const logical = createBuffer(pen.width, 48 + frameH + 16);
  logical.data.set(pen.data.subarray(0, logical.data.length));
  // Simpler: just use the pen buffer as-is
  return finish("characters", pen.buffer);
}

/** 5) UI sheet */
export function buildUiSheet() {
  const width = 340;
  const height = 520;
  const pen = createPen(width, height);
  pen.fillRect(0, 0, width, height, bg);
  label(pen, "SANCTUS UI (pixel-grid dialogue + menus)", 12, 8);

  // Dialogue box demo
  label(pen, "Dialogue box", 12, 28, muted);
  const lines = friaryDialogueLines(288);
  drawDialogueBox(pen, 8, 44, 320, 52, {
    speaker: "You",
    lines,
    showArrow: true,
  });

  // Start menu
  label(pen, "Start menu", 12, 110, muted);
  drawStartMenu(pen, 12, 124);

  // Font sample
  label(pen, "8px bitmap font", 140, 110, muted);
  const sample =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ  abcdefghijklmnopqrstuvwxyz  0123456789  !?.,'-";
  let fx = 140;
  let fy = 124;
  for (const ch of sample) {
    if (fx > width - 20) {
      fx = 140;
      fy += 10;
    }
    drawChar(pen, ch, fx, fy, ink);
    fx += 8;
  }

  // Title mock (at logical 160×144, placed on sheet)
  label(pen, "Title screen mock", 12, 220, muted);
  const title = bakeTitleScreen(160, 144);
  pen.blitBuffer(title, 12, 234);

  // Calling emblems
  label(pen, "Choose Your Calling emblems (16x16)", 12, 390, muted);
  const calling = bakeCallingMock(320, 100);
  pen.blitBuffer(calling, 8, 404);

  return finish("ui", pen.buffer);
}

/**
 * Compose friary yard mock at 320×288 from tiles + buildings + characters.
 */
export function buildFriaryYardMock() {
  const W = 320;
  const H = 288;
  const pen = createPen(W, H);
  const yard = paletteById("friary-yard").colors;
  const grass = TILES.find((t) => t.id === "grass");
  const path = TILES.find((t) => t.id === "path");
  const hedge = TILES.find((t) => t.id === "hedge");
  const flowerA = TILES.find((t) => t.id === "flower-a");
  const bench = TILES.find((t) => t.id === "bench");
  const sign = TILES.find((t) => t.id === "sign");

  // Fill grass
  for (let ty = 0; ty < 18; ty += 1) {
    for (let tx = 0; tx < 20; tx += 1) {
      pen.blitMap(grass.rows, yard, tx * 16, ty * 16);
    }
  }
  // Path strip
  for (let tx = 4; tx < 16; tx += 1) {
    pen.blitMap(path.rows, yard, tx * 16, 12 * 16);
    pen.blitMap(path.rows, yard, tx * 16, 13 * 16);
  }
  for (let ty = 8; ty < 14; ty += 1) {
    pen.blitMap(path.rows, yard, 9 * 16, ty * 16);
    pen.blitMap(path.rows, yard, 10 * 16, ty * 16);
  }

  // Friary building near top
  const friary = bake(FRIARY.rows, BUILD_YARD);
  pen.blitBuffer(friary, 16, 8);

  // Chapel to the right
  const chapel = bake(CHAPEL.rows, CHAPEL.palette);
  pen.blitBuffer(chapel, 220, 24);

  // Hedge / flowers / bench / sign / tree
  pen.blitMap(hedge.rows, yard, 16, 160);
  pen.blitMap(hedge.rows, yard, 32, 160);
  pen.blitMap(flowerA.rows, yard, 48, 168);
  pen.blitMap(bench.rows, yard, 80, 176);
  pen.blitMap(sign.rows, yard, 180, 160);
  const tree = bake(TREE_2X2.rows, yard);
  pen.blitBuffer(tree, 270, 150);

  // Characters
  const servant = CHARACTERS.find((c) => c.id === "local-servant");
  const player = CHARACTERS.find((c) => c.id === "player-street");
  const garden = CHARACTERS.find((c) => c.id === "brother-garden");
  pen.blitBuffer(
    bake(servant.frames["down-stand"], paletteById(servant.paletteId).colors),
    148,
    120,
  );
  pen.blitBuffer(
    bake(player.frames["up-stand"], paletteById(player.paletteId).colors),
    148,
    175,
  );
  pen.blitBuffer(
    bake(garden.frames["side-stand"], paletteById(garden.paletteId).colors),
    64,
    140,
  );

  // Dialogue overlay
  const lines = friaryDialogueLines(292);
  drawDialogueBox(pen, 4, H - 56, W - 8, 52, {
    speaker: "You",
    lines,
    showArrow: true,
  });

  return finish("mock-friary-yard", pen.buffer);
}

/**
 * Option A (160×144 @ integer scale) vs Option B (320×288, 16px cells).
 * Same scene idea; A uses 8px cells + 16×16 chars (Yellow-faithful).
 */
export function buildOptionCompareSheet() {
  const yard = paletteById("friary-yard").colors;
  const grassRgb = hexToRgb(yard[1]);
  const tuftRgb = hexToRgb(yard[2]);

  // --- Option A: 160×144, 8px cells ---
  const a = createPen(160, 144);
  for (let ty = 0; ty < 18; ty += 1) {
    for (let tx = 0; tx < 20; tx += 1) {
      a.fillRect(tx * 8, ty * 8, 8, 8, grassRgb);
      // One tuft per few cells — still calm at Yellow scale.
      if ((tx + ty * 3) % 7 === 0) a.put(tx * 8 + 3, ty * 8 + 4, tuftRgb);
    }
  }
  // Coarse friary (authored for 8px cells): pitched roof + door
  const roof = hexToRgb(BUILD_YARD[2]);
  const wall = hexToRgb(BUILD_YARD[1]);
  const inkB = hexToRgb(BUILD_YARD[3]);
  const door = hexToRgb(BUILD_YARD[0]);
  a.fillRect(24, 16, 72, 8, roof);
  a.fillRect(20, 24, 80, 32, wall);
  a.fillRect(20, 24, 80, 1, inkB);
  a.fillRect(20, 24, 1, 32, inkB);
  a.fillRect(99, 24, 1, 32, inkB);
  a.fillRect(20, 55, 80, 1, inkB);
  a.fillRect(52, 40, 12, 16, inkB);
  a.fillRect(54, 42, 8, 12, door);
  a.fillRect(36, 32, 6, 6, inkB);
  a.fillRect(78, 32, 6, 6, inkB);
  a.blitMap(OPTION_A_PLAYER.down, paletteById("street-clothes").colors, 72, 72);
  drawText(a, "Option A", 4, 4, ink);
  drawText(a, "160x144", 4, 132, muted);

  // --- Option B: 320×288, 16px cells, 16×24 chars ---
  const bFull = createPen(320, 288);
  const grass = TILES.find((t) => t.id === "grass");
  for (let ty = 0; ty < 18; ty += 1) {
    for (let tx = 0; tx < 20; tx += 1) {
      bFull.blitMap(grass.rows, yard, tx * 16, ty * 16);
    }
  }
  bFull.blitBuffer(bake(FRIARY.rows, BUILD_YARD), 40, 20);
  const player = CHARACTERS.find((c) => c.id === "player-street");
  bFull.blitBuffer(
    bake(player.frames["down-stand"], paletteById(player.paletteId).colors),
    152,
    160,
  );
  drawText(bFull, "Option B", 8, 8, ink);
  drawText(bFull, "320x288  16px cells  16x24 chars", 8, 272, muted);

  // A shown at 2× so both panels are 320×288 — fair side-by-side.
  const a2 = scaleNearest(a.buffer, 2);
  const gap = 12;
  const header = 36;
  const sheetW = 320 + gap + 320 + 24;
  const sheetH = header + 288 + 24;
  const sheet = createPen(sheetW, sheetH);
  sheet.fillRect(0, 0, sheetW, sheetH, bg);
  label(sheet, "Option A (Yellow-faithful) vs Option B (more detail, same 4-colour rule)", 12, 10);
  label(sheet, "A: 160x144 logic shown at 2x integer scale", 12, 22, muted);
  sheet.blitBuffer(a2, 12, header);
  sheet.blitBuffer(bFull.buffer, 12 + 320 + gap, header);
  return finish("option-a-vs-b", sheet.buffer);
}

/** Build every sheet (pure — no disk I/O). */
export function buildAllSheets() {
  return [
    buildPalettesSheet(),
    buildTilesSheet(),
    buildBuildingsSheet(),
    buildCharactersSheet(),
    buildUiSheet(),
    buildFriaryYardMock(),
    buildOptionCompareSheet(),
  ];
}

/**
 * Collect bakeable assets for palette-limit tests.
 * Each asset must use ≤4 opaque colours.
 */
export function listAssetBakes() {
  const assets = [];
  for (const t of TILES) {
    const pal = paletteById(t.paletteId).colors;
    assets.push({ id: t.id, buffer: bake(t.rows, pal) });
  }
  assets.push({ id: TREE_2X2.id, buffer: bake(TREE_2X2.rows, paletteById(TREE_2X2.paletteId).colors) });
  for (const b of [FRIARY, CHAPEL, HOUSE_A, HOUSE_B, ALTAR, OUR_LADY, CANDLES, PEW]) {
    assets.push({ id: b.id, buffer: bake(b.rows, b.palette) });
  }
  for (const ch of CHARACTERS) {
    const pal = paletteById(ch.paletteId).colors;
    for (const fid of FRAME_ORDER) {
      assets.push({ id: `${ch.id}:${fid}`, buffer: bake(ch.frames[fid], pal) });
    }
  }
  for (const em of EMBLEMS) {
    assets.push({ id: `emblem:${em.id}`, buffer: bake(em.rows, EMBLEM_PALETTE.colors) });
  }
  return assets;
}

export { countOpaqueColors, allPalettes, pixelHash };

/** CLI: write PNGs into docs/art/ */
function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const sheets = buildAllSheets();
  for (const s of sheets) {
    const dest = path.join(OUT_DIR, s.file);
    fs.writeFileSync(dest, s.png);
    console.log(`wrote ${path.relative(ROOT, dest)}  ${s.width}x${s.height}  hash=${s.hash}`);
  }
  console.log(`done — ${sheets.length} sheets at ${SHEET_SCALE}x nearest-neighbour`);
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main();
}
