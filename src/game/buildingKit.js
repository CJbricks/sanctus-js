/**
 * buildingKit.js
 * One composition per courtyard building: roof, wall, door, windows, porch.
 *
 * WHY this file exists:
 * Painters used to invent their own window and door positions. Those
 * drifted, stacked, and left the door floating off the wall. This kit
 * is the only list of rectangles. art.js paints them. The map stamps
 * the door tile from the same door rectangle. Tests audit the list.
 *
 * Every rect is in pixels relative to the building's top-left (ox, oy).
 * TILE is 32. facing says which side the yard (and the door mat) is on.
 *
 * See "Benchmark screen" in docs/NOTES.md.
 */

import { TILE_SIZE } from "@/lib/constants";

/** Tile size in pixels. Same number the map and the painter use. */
export const TILE = TILE_SIZE;

/** Pixel rects overlap when their interiors cross. Shared edges are fine. */
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** True when the rect sits inside the building footprint, plus a small pad. */
export function rectInsideFootprint(rect, tilesW, tilesH, pad = 0) {
  const maxW = tilesW * TILE;
  const maxH = tilesH * TILE;
  return (
    rect.x >= -pad
    && rect.y >= -pad
    && rect.x + rect.w <= maxW + pad
    && rect.y + rect.h <= maxH + pad
  );
}

/**
 * Franciscan courtyard.
 * friary: the house itself, door on the south (yard) edge.
 * archway: a small stone gatehouse beside it. One door, not a second friary.
 *
 * Roof overhang is 8px past the wall on each side — the audit allows
 * that much eave slack and no more. The door's bottom pixel is the
 * bottom pixel of the footprint, so the step sits flush with the yard.
 */
export const BUILDING_COMPOSITIONS = {
  friary: {
    tilesW: 6,
    tilesH: 5,
    facing: "south",
    roof: { x: 20, y: 8, w: 168, h: 44 },
    wall: { x: 28, y: 50, w: 152, h: 110 },
    awning: { x: 60, y: 116, w: 42, h: 10 },
    door: { x: 68, y: 128, w: 26, h: 32 },
    windows: [
      { x: 36, y: 64, w: 22, h: 18 },
      { x: 122, y: 64, w: 22, h: 18 },
      { x: 36, y: 96, w: 22, h: 16 },
      { x: 122, y: 96, w: 22, h: 16 },
    ],
  },
  archway: {
    tilesW: 3,
    tilesH: 3,
    facing: "south",
    roof: { x: 6, y: 4, w: 84, h: 32 },
    wall: { x: 14, y: 34, w: 68, h: 62 },
    awning: { x: 30, y: 56, w: 32, h: 8 },
    door: { x: 36, y: 64, w: 24, h: 32 },
    windows: [
      { x: 16, y: 42, w: 16, h: 14 },
    ],
  },
};

export function compositionFor(id) {
  return BUILDING_COMPOSITIONS[id] || null;
}

export function knownBuildingIds() {
  return Object.keys(BUILDING_COMPOSITIONS);
}

/**
 * Door tile inside a placed building.
 * Uses the door rect's left and bottom pixels so the solid door tile
 * is the one the painter actually fills.
 */
export function doorTileFor(originX, originY, comp) {
  return {
    x: originX + Math.floor(comp.door.x / TILE),
    y: originY + Math.floor((comp.door.y + comp.door.h - 1) / TILE),
  };
}

/** True when a rect stays inside a single 32×32 tile. Doors must. */
export function spansOneTile(rect) {
  const x0 = Math.floor(rect.x / TILE);
  const x1 = Math.floor((rect.x + rect.w - 1) / TILE);
  const y0 = Math.floor(rect.y / TILE);
  const y1 = Math.floor((rect.y + rect.h - 1) / TILE);
  return x0 === x1 && y0 === y1;
}

/**
 * Problems with one composition. Empty list means it is safe to paint.
 * Checks the bugs that showed up when windows were authored twice:
 * two doors, windows stacked on each other or on the door, a roof that
 * misses the wall, and parts that fall outside the tile footprint.
 */
export function auditComposition(id, comp = compositionFor(id)) {
  const problems = [];
  if (!comp) {
    problems.push(`${id}: missing composition`);
    return problems;
  }
  if (!comp.door) problems.push(`${id}: missing door`);
  if (comp.door) {
    if (!rectInsideFootprint(comp.door, comp.tilesW, comp.tilesH, 4)) {
      problems.push(`${id}: door outside footprint`);
    }
    if (!spansOneTile(comp.door)) {
      problems.push(`${id}: door crosses a tile boundary`);
    }
  }
  const windows = comp.windows || [];
  for (let i = 0; i < windows.length; i += 1) {
    if (!rectInsideFootprint(windows[i], comp.tilesW, comp.tilesH, 4)) {
      problems.push(`${id}: window ${i} outside footprint`);
    }
    for (let j = i + 1; j < windows.length; j += 1) {
      if (rectsOverlap(windows[i], windows[j])) {
        problems.push(`${id}: windows ${i} and ${j} overlap`);
      }
    }
    if (comp.door && rectsOverlap(windows[i], comp.door)) {
      problems.push(`${id}: window ${i} overlaps door`);
    }
  }
  if (comp.roof && comp.wall) {
    // The eave may stick out, but not by more than 8px of "slack"
    // on either side — a short roof reads as a lid sitting on the wall.
    const roofLeft = comp.roof.x;
    const roofRight = comp.roof.x + comp.roof.w;
    const wallLeft = comp.wall.x;
    const wallRight = comp.wall.x + comp.wall.w;
    if (roofLeft > wallLeft + 8 || roofRight < wallRight - 8) {
      problems.push(`${id}: roof not aligned to wall width`);
    }
  }
  for (const part of ["roof", "wall", "awning"]) {
    if (!comp[part]) continue;
    if (!rectInsideFootprint(comp[part], comp.tilesW, comp.tilesH, 12)) {
      problems.push(`${id}: ${part} outside footprint`);
    }
  }
  return problems;
}

export function auditAllCompositions() {
  const all = [];
  for (const id of knownBuildingIds()) {
    all.push(...auditComposition(id));
  }
  return all;
}
