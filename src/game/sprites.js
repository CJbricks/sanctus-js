/**
 * sprites.js
 * Original chibi sprites for the friary yard.
 *
 * Pilgrim (the player), the Local Servant, Brother Garden, a neighbor,
 * and the simple postulant outfit. No image files — a grid of named
 * pixels. Vitest measures the head, the eyes, and the step bob from
 * the same grids the screen paints.
 *
 * Proportions: the head is about half the sprite (19 of 40 rows) so the
 * face reads at Game Boy size. A 1px dark outline sits on every part
 * so the figure stays visible on grass and on stone. Walk cycle is
 * idle, step-left, idle, step-right. Step frames lift the body 1px
 * and swing the arms opposite the legs.
 */

export const SPRITE_W = 32;
export const SPRITE_H = 40;

export const DIRECTIONS = ["down", "up", "left", "right"];

const INK = "#1c140e";
// A hair darker than the outline, and slightly blue, so the eye reads as an
// eye on the skin instead of another piece of the rim.
const EYE = "#101820";

/**
 * @param {number} [w]
 * @param {number} [h]
 */
export function createSurface(w = SPRITE_W, h = SPRITE_H) {
  const data = new Array(w * h).fill(null);
  return {
    w,
    h,
    data,
    fill(x, y, rw, rh, color) {
      const x0 = Math.round(x);
      const y0 = Math.round(y);
      const x1 = x0 + Math.round(rw);
      const y1 = y0 + Math.round(rh);
      for (let yy = y0; yy < y1; yy += 1) {
        if (yy < 0 || yy >= h) continue;
        for (let xx = x0; xx < x1; xx += 1) {
          if (xx < 0 || xx >= w) continue;
          data[yy * w + xx] = color;
        }
      }
    },
    get(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return null;
      return data[y * w + x];
    },
  };
}

function mirror(src) {
  const out = createSurface(src.w, src.h);
  for (let y = 0; y < src.h; y += 1) {
    for (let x = 0; x < src.w; x += 1) {
      const color = src.get(x, y);
      if (color) out.fill(src.w - 1 - x, y, 1, 1, color);
    }
  }
  return out;
}

/** Frame 0 and 2 stand still. Frame 1 steps left, frame 3 steps right. */
export function phaseOf(frame) {
  const cycle = ((frame % 4) + 4) % 4;
  if (cycle === 1) return 1;
  if (cycle === 3) return -1;
  return 0;
}

function bobOf(frame) {
  return phaseOf(frame) === 0 ? 0 : -1;
}

const KITS = {
  pilgrim: {
    tunic: "#243e78",
    tunicLit: "#5a82c4",
    tunicShade: "#152848",
    shirt: "#f4ead8",
    skin: "#f0c4a0",
    skinShade: "#d49870",
    hair: "#3a2416",
    hairLit: "#6b4030",
    eye: EYE,
    mouth: "#b45a58",
    beard: null,
    boot: "#2a1c14",
    bootLit: "#6a4a30",
    sandal: null,
    cord: null,
    cap: null,
    tonsure: false,
    sandals: false,
  },
  postulant: {
    tunic: "#5c6570",
    tunicLit: "#9aa2aa",
    tunicShade: "#3a424a",
    shirt: "#f4ead8",
    skin: "#f0c4a0",
    skinShade: "#d49870",
    hair: "#2a2418",
    hairLit: "#4a4034",
    eye: EYE,
    mouth: "#b45a58",
    beard: null,
    boot: "#2a1c14",
    bootLit: "#6a4a30",
    sandal: null,
    cord: null,
    cap: null,
    tonsure: false,
    sandals: false,
  },
  servant: {
    tunic: "#8a5534",
    tunicLit: "#c48a58",
    tunicShade: "#4e2e18",
    shirt: null,
    skin: "#f0c4a0",
    skinShade: "#d49870",
    hair: "#3a2416",
    hairLit: "#6b4030",
    eye: EYE,
    mouth: "#8a4038",
    beard: "#3a2416",
    boot: null,
    bootLit: null,
    sandal: "#6b4428",
    cord: "#f3e6c8",
    cap: null,
    tonsure: true,
    sandals: true,
  },
  friar: {
    tunic: "#6e3f28",
    tunicLit: "#a86a44",
    tunicShade: "#3e2416",
    shirt: null,
    skin: "#e0b090",
    skinShade: "#c08860",
    hair: "#2a1c12",
    hairLit: "#4a3424",
    eye: EYE,
    mouth: "#8a4038",
    beard: "#2a1c12",
    boot: null,
    bootLit: null,
    sandal: "#5c3a22",
    cord: "#f3e6c8",
    cap: null,
    tonsure: false,
    sandals: true,
  },
  neighbor: {
    tunic: "#6a3038",
    tunicLit: "#a05058",
    tunicShade: "#3e1c22",
    shirt: "#f4ead8",
    skin: "#e8b898",
    skinShade: "#c89070",
    hair: "#241810",
    hairLit: "#4a3428",
    eye: EYE,
    mouth: "#b45a58",
    beard: null,
    boot: "#241810",
    bootLit: "#5a4030",
    sandal: null,
    cord: null,
    cap: "#2c3e55",
    tonsure: false,
    sandals: false,
  },
};

