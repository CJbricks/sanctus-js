/**
 * townThemes.test.js
 * The friary yard has one warm palette, shared by the map and both buildings.
 * It must not collapse into a single flat color.
 */

import { describe, expect, it } from "vitest";
import {
  FRANCISCAN_COURTYARD_THEME,
  knownThemeIds,
  themeFor,
} from "@/game/townThemes";
import { FRIARY_MAP } from "@/game/town";

describe("friary courtyard theme", () => {
  it("registers the courtyard and serves it for the playable map", () => {
    expect(knownThemeIds()).toEqual(["friary-courtyard"]);
    expect(themeFor("friary-courtyard")).toBe(FRANCISCAN_COURTYARD_THEME);
    expect(themeFor("friary-grounds")).toBe(FRANCISCAN_COURTYARD_THEME);
    expect(FRIARY_MAP.themeId).toBe("friary-courtyard");
  });

  it("keeps plaster, terracotta, and grass as different materials", () => {
    const theme = FRANCISCAN_COURTYARD_THEME;
    expect(theme.buildingStyle).toBe("franciscan");
    expect(theme.grassA).not.toBe(theme.plaster);
    expect(theme.grassA).not.toBe(theme.terracotta);
    expect(theme.plaster).not.toBe(theme.terracotta);
    expect(theme.terracottaLit).not.toBe(theme.terracottaShade);
    expect(theme.stoneA).not.toBe(theme.stoneC);
    // Not the bright sports-field green used by other projects' lawns.
    expect(theme.grassA).not.toBe("#4ea33b");
    expect(theme.grassA).not.toBe("#59b246");
  });
});
