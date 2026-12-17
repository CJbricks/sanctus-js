/**
 * art.js
 * Offscreen pixel painting for the friary benchmark.
 *
 * The map, the theme, and the building rectangles stay in their own
 * files. This one only fills canvases. Smoothing is off so a 32×32 tile
 * stays a 32×32 tile when Pixi scales it with nearest-neighbor.
 *
 * Nothing here is random speckle. Grass is a base plus a few blade
 * clusters. Stone is staggered courses. The roof is a pitched gable
 * with a lit slope and a shaded slope.
 */

import { TILE, compositionFor } from "@/game/buildingKit";
import { blitText, textPixelWidth } from "@/game/font3x5";
import { paintSprite, SPRITE_H, SPRITE_W } from "@/game/sprites";
import { themeFor } from "@/game/townThemes";

export { SPRITE_H, SPRITE_W };

function canvas2d(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function fill(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Paint the whole yard once. Characters are separate sprites so they
 * can walk without repainting the friary.
 * @param {object} world  FRIARY_MAP from town.js
 */
export function paintWorldCanvas(world) {
  const theme = themeFor(world.themeId || world.id);
  const { canvas, ctx } = canvas2d(world.width * TILE, world.height * TILE);

  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      drawTerrain(ctx, x * TILE, y * TILE, world.tiles[y][x].paint, x, y, theme);
    }
  }
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      const tile = world.tiles[y][x];
      if (tile.id === "building" || tile.id === "door") continue;
      drawProp(ctx, x * TILE, y * TILE, tile.paint, x, y, world, theme);
    }
  }
  for (const building of world.buildings) {
    paintBuilding(ctx, building, theme);
  }
  for (const mat of world.places) {
    paintMat(ctx, mat.tx * TILE, mat.ty * TILE, theme);
  }
  return canvas;
}

function drawTerrain(ctx, px, py, paint, tx, ty, theme) {
  if (paint === "flagstone") drawFlagstone(ctx, px, py, tx, ty, theme);
  else if (paint === "road") drawRoad(ctx, px, py, theme);
  else if (paint === "sidewalk") drawSidewalk(ctx, px, py, tx, theme);
  else drawGrass(ctx, px, py, tx, ty, theme);
}

function drawGrass(ctx, px, py, tx, ty, theme) {
  // Two calm greens, alternating by tile. No one-pixel noise.
  fill(ctx, px, py, TILE, TILE, (tx + ty) % 2 === 0 ? theme.grassA : theme.grassB);
  fill(ctx, px + 18, py + 20, 10, 8, theme.grassShade);
  // Two blade clusters. Each cluster is three short strokes, not speckle.
  const clusters = [
    [[6, 8], [20, 18]],
    [[10, 16], [22, 6]],
    [[8, 22], [18, 10]],
  ];
  for (const [bx, by] of clusters[(Math.abs(tx) + Math.abs(ty)) % 3]) {
    fill(ctx, px + bx, py + by, 2, 7, theme.grassBlade);
    fill(ctx, px + bx + 3, py + by + 2, 2, 5, theme.grassBlade);
    fill(ctx, px + bx + 1, py + by, 2, 3, theme.grassTip);
  }
}

function drawFlagstone(ctx, px, py, tx, ty, theme) {
  fill(ctx, px, py, TILE, TILE, theme.mortar);
  const colors = [theme.stoneA, theme.stoneB, theme.stoneC];
  for (let band = 0; band < 2; band += 1) {
    const by = band * 16;
    const stagger = band % 2 ? 8 : 0;
    for (let col = -1; col < 3; col += 1) {
      const bx = col * 16 + stagger;
      const x0 = Math.max(0, bx + 1);
      const x1 = Math.min(TILE, bx + 15);
      if (x1 <= x0) continue;
      const color = colors[Math.abs(tx + ty + col + band) % 3];
      fill(ctx, px + x0, py + by + 1, x1 - x0, 14, color);
      fill(ctx, px + x0, py + by + 1, x1 - x0, 1, theme.stoneA);
    }
  }
}

function drawRoad(ctx, px, py, theme) {
  fill(ctx, px, py, TILE, TILE, theme.road);
  fill(ctx, px, py + 28, TILE, 4, theme.roadShade);
}