// Old saves and notes say "street" for the lay-clothes pilgrim.
KITS.street = KITS.pilgrim;

export function resolveKit(kind) {
  return KITS[kind] || KITS.pilgrim;
}

/**
 * Build one mask row from [char, count] pairs. Throws if the width is wrong
 * so a typo cannot ship a lopsided head.
 */
function maskRow(width, parts) {
  let line = "";
  for (const [ch, n] of parts) line += ch.repeat(n);
  if (line.length !== width) {
    throw new Error(`mask row is ${line.length}px (${line}), expected ${width}`);
  }
  return line;
}

/**
 * Front head, 20×19. The eyes are two pixels of "e" on two rows so they
 * stay readable after the outline. Hair stops above the forehead.
 */
const FRONT_HEAD = [
  maskRow(20, [[".", 4], ["o", 12], [".", 4]]),
  maskRow(20, [[".", 2], ["o", 2], ["H", 12], ["o", 2], [".", 2]]),
  maskRow(20, [[".", 1], ["o", 1], ["H", 16], ["o", 1], [".", 1]]),
  maskRow(20, [[".", 1], ["o", 1], ["H", 4], ["s", 8], ["H", 4], ["o", 1], [".", 1]]),
  maskRow(20, [["o", 1], ["H", 4], ["s", 10], ["H", 4], ["o", 1]]),
  maskRow(20, [["o", 1], ["H", 3], ["s", 12], ["H", 3], ["o", 1]]),
  maskRow(20, [["o", 1], ["H", 2], ["s", 14], ["H", 2], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 18], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 18], ["o", 1]]),
  // Two 2px eyes, separated, with skin on either side. Not a 3px block.
  maskRow(20, [["o", 1], ["s", 5], ["e", 2], ["s", 4], ["e", 2], ["s", 5], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 5], ["e", 2], ["s", 4], ["e", 2], ["s", 5], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 6], ["S", 6], ["s", 6], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 6], ["S", 2], ["m", 2], ["S", 2], ["s", 6], ["o", 1]]),
  maskRow(20, [["o", 1], ["s", 18], ["o", 1]]),
  maskRow(20, [["o", 2], ["s", 16], ["o", 2]]),
  maskRow(20, [[".", 1], ["o", 2], ["s", 14], ["o", 2], [".", 1]]),
  maskRow(20, [[".", 2], ["o", 2], ["s", 12], ["o", 2], [".", 2]]),
  maskRow(20, [[".", 4], ["o", 2], ["s", 2], ["S", 4], ["s", 2], ["o", 2], [".", 4]]),
  maskRow(20, [[".", 6], ["o", 8], [".", 6]]),
];

function assertMask(name, rows, width) {
  if (rows.length !== 19) {
    throw new Error(`${name} head must be 19 rows, got ${rows.length}`);
  }
  rows.forEach((row, i) => {
    if (row.length !== width) {
      throw new Error(`${name} head row ${i} is ${row.length}px, expected ${width}`);
    }
  });
}

assertMask("front", FRONT_HEAD, 20);

/** Bald crown with a ring of hair. The face rows are left alone. */
function withTonsure(rows) {
  return rows.map((row, i) => {
    if (i < 1 || i > 5) return row;
    return row
      .split("")
      .map((ch, x) => {
        if ((ch === "H" || ch === "h") && x >= 6 && x <= 13 && i >= 2) return "s";
        return ch;
      })
      .join("");
  });
}

