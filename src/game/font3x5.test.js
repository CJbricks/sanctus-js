/**
 * font3x5.test.js
 * The sign font is 3×5, and dialogue wraps on spaces.
 */

import { describe, expect, it } from "vitest";
import { FONT_3X5, GLYPH_H, GLYPH_W, textPixelWidth, wrapText } from "@/game/font3x5";

describe("3x5 font", () => {
  it("draws every glyph on a 3×5 grid", () => {
    for (const [ch, rows] of Object.entries(FONT_3X5)) {
      expect(rows, ch).toHaveLength(GLYPH_H);
      for (const row of rows) {
        expect(row, ch).toHaveLength(GLYPH_W);
        expect(row, ch).toMatch(/^[01]{3}$/);
      }
    }
    expect(FONT_3X5.F[0]).toBe("111");
    expect(textPixelWidth("FRIARY")).toBe(6 * 4 - 1);
    expect(textPixelWidth("PAX")).toBe(3 * 4 - 1);
  });

  it("wraps a long line without cutting a word", () => {
    const lines = wrapText("Peace and all good. I am the Local Servant of this house.", 24);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe("Peace and all good. I am the Local Servant of this house.");
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(24);
  });
});