function drawSidewalk(ctx, px, py, tx, theme) {
  fill(ctx, px, py, TILE, TILE, theme.walk);
  fill(ctx, px, py + 15, TILE, 1, theme.mortar);
  fill(ctx, px + (tx % 2) * 16, py, 1, TILE, theme.mortar);
}

function drawProp(ctx, px, py, paint, tx, ty, world, theme) {
  if (paint === "herb") drawHerb(ctx, px, py, theme);
  else if (paint === "cypress") drawCypress(ctx, px, py, theme);
  else if (paint === "olive") drawOlive(ctx, px, py, theme);
  else if (paint === "well") drawWell(ctx, px, py, theme);
  else if (paint === "bench") drawBench(ctx, px, py, theme);
  else if (paint === "wall") drawStoneWall(ctx, px, py, tx, ty, world, theme);
  else if (paint === "ourLady") drawOurLady(ctx, px, py, theme);
  else if (paint === "crucifix") drawWaysideCross(ctx, px, py, theme);
}

function drawHerb(ctx, px, py, theme) {
  fill(ctx, px + 2, py + 8, 28, 20, theme.ink);
  fill(ctx, px + 3, py + 9, 26, 18, theme.wood);
  fill(ctx, px + 5, py + 12, 22, 13, theme.soil);
  const leaves = [[8, 12], [16, 11], [22, 14], [12, 16]];
  leaves.forEach(([lx, ly], i) => {
    fill(ctx, px + lx, py + ly, 6, 5, i % 2 ? theme.olive : theme.cypressLit);
    fill(ctx, px + lx + 1, py + ly, 3, 2, theme.grassTip);
  });
  const flowers = [[10, 13, theme.flowerRose], [18, 12, theme.flowerGold], [14, 17, theme.flowerWhite]];
  for (const [fx, fy, color] of flowers) {
    fill(ctx, px + fx, py + fy, 4, 4, theme.ink);
    fill(ctx, px + fx, py + fy, 3, 3, color);
  }
}

function drawCypress(ctx, px, py, theme) {
  fill(ctx, px + 13, py + 16, 6, 16, theme.ink);
  fill(ctx, px + 14, py + 17, 4, 14, theme.woodDark);
  const tiers = [
    [13, -16, 6, 10],
    [11, -8, 10, 10],
    [9, 0, 14, 10],
    [8, 8, 16, 10],
  ];
  for (const [x, y, w, h] of tiers) {
    fill(ctx, px + x, py + y, w, h, theme.ink);
    fill(ctx, px + x + 1, py + y + 1, w - 2, h - 2, theme.cypress);
    fill(ctx, px + x + 2, py + y + 2, 3, h - 4, theme.cypressLit);
  }
}

function drawOlive(ctx, px, py, theme) {
  fill(ctx, px + 14, py + 18, 5, 14, theme.ink);
  fill(ctx, px + 15, py + 19, 3, 12, theme.wood);
  fill(ctx, px + 4, py + 10, 24, 14, theme.ink);
  fill(ctx, px + 6, py + 6, 20, 16, theme.ink);
  fill(ctx, px + 5, py + 11, 22, 12, theme.olive);
  fill(ctx, px + 7, py + 7, 18, 14, theme.olive);
  fill(ctx, px + 8, py + 8, 8, 5, theme.oliveLit);
}

function drawWell(ctx, px, py, theme) {
  fill(ctx, px + 6, py + 2, 3, 12, theme.woodDark);
  fill(ctx, px + 23, py + 2, 3, 12, theme.woodDark);
  fill(ctx, px + 6, py + 2, 20, 4, theme.ink);
  fill(ctx, px + 7, py + 3, 18, 2, theme.woodLit);
  fill(ctx, px + 4, py + 10, 24, 18, theme.ink);
  fill(ctx, px + 5, py + 11, 22, 16, theme.stoneB);
  fill(ctx, px + 6, py + 12, 20, 3, theme.stoneA);
  fill(ctx, px + 8, py + 16, 16, 10, theme.ink);
  fill(ctx, px + 9, py + 17, 14, 8, theme.glass);
  fill(ctx, px + 11, py + 18, 5, 3, theme.glassLit);
}