function maskPalette(kit) {
  return {
    o: INK,
    s: kit.skin,
    S: kit.skinShade,
    H: kit.hair,
    h: kit.hairLit,
    e: kit.eye,
    m: kit.mouth,
  };
}

function paintMask(surf, ox, oy, rows, palette) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = palette[row[x]];
      if (!color) continue;
      surf.fill(ox + x, oy + y, 1, 1, color);
    }
  });
}

function paintArm(surf, x, y, kit) {
  surf.fill(x, y, 5, 8, INK);
  surf.fill(x + 1, y + 1, 3, 6, kit.tunic);
  surf.fill(x + 1, y + 1, 3, 1, kit.tunicLit);
}

function paintHand(surf, x, y, kit) {
  surf.fill(x, y, 4, 3, INK);
  surf.fill(x + 1, y, 2, 2, kit.skin);
}

function paintLeg(surf, x, y, kit) {
  surf.fill(x, y, 5, 4, INK);
  surf.fill(x + 1, y, 3, 3, kit.tunicShade);
  if (kit.sandals) {
    surf.fill(x, y + 4, 6, 3, INK);
    surf.fill(x + 1, y + 4, 4, 1, kit.skin);
    surf.fill(x + 1, y + 5, 4, 1, kit.sandal);
  } else {
    surf.fill(x, y + 3, 6, 4, INK);
    surf.fill(x + 1, y + 4, 4, 2, kit.boot);
    surf.fill(x + 1, y + 4, 4, 1, kit.bootLit);
  }
}

function paintFront(surf, kit, frame, bob) {
  const p = phaseOf(frame);
  const y = bob;
  const leftFwd = p === 1;
  const rightFwd = p === -1;
  // Shadow stays on the ground. The body bobs; the shadow does not.
  surf.fill(10, 37, 12, 2, "#241810");

  paintLeg(surf, 11 + (leftFwd ? -2 : rightFwd ? 1 : 0), 31 + y + (leftFwd ? 1 : 0), kit);
  paintLeg(surf, 17 + (rightFwd ? 2 : leftFwd ? -1 : 0), 31 + y + (rightFwd ? 1 : 0), kit);

  // Arms swing the other way from the legs on the same side.
  paintArm(surf, 4 + (leftFwd ? 2 : rightFwd ? -1 : 0), 22 + y + (leftFwd ? 1 : rightFwd ? -1 : 0), kit);
  paintArm(surf, 23 + (rightFwd ? -2 : leftFwd ? 1 : 0), 22 + y + (rightFwd ? 1 : leftFwd ? -1 : 0), kit);

  surf.fill(9, 21 + y, 14, 12, INK);
  surf.fill(10, 22 + y, 12, 10, kit.tunic);
  surf.fill(10, 22 + y, 12, 1, kit.tunicLit);
  surf.fill(10, 30 + y, 12, 1, kit.tunicShade);

  if (kit.cord) {
    // A thin cord with three separate knots (poverty, chastity, obedience).
    // The gaps are habit color so the knots do not melt into one stripe.
    surf.fill(12, 26 + y, 8, 2, kit.cord);
    surf.fill(18, 28 + y, 2, 2, kit.cord);
    for (const knot of [30, 33, 36]) {
      surf.fill(17, knot + y, 4, 3, INK);
      surf.fill(18, knot + y, 2, 2, kit.cord);
    }
  } else if (kit.shirt) {
    surf.fill(13, 22 + y, 6, 4, kit.shirt);
    surf.fill(14, 22 + y, 4, 1, "#fffaf2");
  }

  paintHand(surf, 5 + (leftFwd ? 2 : 0), 29 + y + (leftFwd ? 1 : 0), kit);
  paintHand(surf, 23 + (rightFwd ? -2 : 0), 29 + y + (rightFwd ? 1 : 0), kit);

  const mask = kit.tonsure ? withTonsure(FRONT_HEAD) : FRONT_HEAD;
  paintMask(surf, 6, 2 + y, mask, maskPalette(kit));
  if (kit.beard) {
    surf.fill(11, 16 + y, 10, 2, kit.beard);
    surf.fill(12, 18 + y, 8, 1, kit.beard);
  }
  if (kit.cap) {
    surf.fill(8, 2 + y, 16, 3, kit.cap);
    surf.fill(7, 4 + y, 18, 2, INK);
    surf.fill(8, 4 + y, 16, 1, kit.cap);
  }
}

