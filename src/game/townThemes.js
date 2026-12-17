/**
 * townThemes.js
 * Palette for one area: the Franciscan friary courtyard.
 *
 * WHY a theme object:
 * Ground, walls, roofs, and props all read colors from here. Changing
 * the courtyard's mood means editing this file, not hunting through
 * drawers. Building rectangles stay in buildingKit.js — this file is
 * paint only.
 *
 * The colors are original. They are a warm plaster-and-terracotta yard,
 * not a copy of any other game's lawn. Shades are real steps (lit, mid,
 * shade), not a single flat color and not random one-pixel noise.
 */

/** Warm yard in front of Our Lady Mary Untier of Knots Friary. */
export const FRANCISCAN_COURTYARD_THEME = {
  id: "friary-courtyard",
  label: "Friary Courtyard",
  buildingStyle: "franciscan",
  // Lawn — olive, not a bright sports-field green.
  grassA: "#6d8a3e",
  grassB: "#7e9a4c",
  grassBlade: "#2c4318",
  grassLit: "#d5e2a4",
  grassShade: "#4f6830",
  grassTip: "#e7f0c4",
  // Flagstones and masonry.
  stoneA: "#e4d3b0",
  stoneB: "#cbb892",
  stoneC: "#a89070",
  mortar: "#7d6a50",
  // Warm plaster courses.
  plaster: "#f4e6cc",
  plasterLit: "#fff6e6",
  plasterShade: "#d9c4a2",
  plasterCourse: "#e6d2b0",
  // Pitched terracotta roof. Left slope lit, right slope in shade.
  terracotta: "#c45c38",
  terracottaLit: "#e18458",
  terracottaShade: "#8d3b24",
  terracottaDeep: "#5e2618",
  // Wood for the door, porch, and benches.
  wood: "#8d5a32",
  woodLit: "#c48a56",
  woodDark: "#3e2414",
  soil: "#6a4428",
  // Cypress and olive. Different silhouettes, related greens.
  cypress: "#1c4030",
  cypressLit: "#3e6a48",
  olive: "#6d7840",
  oliveLit: "#b0bc78",
  flowerRose: "#c45a68",
  flowerGold: "#e2b44a",
  flowerWhite: "#f7f3ea",
  // Window glass.
  glass: "#1a3438",
  glassLit: "#d5f2f0",
  glassMid: "#6aa8a4",
  // Habit and cord live on the sprites; the yard still names them so
  // the sign, bell, and plaster share one warm family.
  cord: "#f3e6c8",
  ink: "#1c140e",
  // Our Lady's mantle — scenery, not an item.
  marian: "#3a5278",
  marianLit: "#d5e0f0",
  // Street edge south of the wall. The door mats are never this color.
  road: "#5a514a",
  roadShade: "#3c3632",
  walk: "#cfc0a6",
};

const BY_ID = {
  "friary-courtyard": FRANCISCAN_COURTYARD_THEME,
  // The playable map id uses the courtyard palette. One area, one theme.
  "friary-grounds": FRANCISCAN_COURTYARD_THEME,
};

export function themeFor(id) {
  return BY_ID[id] || FRANCISCAN_COURTYARD_THEME;
}

export function knownThemeIds() {
  return ["friary-courtyard"];
}