function drawBench(ctx, px, py, theme) {
  fill(ctx, px + 3, py + 8, 26, 5, theme.ink);
  fill(ctx, px + 4, py + 9, 24, 3, theme.wood);
  fill(ctx, px + 4, py + 9, 24, 1, theme.woodLit);
  fill(ctx, px + 3, py + 14, 26, 6, theme.ink);
  fill(ctx, px + 4, py + 15, 24, 4, theme.wood);
  fill(ctx, px + 4, py + 15, 24, 1, theme.woodLit);
  fill(ctx, px + 4, py + 18, 4, 10, theme.ink);
  fill(ctx, px + 24, py + 18, 4, 10, theme.ink);
  fill(ctx, px + 5, py + 19, 2, 8, theme.woodDark);
  fill(ctx, px + 25, py + 19, 2, 8, theme.woodDark);
}

function drawStoneWall(ctx, px, py, tx, ty, world, theme) {
  const left = world.tiles[ty]?.[tx - 1]?.paint === "wall";
  const right = world.tiles[ty]?.[tx + 1]?.paint === "wall";
  const x0 = left ? 0 : 2;
  const x1 = right ? TILE : TILE - 2;
  // Capstone, then two courses. Tall enough to read as a low wall, not a stripe.
  fill(ctx, px + x0, py + 4, x1 - x0, 8, theme.ink);
  fill(ctx, px + x0, py + 5, x1 - x0, 6, theme.stoneA);
  fill(ctx, px + x0, py + 5, Math.min(6, x1 - x0), 2, theme.plasterLit);
  paintMasonry(ctx, px, py + 12, TILE, 20, theme);
}

/**
 * Our Lady as a small veiled figure on a plinth. Scenery only —
 * no face gag, and nothing here can be picked up.
 */
function drawOurLady(ctx, px, py, theme) {
  fill(ctx, px + 6, py + 22, 20, 10, theme.ink);
  fill(ctx, px + 7, py + 23, 18, 8, theme.stoneA);
  fill(ctx, px + 8, py + 28, 16, 3, theme.stoneC);
  fill(ctx, px + 10, py + 6, 12, 18, theme.ink);
  fill(ctx, px + 11, py + 7, 10, 16, theme.marian);
  fill(ctx, px + 12, py + 8, 3, 12, theme.marianLit);
  fill(ctx, px + 12, py + 8, 8, 6, theme.plaster);
  fill(ctx, px + 12, py + 8, 8, 1, theme.ink);
  fill(ctx, px + 15, py + 2, 2, 5, theme.flowerGold);
  fill(ctx, px + 13, py + 4, 6, 2, theme.flowerGold);
}

/** A wayside cross. Wood and a stone base — no figure. */
function drawWaysideCross(ctx, px, py, theme) {
  fill(ctx, px + 8, py + 24, 16, 8, theme.ink);
  fill(ctx, px + 9, py + 25, 14, 6, theme.stoneB);
  fill(ctx, px + 13, py + 2, 6, 24, theme.ink);
  fill(ctx, px + 7, py + 8, 18, 6, theme.ink);
  fill(ctx, px + 14, py + 3, 4, 22, theme.wood);
  fill(ctx, px + 8, py + 9, 16, 4, theme.wood);
  fill(ctx, px + 14, py + 3, 1, 22, theme.woodLit);
  fill(ctx, px + 8, py + 9, 16, 1, theme.woodLit);
}

function paintMat(ctx, px, py, theme) {
  // A worn stone landing, not a blank card. Same family as the flagstones.
  fill(ctx, px + 2, py + 6, 28, 22, theme.ink);
  fill(ctx, px + 3, py + 7, 26, 20, theme.mortar);
  fill(ctx, px + 5, py + 9, 10, 7, theme.stoneA);
  fill(ctx, px + 17, py + 9, 10, 7, theme.stoneB);
  fill(ctx, px + 8, py + 18, 16, 7, theme.stoneC);
  fill(ctx, px + 6, py + 10, 8, 2, theme.plasterLit);
}