/** Profile facing right. One 2px eye, a nose bump, the same 19-row head. */
const SIDE_HEAD = [
  maskRow(16, [[".", 4], ["o", 8], [".", 4]]),
  maskRow(16, [[".", 2], ["o", 2], ["H", 8], ["o", 2], [".", 2]]),
  maskRow(16, [[".", 1], ["o", 1], ["H", 11], ["o", 1], [".", 2]]),
  maskRow(16, [[".", 1], ["o", 1], ["H", 12], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["H", 13], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["H", 3], ["s", 10], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["H", 2], ["s", 11], ["o", 2]]),
  maskRow(16, [["o", 1], ["s", 12], ["o", 2], [".", 1]]),
  maskRow(16, [["o", 1], ["s", 8], ["e", 2], ["s", 3], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["s", 8], ["e", 2], ["s", 3], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["s", 7], ["S", 3], ["s", 3], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["s", 7], ["S", 1], ["m", 2], ["s", 3], ["o", 1], [".", 1]]),
  maskRow(16, [["o", 1], ["s", 12], ["o", 1], [".", 2]]),
  maskRow(16, [["o", 2], ["s", 10], ["o", 1], [".", 3]]),
  maskRow(16, [[".", 1], ["o", 2], ["s", 8], ["o", 1], [".", 4]]),
  maskRow(16, [[".", 2], ["o", 2], ["s", 6], ["o", 1], [".", 5]]),
  maskRow(16, [[".", 3], ["o", 7], [".", 6]]),
  maskRow(16, [[".", 4], ["o", 6], [".", 6]]),
  maskRow(16, [[".", 5], ["o", 5], [".", 6]]),
];

assertMask("side", SIDE_HEAD, 16);

function sideTonsure(rows) {
  return rows.map((row, i) => {
    if (i < 2 || i > 5) return row;
    return row
      .split("")
      .map((ch, x) => (ch === "H" && x >= 5 && x <= 9 ? "s" : ch))
      .join("");
  });
}

function paintSide(surf, kit, frame, bob) {
  const p = phaseOf(frame);
  const y = bob;
  const fwd = p === 1;
  const back = p === -1;
  surf.fill(12, 37, 10, 2, "#241810");

  // Far leg, then the body, then the near leg so the stride reads.
  paintLeg(surf, 12 + (back ? -2 : 0), 31 + y + (back ? 1 : fwd ? -1 : 0), kit);
  paintArm(surf, 13 + (fwd ? -1 : 0), 22 + y + (fwd ? 1 : back ? -1 : 0), kit);

  surf.fill(12, 21 + y, 10, 12, INK);
  surf.fill(13, 22 + y, 8, 10, kit.tunic);
  surf.fill(13, 22 + y, 8, 1, kit.tunicLit);

  paintLeg(surf, 15 + (fwd ? 2 : back ? -1 : 0), 31 + y + (fwd ? 1 : 0), kit);
  paintArm(surf, 16 + (fwd ? 2 : back ? -1 : 0), 22 + y + (fwd ? -1 : back ? 1 : 0), kit);
  paintHand(surf, 17 + (fwd ? 2 : 0), 29 + y + (fwd ? -1 : 0), kit);

  if (kit.cord) surf.fill(13, 26 + y, 8, 2, kit.cord);
  else if (kit.shirt) surf.fill(16, 22 + y, 4, 3, kit.shirt);

  const mask = kit.tonsure ? sideTonsure(SIDE_HEAD) : SIDE_HEAD;
  paintMask(surf, 8, 2 + y, mask, maskPalette(kit));
  if (kit.beard) {
    surf.fill(14, 16 + y, 6, 2, kit.beard);
  }
  if (kit.cap) {
    surf.fill(10, 2 + y, 12, 3, kit.cap);
    surf.fill(9, 4 + y, 13, 1, kit.cap);
  }
}

