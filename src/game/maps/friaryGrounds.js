/**
 * friaryGrounds.js
 * Editable tile map for the Franciscan benchmark screen:
 * the yard of Our Lady Mary Untier of Knots Friary.
 *
 * HOW TO EDIT:
 * Each character is one 32×32 tile (see LEGEND). Keep every row the
 * same length. `@` is where the pilgrim starts. NPC letters become
 * people. The friary and the archway are NOT drawn with letters —
 * their rectangles live in buildingKit.js and town.js stamps them on
 * top of this ground. That way a door cannot drift away from its mat.
 *
 * WHY a plain string grid:
 * The yard can change without touching the pixel painter. Tests import
 * the same rows the game uses.
 */

/** @typedef {"up"|"down"|"left"|"right"} Facing */

export const MAP_ID = "friary-grounds";

/**
 * Where the kit buildings sit, in tiles. Width, height, and the door
 * come from buildingKit so this list cannot disagree with the paint.
 */
export const FRIARY_PLACEMENTS = [
  { id: "friary", x: 0, y: 0 },
  { id: "archway", x: 7, y: 0 },
];

/**
 * Legend. Solid tiles block walking. Building footprints are stamped
 * later and are solid even if the letter under them is grass.
 *
 * # low stone wall   . grass   , flagstone   g herb bed
 * T cypress (solid)  O olive (solid)   n bench (solid)   w well (solid)
 * o Our Lady (solid) x wayside cross (solid)
 * = road   : sidewalk
 * @ pilgrim start    S Local Servant   F Brother Garden   N neighbor
 */
export const LEGEND = {
  "#": { id: "wall", solid: true },
  ".": { id: "grass", solid: false },
  ",": { id: "flagstone", solid: false },
  g: { id: "herb", solid: false },
  T: { id: "cypress", solid: true },
  O: { id: "olive", solid: true },
  n: { id: "bench", solid: true },
  w: { id: "well", solid: true },
  o: { id: "ourLady", solid: true },
  x: { id: "crucifix", solid: true },
  "=": { id: "road", solid: false },
  ":": { id: "sidewalk", solid: false },
  "@": { id: "flagstone", solid: false },
  S: { id: "flagstone", solid: false },
  F: { id: "herb", solid: false },
  N: { id: "sidewalk", solid: false },
};

/**
 * 24 wide × 16 tall.
 * Top: friary (stamped on columns 0–5) and archway (columns 7–9).
 * Middle: flagstone yard, servant, herbs, well, bench, trees.
 * Row 8: low wall with a gate. South of that, the street and the neighbor.
 */
export const RAW_ROWS = [
  "........................",
  "........................",
  "........................",
  "........................",
  "......T.,...............",
  ",,,,@,,S,,,,,,,,,,,,,,,,",
  "T,,,,,,,w,o,,T,,,,,,,,,,",
  ",,,g,g,,n,x,F,O,,T,,,,,,",
  "####..##################",
  "........................",
  "::::::::::::::::::::::::",
  "========================",
  "========================",
  ":::::N::::::::::::::::::",
  "........................",
  "........................",
];

/**
 * Parse the letters into tiles, spawn, and NPCs.
 * Does not stamp buildings — town.js does that, then exports FRIARY_MAP.
 * @param {string[]} [rows]
 */
export function parseFriaryGround(rows = RAW_ROWS) {
  const height = rows.length;
  const width = rows[0].length;
  for (const row of rows) {
    if (row.length !== width) {
      throw new Error("friaryGrounds: every row must be the same length");
    }
  }

  /** @type {{ id: string, solid: boolean, ch: string, paint: string, buildingId: string | null }[][]} */
  const tiles = [];
  let spawn = { x: 4, y: 6 };
  /** @type {{ id: string, name: string, x: number, y: number, facing: Facing }[]} */
  const npcs = [];

  for (let y = 0; y < height; y += 1) {
    const row = [];
    for (let x = 0; x < width; x += 1) {
      const ch = rows[y][x];
      const def = LEGEND[ch] || LEGEND["."];
      row.push({
        id: def.id,
        solid: def.solid,
        ch,
        // paint stays put when a building is stamped, so roof corners
        // can still show the yard underneath.
        paint: def.id,
        buildingId: null,
      });

      if (ch === "@") spawn = { x, y };
      if (ch === "S") {
        npcs.push({
          id: "local-servant",
          name: "Local Servant",
          x,
          y,
          facing: "down",
        });
      }
      if (ch === "F") {
        npcs.push({
          id: "garden-friar",
          name: "Brother Garden",
          x,
          y,
          facing: "left",
        });
      }
      if (ch === "N") {
        npcs.push({
          id: "neighbor",
          name: "Neighbor",
          x,
          y,
          facing: "up",
        });
      }
    }
    tiles.push(row);
  }

  return {
    id: MAP_ID,
    width,
    height,
    tiles,
    spawn,
    npcs,
    props: findProps(tiles),
  };
}

function findProps(tiles) {
  const props = [];
  for (let y = 0; y < tiles.length; y += 1) {
    for (let x = 0; x < tiles[y].length; x += 1) {
      const id = tiles[y][x].paint;
      if (id === "ourLady" || id === "crucifix") {
        props.push({ id, x, y });
      }
    }
  }
  return props;
}