function paintBuilding(ctx, building, theme) {
  const comp = compositionFor(building.id);
  if (!comp) return;
  const ox = building.x * TILE;
  const oy = building.y * TILE;
  const stone = building.id === "archway";
  paintRoof(ctx, ox, oy, comp.roof, comp.wall, theme);
  paintWall(ctx, ox, oy, comp.wall, theme, stone);
  if (comp.awning) paintPorch(ctx, ox + comp.awning.x, oy + comp.awning.y, comp.awning.w, comp.awning.h, theme);
  for (const win of comp.windows || []) {
    paintWindow(ctx, ox + win.x, oy + win.y, win.w, win.h, theme);
  }
  paintDoor(ctx, ox + comp.door.x, oy + comp.door.y, comp.door.w, comp.door.h, theme);
  if (building.id === "friary") paintBellcote(ctx, ox, oy, comp.wall, theme);
  paintSign(ctx, ox, oy, comp, building.id === "friary" ? "FRIARY" : "PAX", theme);
}

function paintRoof(ctx, ox, oy, roof, wall, theme) {
  const left = ox + roof.x;
  const right = ox + roof.x + roof.w;
  const top = oy + roof.y;
  const bottom = oy + roof.y + roof.h;
  const cx = ox + wall.x + wall.w / 2;
  const ridgeW = Math.max(18, Math.floor(wall.w * 0.22));
  const ridgeLeft = Math.round(cx - ridgeW / 2);
  const height = Math.max(1, bottom - top);
  for (let i = 0; i < height; i += 1) {
    const t = i / (height - 1 || 1);
    const x0 = Math.round(ridgeLeft + (left - ridgeLeft) * t);
    const x1 = Math.round(ridgeLeft + ridgeW + (right - (ridgeLeft + ridgeW)) * t);
    const span = Math.max(1, x1 - x0);
    const y = top + i;
    fill(ctx, x0, y, span, 1, theme.ink);
    if (span <= 2) continue;
    const mid = x0 + Math.floor(span / 2);
    const lit = i % 8 < 4 ? theme.terracottaLit : theme.terracotta;
    const shade = i % 8 < 4 ? theme.terracotta : theme.terracottaShade;
    fill(ctx, x0 + 1, y, mid - x0 - 1, 1, lit);
    fill(ctx, mid, y, x1 - mid - 1, 1, shade);
  }
  fill(ctx, ridgeLeft - 1, top, ridgeW + 2, 3, theme.ink);
  fill(ctx, ridgeLeft, top + 1, ridgeW, 1, theme.terracottaLit);
  fill(ctx, left, bottom - 3, right - left, 3, theme.terracottaDeep);
  fill(ctx, left, bottom - 1, right - left, 1, theme.ink);
}

function paintWall(ctx, ox, oy, wall, theme, stone) {
  const x = ox + wall.x;
  const y = oy + wall.y;
  const w = wall.w;
  const h = wall.h;
  // Buttresses sit just outside the plaster, still inside the footprint.
  fill(ctx, x - 3, y + 10, 4, h - 14, theme.ink);
  fill(ctx, x + w - 1, y + 10, 4, h - 14, theme.ink);
  fill(ctx, x - 2, y + 11, 2, h - 16, theme.stoneC);
  fill(ctx, x + w, y + 11, 2, h - 16, theme.stoneC);

  fill(ctx, x, y, w, h, theme.ink);
  fill(ctx, x + 1, y + 1, w - 2, h - 2, stone ? theme.stoneB : theme.plaster);
  fill(ctx, x + 1, y + 1, 6, h - 2, theme.stoneC);
  fill(ctx, x + w - 7, y + 1, 6, h - 2, theme.stoneC);
  fill(ctx, x + 2, y + 2, 2, h - 4, theme.stoneA);
  fill(ctx, x + w - 5, y + 2, 2, h - 4, theme.stoneA);
  if (!stone) {
    fill(ctx, x + 8, y + 2, w - 16, 2, theme.plasterLit);
    for (let row = 10; row < h - 20; row += 8) {
      fill(ctx, x + 8, y + row, w - 16, 1, theme.plasterCourse);
    }
  } else {
    paintMasonry(ctx, x + 8, y + 4, w - 16, h - 20, theme);
  }
  const foundH = Math.min(16, h - 4);
  paintMasonry(ctx, x + 1, y + h - foundH, w - 2, foundH - 1, theme);
}

