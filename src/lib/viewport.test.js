/**
 * viewport.test.js
 * Desktop and phone framing invariants.
 *
 * These lock the numbers CJ sees: a desktop playfield is an integer
 * zoom near 72px per tile (2× on 1280 and 1440), the camera never
 * slides past the map, and a full-courtyard view is centered.
 */

import { describe, expect, it } from "vitest";
import { FRIARY_MAP } from "@/game/town";
import { TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH } from "@/lib/constants";
import {
  PIXEL_SCALE_MODE,
  applyCrispCanvas,
  chooseWorldScale,
  fitIntegerScale,
  frameCamera,
  placeFixedScreen,
} from "@/lib/viewport";

const MAP_W = FRIARY_MAP.width * TILE_SIZE;
const MAP_H = FRIARY_MAP.height * TILE_SIZE;

describe("chooseWorldScale", () => {
  it("uses nearest-neighbor as the only scale mode", () => {
    expect(PIXEL_SCALE_MODE).toBe("nearest");
  });

  it("zooms a desktop playfield to 2× so tiles are large and the view beats the old 320×288 box", () => {
    // Stage sizes after the top bar and the touch controls, plus the
    // full window in case the canvas is the whole viewport.
    const stages = [
      { w: 1280, h: 800 },
      { w: 1280, h: 620 },
      { w: 1440, h: 900 },
      { w: 1440, h: 700 },
    ];
    for (const stage of stages) {
      const scale = chooseWorldScale(stage.w, stage.h, TILE_SIZE);
      expect(scale).toBe(2);
      expect(Number.isInteger(scale)).toBe(true);
      const viewW = stage.w / scale;
      const viewH = stage.h / scale;
      expect(viewW).toBeGreaterThan(VIEW_WIDTH);
      expect(viewW * viewH).toBeGreaterThan(VIEW_WIDTH * VIEW_HEIGHT);
      expect(viewW / TILE_SIZE).toBeGreaterThanOrEqual(8);
      expect(viewH / TILE_SIZE).toBeGreaterThanOrEqual(6);
    }
  });

  it("stays at 1× on a phone so at least eight tiles fit across", () => {
    const scale = chooseWorldScale(390, 560, TILE_SIZE);
    expect(scale).toBe(1);
    expect(390 / TILE_SIZE).toBeGreaterThanOrEqual(8);
    expect(560 / TILE_SIZE).toBeGreaterThanOrEqual(6);
  });
});

describe("frameCamera", () => {
  it("clamps inside the friary when the desktop view is a crop of the courtyard", () => {
    const scale = chooseWorldScale(1280, 660, TILE_SIZE);
    const viewW = 1280 / scale;
    const viewH = 660 / scale;
    expect(viewW).toBeLessThan(MAP_W);
    expect(viewH).toBeLessThan(MAP_H);

    const focusX = 9 * TILE_SIZE + TILE_SIZE / 2;
    const focusY = 7 * TILE_SIZE + TILE_SIZE / 2;
    const framed = frameCamera({
      focusX,
      focusY,
      viewW,
      viewH,
      mapPixelW: MAP_W,
      mapPixelH: MAP_H,
    });
    expect(Number.isInteger(framed.camX)).toBe(true);
    expect(Number.isInteger(framed.camY)).toBe(true);
    expect(framed.camX).toBeGreaterThanOrEqual(0);
    expect(framed.camY).toBeGreaterThanOrEqual(0);
    expect(framed.camX).toBeLessThanOrEqual(MAP_W - viewW);
    expect(framed.camY).toBeLessThanOrEqual(MAP_H - viewH);
  });

  it("centers the whole courtyard when the view is larger than the map", () => {
    const viewW = 1200;
    const viewH = 800;
    const framed = frameCamera({
      focusX: MAP_W / 2,
      focusY: MAP_H / 2,
      viewW,
      viewH,
      mapPixelW: MAP_W,
      mapPixelH: MAP_H,
    });
    expect(framed.camX).toBe(Math.round((MAP_W - viewW) / 2));
    expect(framed.camY).toBe(Math.round((MAP_H - viewH) / 2));
    expect(framed.camX).toBeLessThan(0);
    const left = -framed.camX;
    const top = -framed.camY;
    expect(left).toBeGreaterThan(0);
    expect(top).toBeGreaterThan(0);
    expect(left + MAP_W).toBeLessThan(viewW);
    expect(top + MAP_H).toBeLessThan(viewH);
    // Even margins (within a pixel) — not a map shoved into one corner.
    expect(Math.abs(left - (viewW - (left + MAP_W)))).toBeLessThanOrEqual(1);
    expect(Math.abs(top - (viewH - (top + MAP_H)))).toBeLessThanOrEqual(1);
  });

  it("pins to the map edge when the player stands in a corner of a cropped view", () => {
    const framed = frameCamera({
      focusX: 0,
      focusY: 0,
      viewW: 640,
      viewH: 320,
      mapPixelW: MAP_W,
      mapPixelH: MAP_H,
    });
    expect(framed).toEqual({ camX: 0, camY: 0 });

    const far = frameCamera({
      focusX: MAP_W,
      focusY: MAP_H,
      viewW: 640,
      viewH: 320,
      mapPixelW: MAP_W,
      mapPixelH: MAP_H,
    });
    expect(far).toEqual({ camX: MAP_W - 640, camY: MAP_H - 320 });
  });
});

describe("placeFixedScreen", () => {
  it("integer-scales the 320×288 title board so it fits a desktop canvas", () => {
    for (const stage of [
      { w: 1280, h: 660 },
      { w: 1440, h: 740 },
    ]) {
      const placed = placeFixedScreen(stage.w, stage.h, VIEW_WIDTH, VIEW_HEIGHT);
      expect(placed.scale).toBeGreaterThanOrEqual(2);
      expect(fitIntegerScale(stage.w, stage.h, VIEW_WIDTH, VIEW_HEIGHT)).toBe(placed.scale);
      expect(placed.x).toBeGreaterThanOrEqual(0);
      expect(placed.y).toBeGreaterThanOrEqual(0);
      expect(placed.x + placed.drawW).toBeLessThanOrEqual(stage.w);
      expect(placed.y + placed.drawH).toBeLessThanOrEqual(stage.h);
      expect(placed.drawW).toBe(VIEW_WIDTH * placed.scale);
      expect(placed.drawH).toBe(VIEW_HEIGHT * placed.scale);
    }
  });

  it("does not use a fractional scale on a narrow phone", () => {
    const placed = placeFixedScreen(390, 480, VIEW_WIDTH, VIEW_HEIGHT);
    expect(placed.scale).toBe(1);
    expect(placed.x + VIEW_WIDTH).toBeLessThanOrEqual(390);
    expect(placed.y + VIEW_HEIGHT).toBeLessThanOrEqual(480);
  });
});

describe("applyCrispCanvas", () => {
  it("turns off 2D smoothing and sets pixelated rendering", () => {
    const ctx = { imageSmoothingEnabled: true };
    const canvas = {
      style: {},
      getContext(kind) {
        return kind === "2d" ? ctx : null;
      },
    };
    applyCrispCanvas(canvas);
    expect(canvas.style.imageRendering).toBe("pixelated");
    expect(ctx.imageSmoothingEnabled).toBe(false);
  });

  it("ignores a missing canvas", () => {
    expect(() => applyCrispCanvas(null)).not.toThrow();
  });
});
