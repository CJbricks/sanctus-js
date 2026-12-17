/**
 * buildingKit.test.js
 * Every courtyard building has one door, no stacked windows, a roof
 * that covers the wall, and a walkable mat one tile outside the door.
 */

import { describe, expect, it } from "vitest";
import {
  auditAllCompositions,
  auditComposition,
  compositionFor,
  knownBuildingIds,
  rectsOverlap,
} from "@/game/buildingKit";
import { FRIARY_MAP, matDoorOk } from "@/game/town";

describe("building compositions", () => {
  it("defines the friary and the courtyard archway", () => {
    expect(knownBuildingIds().sort()).toEqual(["archway", "friary"]);
  });

  it("passes the audit for every composition", () => {
    expect(auditAllCompositions()).toEqual([]);
  });

  for (const id of knownBuildingIds()) {
    it(`keeps ${id} windows off the door and off each other`, () => {
      const comp = compositionFor(id);
      expect(comp.door).toBeTruthy();
      expect(comp.facing).toBe("south");
      const windows = comp.windows || [];
      expect(windows.length).toBeGreaterThan(0);
      for (let i = 0; i < windows.length; i += 1) {
        expect(rectsOverlap(windows[i], comp.door), `window ${i} vs door`).toBe(false);
        for (let j = i + 1; j < windows.length; j += 1) {
          expect(rectsOverlap(windows[i], windows[j]), `windows ${i}/${j}`).toBe(false);
        }
      }
      expect(auditComposition(id)).toEqual([]);
    });
  }
});

describe("friary door mats", () => {
  it("puts each door mat on walkable ground, one step outside a solid tagged door", () => {
    expect(FRIARY_MAP.buildings.length).toBe(knownBuildingIds().length);
    for (const building of FRIARY_MAP.buildings) {
      const mat = FRIARY_MAP.places.find((place) => place.id === building.id);
      expect(mat, building.id).toBeTruthy();
      expect(matDoorOk(building, mat), building.id).toBe(true);
      expect(FRIARY_MAP.blocked[mat.ty][mat.tx], `${building.id} mat blocked`).toBe(false);
      expect(FRIARY_MAP.ground[mat.ty][mat.tx], `${building.id} mat on road`).not.toBe("r");
      expect(FRIARY_MAP.tiles[mat.ty][mat.tx].solid).toBe(false);
      expect(FRIARY_MAP.interact[building.door.y][building.door.x]).toBe(building.id);
      expect(FRIARY_MAP.blocked[building.door.y][building.door.x]).toBe(true);
      expect(FRIARY_MAP.tiles[building.door.y][building.door.x].id).toBe("door");
      const comp = compositionFor(building.id);
      expect(building.w).toBe(comp.tilesW);
      expect(building.h).toBe(comp.tilesH);
    }
  });
});