function paintMasonry(ctx, x, y, w, h, theme) {
  const colors = [theme.stoneA, theme.stoneB, theme.stoneC];
  const bh = 6;
  for (let row = 0; row < h; row += bh) {
    const alt = Math.floor(row / bh) % 2;
    const offset = alt ? 8 : 0;
    const rowH = Math.min(bh, h - row);
    fill(ctx, x, y + row, w, rowH, theme.mortar);
    for (let col = -16; col < w; col += 16) {
      const bx = col + offset;
      const x0 = Math.max(0, bx);
      const x1 = Math.min(w, bx + 15);
      if (x1 <= x0) continue;
      const color = colors[Math.abs(Math.floor((col + row) / 8)) % 3];
      fill(ctx, x + x0, y + row, x1 - x0, Math.max(1, rowH - 1), color);
    }
  }
}

function paintWindow(ctx, x, y, w, h, theme) {
  // Trim sits just outside the glass rectangle the kit measured.
  fill(ctx, x - 2, y - 2, w + 4, h + 4, theme.woodDark);
  fill(ctx, x - 1, y - 1, w + 2, h + 2, theme.woodLit);
  fill(ctx, x, y, w, h, theme.glass);
  const litH = Math.max(2, Math.floor(h * 0.4));
  fill(ctx, x + 1, y + 1, w - 2, litH, theme.glassLit);
  fill(ctx, x + 1, y + 1 + litH, w - 2, Math.max(1, h - litH - 2), theme.glassMid);
  const mx = x + Math.floor(w / 2) - 1;
  const my = y + Math.floor(h / 2) - 1;
  fill(ctx, mx, y + 1, 2, h - 2, theme.woodLit);
  fill(ctx, x + 1, my, w - 2, 2, theme.woodLit);
  fill(ctx, x + 1, y + 1, 2, 2, "#f7fffe");
}

function paintDoor(ctx, x, y, w, h, theme) {
  fill(ctx, x - 2, y, w + 4, h, theme.woodDark);
  fill(ctx, x, y + 1, w, h - 1, theme.wood);
  fill(ctx, x, y + 1, w, 1, theme.woodLit);
  const plank = Math.max(4, Math.floor(w / 3));
  fill(ctx, x + plank, y + 3, 1, h - 10, theme.woodDark);
  fill(ctx, x + plank * 2, y + 3, 1, h - 10, theme.woodDark);
  fill(ctx, x + 2, y + Math.floor(h * 0.42), w - 4, 1, theme.woodDark);
  // Ring handle.
  fill(ctx, x + w - 8, y + Math.floor(h * 0.48), 4, 4, theme.ink);
  fill(ctx, x + w - 7, y + Math.floor(h * 0.48) + 1, 2, 2, theme.flowerGold);
  // Steps end on the door's bottom pixel — flush with the yard edge.
  const stepY = y + h - 5;
  fill(ctx, x - 4, stepY, w + 8, 3, theme.ink);
  fill(ctx, x - 3, stepY, w + 6, 2, theme.stoneB);
  fill(ctx, x - 5, stepY + 3, w + 10, 2, theme.stoneA);
  fill(ctx, x - 5, y + h - 1, w + 10, 1, theme.mortar);
}

function paintPorch(ctx, x, y, w, h, theme) {
  fill(ctx, x, y, w, h, theme.ink);
  fill(ctx, x + 1, y + 1, w - 2, h - 2, theme.wood);
  fill(ctx, x + 1, y + 1, w - 2, 1, theme.woodLit);
  fill(ctx, x + 2, y + h - 1, 3, 3, theme.woodDark);
  fill(ctx, x + w - 5, y + h - 1, 3, 3, theme.woodDark);
}

/** Stone bell-cote and a plain stone cross. No figure. */
function paintBellcote(ctx, ox, oy, wall, theme) {
  const cx = ox + wall.x + Math.floor(wall.w / 2);
  const x = cx - 8;
  const y = oy;
  fill(ctx, cx - 2, y, 4, 11, theme.ink);
  fill(ctx, cx - 6, y + 3, 12, 4, theme.ink);
  fill(ctx, cx - 1, y + 1, 2, 9, theme.stoneA);
  fill(ctx, cx - 5, y + 4, 10, 2, theme.stoneA);
  fill(ctx, x, y + 10, 16, 18, theme.ink);
  fill(ctx, x + 1, y + 11, 14, 16, theme.stoneB);
  fill(ctx, x + 1, y + 11, 14, 2, theme.stoneA);
  fill(ctx, x + 4, y + 15, 8, 9, theme.ink);
  fill(ctx, x + 5, y + 16, 6, 7, theme.terracottaShade);
  fill(ctx, x + 6, y + 18, 4, 4, theme.cord);
  fill(ctx, x + 7, y + 19, 2, 2, theme.flowerGold);
}

