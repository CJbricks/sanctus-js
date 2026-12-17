/**
 * town.test.js
 * The stamped yard is one size, and you can walk from the pilgrim's
 * start to the servant, the mats, and the street neighbor.
 */

import { describe, expect, it } from "vitest";
import { RAW_ROWS } from "@/game/maps/friaryGrounds";
import { FRIARY_MAP, canReach } from "@/game/town";

describe("friary world", () => {
  it("keeps a 24×16 grid with equal rows", () => {
    expect(FRIARY_MAP.width).toBe(24);
    expect(FRIARY_MAP.height).toBe(16);
    for (const row of RAW_ROWS) expect(row.length).toBe(24);
  });

  it("reaches the servant, both mats, Our Lady's neighbor tile, and the street", () => {
    const origin = FRIARY_MAP.spawn;
    const servant = FRIARY_MAP.npcs.find((n) => n.id === "local-servant");
    const friar = FRIARY_MAP.npcs.find((n) => n.id === "garden-friar");
    const neighbor = FRIARY_MAP.npcs.find((n) => n.id === "neighbor");
    expect(canReach(FRIARY_MAP, origin, servant)).toBe(true);
    expect(canReach(FRIARY_MAP, origin, friar)).toBe(true);
    expect(canReach(FRIARY_MAP, origin, neighbor)).toBe(true);
    for (const mat of FRIARY_MAP.places) {
      expect(canReach(FRIARY_MAP, origin, mat), mat.id).toBe(true);
    }
    const lady = FRIARY_MAP.props.find((p) => p.id === "ourLady");
    expect(lady).toBeTruthy();
    expect(FRIARY_MAP.tiles[lady.y][lady.x].solid).toBe(true);
    expect(canReach(FRIARY_MAP, origin, { x: lady.x - 1, y: lady.y })).toBe(true);
  });
});
