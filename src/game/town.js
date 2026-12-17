/**
 * town.js
 * Turns the friary letter grid into a walkable world.
 *
 * The ground comes from friaryGrounds.js. Building rectangles come from
 * buildingKit.js. This file is the only place that stamps a door tile,
 * marks it solid, and lays the mat one tile outside — so the painter,
 * the collision, and the tests all see the same door.
 */

import {
  TILE,
  compositionFor,
  doorTileFor,
} from "@/game/buildingKit";
import {
  FRIARY_PLACEMENTS,
  MAP_ID,
  parseFriaryGround,
} from "@/game/maps/friaryGrounds";
import { canWalk } from "@/lib/movement";

export { TILE, MAP_ID };

const MAT_STEP = {
  south: { dx: 0, dy: 1 },
  north: { dx: 0, dy: -1 },
  east: { dx: 1, dy: 0 },
  west: { dx: -1, dy: 0 },
};

/**
 * The mat must sit on the tile just outside the door, and the door
 * itself must be on the building's footprint. Shared with the tests.
 */
export function matDoorOk(building, mat) {
  if (!building?.door || !mat) return false;
  const door = building.door;
  const ortho = Math.abs(door.x - mat.tx) + Math.abs(door.y - mat.ty) === 1;
  if (!ortho) return false;
  const onFootprint =
    door.x >= building.x
    && door.x < building.x + building.w
    && door.y >= building.y
    && door.y < building.y + building.h;
  return onFootprint;
}

function groundLetter(paint) {
  if (paint === "road") return "r";
  if (paint === "sidewalk") return "s";
  if (paint === "flagstone") return ",";
  if (paint === "herb") return "g";
  return ".";
}

/**
 * Build the playable friary map: collision, door tags, mats, and the
 * ground letters the painter uses.
 */
export function buildFriaryWorld(rows) {
  const map = parseFriaryGround(rows);
  const buildings = [];
  const places = [];

  for (const place of FRIARY_PLACEMENTS) {
    const comp = compositionFor(place.id);
    if (!comp) throw new Error(`No composition for ${place.id}`);
    const door = doorTileFor(place.x, place.y, comp);
    const step = MAT_STEP[comp.facing] || MAT_STEP.south;
    const mat = { tx: door.x + step.dx, ty: door.y + step.dy };
    const building = {
      id: place.id,
      x: place.x,
      y: place.y,
      w: comp.tilesW,
      h: comp.tilesH,
      facing: comp.facing,
      door,
    };
    buildings.push(building);
    places.push({ id: place.id, tx: mat.tx, ty: mat.ty });

    for (let ty = place.y; ty < place.y + comp.tilesH; ty += 1) {
      for (let tx = place.x; tx < place.x + comp.tilesW; tx += 1) {
        const tile = map.tiles[ty]?.[tx];
        if (!tile) continue;
        tile.id = "building";
        tile.solid = true;
        tile.buildingId = place.id;
      }
    }
    const doorTile = map.tiles[door.y]?.[door.x];
    if (doorTile) {
      doorTile.id = "door";
      doorTile.solid = true;
      doorTile.buildingId = place.id;
    }
    const matTile = map.tiles[mat.ty]?.[mat.tx];
    if (matTile && !matTile.buildingId) {
      // The step is yard, never a road tile and never inside the wall.
      matTile.id = "flagstone";
      matTile.paint = "flagstone";
      matTile.solid = false;
      matTile.buildingId = null;
    }
  }

  const ground = map.tiles.map((row) => row.map((tile) => groundLetter(tile.paint)));
  const blocked = map.tiles.map((row) => row.map((tile) => tile.solid));
  const interact = map.tiles.map((row) => row.map((tile) => (
    tile.id === "door" ? tile.buildingId : null
  )));

  return {
    ...map,
    id: MAP_ID,
    themeId: "friary-courtyard",
    buildings,
    places,
    ground,
    blocked,
    interact,
  };
}

/** The map the overworld, the save, and the tests share. */
export const FRIARY_MAP = buildFriaryWorld();

/**
 * Can you walk from one tile to another without crossing a wall?
 * NPCs are not walls here — the tile under them is the destination.
 */
export function canReach(world, origin, goal) {
  const ox = origin.tx ?? origin.x;
  const oy = origin.ty ?? origin.y;
  const gx = goal.tx ?? goal.x;
  const gy = goal.ty ?? goal.y;
  const key = (x, y) => `${x},${y}`;
  const queue = [[ox, oy]];
  const seen = new Set([key(ox, oy)]);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === gx && y === gy) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      if (!canWalk(world, nx, ny)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return false;
}