function paintSign(ctx, ox, oy, comp, text, theme) {
  const scale = 1;
  const tw = textPixelWidth(text, scale);
  const width = tw + 6;
  const height = 5 + 6;
  let x;
  let y;
  if (text === "FRIARY") {
    // Centered over the door, in the clear band between the windows.
    x = ox + comp.door.x + Math.floor((comp.door.w - width) / 2);
    y = oy + comp.door.y - 36;
  } else {
    // Archway is short. The word sits on the wall, right of the door.
    x = ox + comp.door.x + comp.door.w + 4;
    y = oy + comp.wall.y + 8;
  }
  fill(ctx, x, y, width, height, theme.ink);
  fill(ctx, x + 1, y + 1, width - 2, height - 2, theme.wood);
  blitText(
    (px, py, w, h, color) => fill(ctx, px, py, w, h, color),
    text,
    x + 3,
    y + 3,
    theme.ink,
    scale,
  );
}

/** One character frame, ready to upload as a Pixi texture. */
export function paintSpriteCanvas(kind, facing, frame) {
  const { canvas, ctx } = canvas2d(SPRITE_W, SPRITE_H);
  const surf = paintSprite(kind, facing, frame);
  for (let y = 0; y < surf.h; y += 1) {
    for (let x = 0; x < surf.w; x += 1) {
      const color = surf.get(x, y);
      if (!color) continue;
      fill(ctx, x, y, 1, 1, color);
    }
  }
  return canvas;
}

/**
 * One-line objective in the same 3×5 font as the friary sign.
 * Drawn on the screen, not on the map, so the camera can scroll under it.
 */
export function paintObjectiveCanvas(text) {
  const label = String(text || "").toUpperCase();
  const w = Math.max(8, textPixelWidth(label, 1) + 8);
  const h = 9;
  const { canvas, ctx } = canvas2d(w, h);
  fill(ctx, 0, 0, w, h, "#1c140e");
  fill(ctx, 1, 1, w - 2, h - 2, "#f6f1e4");
  blitText(
    (px, py, rw, rh, color) => fill(ctx, px, py, rw, rh, color),
    label,
    4,
    2,
    "#1c140e",
    1,
  );
  return canvas;
}

/**
 * GBC dialogue plate. Flat high-contrast colors, bitmap letters,
 * a double frame. No gradient and no translucent overlay.
 */
export function paintDialogueCanvas(spec) {
  const scale = 2;
  const maxChars = 34;
  const body = wrapLines(spec.text, maxChars);
  const speaker = spec.speaker ? String(spec.speaker).toUpperCase() : "";
  const hint = "A NEXT   B CLOSE";
  const innerW = 288;
  const lineH = 5 * scale + 4;
  let h = 8;
  if (speaker) h += lineH;
  h += body.length * lineH;
  h += lineH;
  h += 8;
  const { canvas, ctx } = canvas2d(innerW + 16, h);
  const W = canvas.width;
  const H = canvas.height;
  fill(ctx, 0, 0, W, H, "#1c140e");
  fill(ctx, 4, 4, W - 8, H - 8, "#f6f1e4");
  fill(ctx, 6, 6, W - 12, 2, "#8c3e22");
  fill(ctx, 6, H - 8, W - 12, 2, "#8c3e22");
  let y = 10;
  const ink = (px, py, rw, rh, color) => fill(ctx, px, py, rw, rh, color);
  if (speaker) {
    blitText(ink, speaker, 12, y, "#8c3e22", scale);
    y += lineH;
  }
  for (const line of body) {
    blitText(ink, line, 12, y, "#1c140e", scale);
    y += lineH;
  }
  blitText(ink, hint, 12, y, "#5c4632", scale);
  if (spec.showCursor) {
    const cx = W - 18;
    const cy = H - 16;
    fill(ctx, cx, cy, 8, 2, "#1c140e");
    fill(ctx, cx + 2, cy + 2, 4, 2, "#1c140e");
    fill(ctx, cx + 3, cy + 4, 2, 2, "#1c140e");
  }
  return canvas;
}

function wrapLines(text, maxChars) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}
