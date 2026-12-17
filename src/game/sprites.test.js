/**
 * sprites.test.js
 * The pilgrim and the Local Servant stay readable: a large head,
 * 2px eyes, and a four-frame walk with a 1px bob.
 */

import { describe, expect, it } from "vitest";
import {
  DIRECTIONS,
  darkEyeRuns,
  measureHead,
  spritePixels,
  topRow,
} from "@/game/sprites";

const LOOKS = ["pilgrim", "servant", "friar", "neighbor", "postulant"];

describe("chibi sprites", () => {
  for (const look of LOOKS) {
    for (const facing of DIRECTIONS) {
      it(`${look} ${facing} keeps an oversized head`, () => {
        const head = measureHead(look, facing);
        expect(head.height).toBeGreaterThan(0);
        expect(head.ratio).toBeGreaterThanOrEqual(0.45);
        expect(head.ratio).toBeLessThanOrEqual(0.5);
      });
    }

    it(`${look} shows 2px eyes from the front and the side`, () => {
      for (const facing of ["down", "left", "right"]) {
        const runs = darkEyeRuns(look, facing).filter((n) => n >= 2);
        expect(runs.length, facing).toBeGreaterThan(0);
        expect(runs.every((n) => n === 2), facing).toBe(true);
      }
      expect(darkEyeRuns(look, "up")).toEqual([]);
    });

    it(`${look} walks idle, step, idle, step with a 1px bob`, () => {
      expect(spritePixels(look, "down", 0)).toBe(spritePixels(look, "down", 2));
      expect(spritePixels(look, "down", 1)).not.toBe(spritePixels(look, "down", 0));
      expect(spritePixels(look, "down", 3)).not.toBe(spritePixels(look, "down", 1));
      expect(topRow(look, "down", 1)).toBe(topRow(look, "down", 0) - 1);
      expect(topRow(look, "down", 3)).toBe(topRow(look, "down", 0) - 1);
    });
  }
});
