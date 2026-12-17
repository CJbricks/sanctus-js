/**
 * scale.test.js
 * The canvas scale is a whole number.
 */

import { describe, expect, it } from "vitest";
import { integerPixelScale } from "@/lib/scale";

describe("integerPixelScale", () => {
  it("floors to a whole multiplier and never goes below 1", () => {
    expect(integerPixelScale(640, 576, 320, 288)).toBe(2);
    expect(integerPixelScale(700, 600, 320, 288)).toBe(2);
    expect(integerPixelScale(960, 900, 320, 288)).toBe(3);
    expect(integerPixelScale(319, 400, 320, 288)).toBe(1);
    expect(Number.isInteger(integerPixelScale(1000, 800, 320, 288))).toBe(true);
  });
});