/**
 * art-sheets.test.js
 * Guards for the Sanctus art-sheet renderer.
 *
 * Checks:
 *  1. Same input → same PNG bytes (deterministic encode).
 *  2. Same input → same pixel hash (belt and suspenders).
 *  3. Every named palette has exactly 4 colours.
 *  4. Every authored tile/building/sprite/emblem uses ≤4 opaque colours.
 *
 * WHY: the whole overhaul is about Yellow-style discipline. If a sheet
 * silently gains a fifth colour from a bad string map, CJ should see the
 * test fail before looking at GitHub.
 */

import { describe, expect, it } from "vitest";
import {
  buildAllSheets,
  listAssetBakes,
  allPalettes,
  countOpaqueColors,
  pixelHash,
} from "../scripts/render-art-sheets.mjs";

describe("art sheets — palettes", () => {
  it("every palette has exactly 4 hex colours", () => {
    for (const pal of allPalettes()) {
      expect(pal.colors, pal.id).toHaveLength(4);
      for (const hex of pal.colors) {
        expect(hex).toMatch(/^#[0-9a-fA-F]{6}$/);
      }
    }
  });
});

describe("art sheets — asset colour limits", () => {
  it("each baked asset stays within 4 opaque colours", () => {
    const assets = listAssetBakes();
    expect(assets.length).toBeGreaterThan(10);
    for (const asset of assets) {
      const n = countOpaqueColors(asset.buffer);
      expect(n, `${asset.id} has ${n} colours`).toBeLessThanOrEqual(4);
      expect(n, `${asset.id} is empty`).toBeGreaterThan(0);
    }
  });
});

describe("art sheets — determinism", () => {
  it("building sheets twice yields identical PNG bytes and hashes", () => {
    const a = buildAllSheets();
    const b = buildAllSheets();
    expect(a.map((s) => s.file)).toEqual([
      "palettes.png",
      "tiles.png",
      "buildings.png",
      "characters.png",
      "ui.png",
      "mock-friary-yard.png",
      "option-a-vs-b.png",
    ]);
    expect(a).toHaveLength(b.length);
    for (let i = 0; i < a.length; i += 1) {
      expect(a[i].hash, a[i].file).toBe(b[i].hash);
      expect(Buffer.compare(a[i].png, b[i].png), a[i].file).toBe(0);
      expect(pixelHash(a[i].rgba)).toBe(a[i].hash);
    }
  });
});
