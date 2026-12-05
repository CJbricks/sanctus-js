/**
 * palettes.mjs
 * Sanctus area + sprite palettes for the art-sheet overhaul.
 *
 * RULE: exactly 4 colours each — lightest, light, dark, ink.
 * One dark outline tone (ink). No gradients. No mixHex ramps.
 *
 * All hex values are original to Sanctus. Do not copy Nintendo /
 * Game Freak palette values, Marathon City colours, or real org logos.
 */

/**
 * @typedef {{ id: string, label: string, colors: [string, string, string, string] }} Palette4
 */

/** Sheet chrome (labels / gutters) — not a game palette. */
export const SHEET = {
  bg: "#e8e4d8",
  panel: "#f4f0e4",
  ink: "#2a2418",
  muted: "#7a7060",
  line: "#c8c0b0",
};

/**
 * Area palettes — one book per place on the map.
 * @type {Palette4[]}
 */
export const AREA_PALETTES = [
  {
    id: "friary-yard",
    label: "Friary yard (warm)",
    // Soft lawn + path warmth; ink is a deep olive, not pure black.
    colors: ["#e8f0c0", "#78a848", "#3a6830", "#1c2810"],
  },
  {
    id: "five-bridges",
    label: "Five Bridges street (cool slate)",
    colors: ["#d8dce0", "#8890a0", "#485060", "#181c28"],
  },
  {
    id: "chapel-interior",
    label: "Chapel interior (candle gold / maroon)",
    colors: ["#f8e8a8", "#c89040", "#783040", "#201018"],
  },
  {
    id: "night",
    label: "Night",
    colors: ["#6880a0", "#304868", "#182038", "#080c18"],
  },
];

/**
 * Sprite palettes — characters share these 4-swatch kits.
 * @type {Palette4[]}
 */
export const SPRITE_PALETTES = [
  {
    id: "franciscan-habit",
    label: "Franciscan grey habit",
    // Lightest doubles as cord / knot highlight on grey wool.
    colors: ["#e8e4d8", "#989890", "#585850", "#1c1c18"],
  },
  {
    id: "postulant",
    label: "Postulant",
    colors: ["#d8e0e8", "#708090", "#405060", "#181c28"],
  },
  {
    id: "street-clothes",
    label: "Street clothes",
    colors: ["#e8e0c8", "#587858", "#304830", "#181c10"],
  },
  {
    id: "skin",
    label: "Skin",
    colors: ["#f8d8b0", "#e0a878", "#a86848", "#402818"],
  },
];

/** UI parchment / ink for dialogue and menus (also 4 colours). */
export const UI_PALETTE = {
  id: "ui",
  label: "UI parchment",
  colors: ["#f8f0d8", "#e0d0a0", "#786848", "#282018"],
};

/** Title / sky contrast (chapel silhouette must read against sky). */
export const TITLE_PALETTE = {
  id: "title",
  label: "Title sky",
  colors: ["#c8d8f0", "#6890c0", "#284868", "#101828"],
};

/** Emblem palette for Choose Your Calling symbols (original). */
export const EMBLEM_PALETTE = {
  id: "emblem",
  label: "Order emblems",
  colors: ["#f0e8d0", "#a88858", "#585030", "#1c1810"],
};

/** All named game palettes (for tests + the palettes sheet). */
export function allPalettes() {
  return [...AREA_PALETTES, ...SPRITE_PALETTES, UI_PALETTE, TITLE_PALETTE, EMBLEM_PALETTE];
}

/** Look up a palette by id. */
export function paletteById(id) {
  return allPalettes().find((p) => p.id === id) || null;
}