function paintBack(surf, kit, frame, bob) {
  const p = phaseOf(frame);
  const y = bob;
  const leftFwd = p === 1;
  const rightFwd = p === -1;
  surf.fill(10, 37, 12, 2, "#241810");

  paintLeg(surf, 11 + (leftFwd ? -2 : 0), 31 + y + (leftFwd ? 1 : 0), kit);
  paintLeg(surf, 17 + (rightFwd ? 2 : 0), 31 + y + (rightFwd ? 1 : 0), kit);
  paintArm(surf, 4 + (leftFwd ? 2 : 0), 22 + y + (leftFwd ? 1 : rightFwd ? -1 : 0), kit);
  paintArm(surf, 23 + (rightFwd ? -2 : 0), 22 + y + (rightFwd ? 1 : leftFwd ? -1 : 0), kit);

  surf.fill(9, 21 + y, 14, 12, INK);
  surf.fill(10, 22 + y, 12, 10, kit.tunic);
  surf.fill(10, 22 + y, 12, 1, kit.tunicShade);
  if (kit.cord) surf.fill(10, 26 + y, 12, 2, kit.cord);

  paintHand(surf, 5 + (leftFwd ? 2 : 0), 29 + y, kit);
  paintHand(surf, 23 + (rightFwd ? -2 : 0), 29 + y, kit);

  // Back of the head: same silhouette, hair instead of a face.
  // A tonsure keeps a skin crown so the servant is recognizable from behind.
  const rows = FRONT_HEAD.map((row) => row.replace(/[seSm]/g, "H"));
  const mask = kit.tonsure ? withTonsure(rows) : rows;
  paintMask(surf, 6, 2 + y, mask, maskPalette(kit));
  if (kit.cap) {
    surf.fill(8, 2 + y, 16, 3, kit.cap);
  }
}

/**
 * One frame of one character.
 * facing "left" is the right-facing profile, mirrored, so both sides match.
 */
export function paintSprite(kind, facing, frame) {
  const kit = resolveKit(kind);
  const dir = facing === "left" ? "right" : facing === "up" ? "up" : facing === "right" ? "right" : "down";
  const surf = createSurface();
  const bob = bobOf(frame);
  if (dir === "up") paintBack(surf, kit, frame, bob);
  else if (dir === "right") paintSide(surf, kit, frame, bob);
  else paintFront(surf, kit, frame, bob);
  return facing === "left" ? mirror(surf) : surf;
}

export function faceColors(kind) {
  const kit = resolveKit(kind);
  return new Set(
    [kit.skin, kit.skinShade, kit.hair, kit.hairLit, kit.eye, kit.mouth, kit.beard, kit.cap, INK]
      .filter(Boolean),
  );
}

/**
 * Head box on an idle frame. Only the top 21 rows count, so hands and
 * boots cannot stretch the measurement. Ratio is head height / 40.
 */
export function measureHead(kind, facing = "down") {
  const surf = paintSprite(kind, facing, 0);
  const colors = faceColors(kind);
  let minY = SPRITE_H;
  let maxY = -1;
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < SPRITE_W; x += 1) {
      const color = surf.get(x, y);
      if (color && colors.has(color)) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const height = maxY >= minY ? maxY - minY + 1 : 0;
  return { minY, maxY, height, ratio: height / SPRITE_H, surf };
}

/** Horizontal runs of the dark eye color. Down and side views need a 2px run. */
export function darkEyeRuns(kind, facing, frame = 0) {
  const surf = paintSprite(kind, facing, frame);
  const eye = resolveKit(kind).eye;
  /** @type {number[]} */
  const runs = [];
  for (let y = 0; y < surf.h; y += 1) {
    let run = 0;
    for (let x = 0; x < surf.w; x += 1) {
      if (surf.get(x, y) === eye) run += 1;
      else if (run) {
        runs.push(run);
        run = 0;
      }
    }
    if (run) runs.push(run);
  }
  return runs;
}

/** Topmost painted row. Step frames sit one pixel higher than idle. */
export function topRow(kind, facing, frame) {
  const surf = paintSprite(kind, facing, frame);
  for (let y = 0; y < surf.h; y += 1) {
    for (let x = 0; x < surf.w; x += 1) {
      if (surf.get(x, y)) return y;
    }
  }
  return -1;
}

export function spritePixels(kind, facing, frame) {
  return paintSprite(kind, facing, frame).data.join(",");
}
