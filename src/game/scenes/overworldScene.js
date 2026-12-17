/**
 * overworldScene.js
 * The Franciscan friary yard.
 *
 * The ground is one offscreen canvas (art.js). People are small canvases
 * uploaded as nearest-neighbor sprites. Walking only swaps the sprite
 * frame — it does not repaint the friary.
 *
 * Rules stay in src/lib: movement, quests, and the save shape.
 */

import { Container, Sprite, Texture, TextureStyle } from "pixi.js";
import { paintObjectiveCanvas, paintSpriteCanvas, paintWorldCanvas, SPRITE_H } from "@/game/art";
import { lookForNpc, lookForRank } from "@/game/art/characters";
import { characterCacheKey, clearTextureCache } from "@/game/art/textureCache";
import { FRIARY_MAP, MAP_ID, TILE } from "@/game/town";
import { TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH } from "@/lib/constants";
import { chooseWorldScale, frameCamera } from "@/lib/viewport";
import { facingFromAction, facingTile, tryStep } from "@/lib/movement";
import { applyQuestAction, currentObjective } from "@/lib/quests";

const STEP_MS = 160;
const FRAME_MS = 120;

// Pixi 8 samples textures with nearest-neighbor so the integer scale stays sharp.
TextureStyle.defaultOptions.scaleMode = "nearest";

function nearest(canvas) {
  const texture = Texture.from(canvas);
  if (texture.source) {
    texture.source.scaleMode = "nearest";
    texture.source.autoGenerateMipmaps = false;
  }
  return texture;
}

/**
 * @param {object} hooks
 * @param {object} hooks.save
 * @param {(next: object) => void} hooks.onStateChange
 * @param {(payload: { speaker: string, lines: string[] }) => void} hooks.onDialogue
 * @param {() => void} [hooks.onOpenMenu]
 * @param {() => void} [hooks.onBeep]
 * @param {() => void} [hooks.onStep]
 */
export function createOverworldScene(hooks) {
  const map = FRIARY_MAP;
  const root = new Container();
  const world = new Container();
  root.addChild(world);

  const mapSprite = new Sprite(nearest(paintWorldCanvas(map)));
  mapSprite.roundPixels = true;
  world.addChild(mapSprite);

  const actorLayer = new Container();
  actorLayer.sortableChildren = true;
  world.addChild(actorLayer);

  let hudSprite = null;
  let hudText = "";
  // CSS pixels of the playfield. The engine updates these on resize.
  let viewCssW = VIEW_WIDTH;
  let viewCssH = VIEW_HEIGHT;
  let viewScale = 1;
  // paintObjectiveCanvas is 9px tall. Kept here so the banner and the
  // dialogue plate can share one gap.
  const OBJECTIVE_H = 9;

  let state = syncFromSave(hooks.save);
  /** @type {Set<string>} */
  const held = new Set();
  let stepCooldown = 0;
  let frameTimer = 0;
  let walkFrame = 0;
  let moving = false;
  /** @type {Map<string, Sprite>} */
  const actorSprites = new Map();
  /** @type {Map<string, import("pixi.js").Texture>} */
  const frames = new Map();

  function blockers() {
    return map.npcs.map((n) => ({ x: n.x, y: n.y }));
  }

  function characterTexture(look, facing, frame) {
    const key = characterCacheKey(look, facing, frame);
    if (!frames.has(key)) {
      frames.set(key, nearest(paintSpriteCanvas(look, facing, frame)));
    }
    return frames.get(key);
  }

  function placeActor(id, look, facing, frame, tx, ty) {
    const tex = characterTexture(look, facing, frame);
    let sprite = actorSprites.get(id);
    if (!sprite) {
      sprite = new Sprite(tex);
      sprite.roundPixels = true;
      actorSprites.set(id, sprite);
      actorLayer.addChild(sprite);
    } else if (sprite.texture !== tex) {
      sprite.texture = tex;
    }
    // Feet sit on the bottom of the tile. The head hangs into the tile above.
    sprite.x = tx * TILE_SIZE;
    sprite.y = ty * TILE_SIZE - (SPRITE_H - TILE_SIZE);
    sprite.zIndex = ty;
    sprite.visible = true;
  }

  function layoutHud() {
    if (!hudSprite) return;
    // Bottom-left of the playfield, in screen pixels. Scaling the 9px
    // plate by the same integer as the yard keeps the letters crisp.
    // WHY every resize, not only when the words change: the first paint
    // happens before the host has its desktop size. Skipping the move
    // left the plate on the building.
    hudSprite.scale.set(viewScale);
    hudSprite.x = 8;
    hudSprite.y = Math.round(viewCssH - OBJECTIVE_H * viewScale - 6);
  }

  function paintHud() {
    const text = currentObjective(state);
    if (text !== hudText || !hudSprite) {
      hudText = text;
      const tex = nearest(paintObjectiveCanvas(text));
      if (!hudSprite) {
        hudSprite = new Sprite(tex);
        hudSprite.roundPixels = true;
        root.addChild(hudSprite);
      } else {
        hudSprite.texture = tex;
      }
    }
    layoutHud();
  }

  function paint() {
    for (const sprite of actorSprites.values()) sprite.visible = false;

    const drawOrder = [...map.npcs].sort((a, b) => a.y - b.y);
    for (const npc of drawOrder) {
      placeActor(npc.id, lookForNpc(npc.id), npc.facing, 0, npc.x, npc.y);
    }
    placeActor(
      "player",
      lookForRank(state.rank),
      state.facing,
      moving ? walkFrame : 0,
      state.x,
      state.y,
    );
    centerCamera();
    paintHud();
  }

  function centerCamera() {
    const focusX = state.x * TILE + TILE / 2;
    // In the yard, look up so the roof stays on screen while you stand
    // in front of the door. Farther south, follow the player normally.
    const lookUp = state.y <= 8 ? TILE * 2 : 0;
    const focusY = state.y * TILE + TILE / 2 - lookUp;
    const viewW = viewCssW / viewScale;
    const viewH = viewCssH / viewScale;
    const framed = frameCamera({
      focusX,
      focusY,
      viewW,
      viewH,
      mapPixelW: map.width * TILE,
      mapPixelH: map.height * TILE,
    });
    // Integer zoom + integer camera. A half pixel shimmers while walking.
    world.scale.set(viewScale);
    world.position.set(-framed.camX * viewScale, -framed.camY * viewScale);
  }

  function emitState() {
    const next = {
      ...hooks.save,
      ...state,
      position: { x: state.x, y: state.y, mapId: MAP_ID },
      facing: state.facing,
      rank: state.rank,
      role: state.role,
      tasks: state.tasks,
      hasBag: state.hasBag,
    };
    hooks.onStateChange?.(next);
  }

  function tryMove(facing) {
    state.facing = facing;
    const result = tryStep({
      map,
      x: state.x,
      y: state.y,
      facing,
      blockers: blockers(),
    });
    if (result.moved) {
      state.x = result.x;
      state.y = result.y;
      moving = true;
      hooks.onStep?.();
      emitState();
    }
    paint();
  }

  function interact() {
    const front = facingTile(state.x, state.y, state.facing);
    const npc = map.npcs.find((n) => n.x === front.x && n.y === front.y);
    const prop = map.props.find((p) => p.x === front.x && p.y === front.y);
    const frontTile = map.tiles[front.y]?.[front.x];

    let actionId = null;
    let speaker = "";

    if (npc?.id === "local-servant") {
      actionId = "servant-intro";
      speaker = "Local Servant";
    } else if (npc?.id === "garden-friar") {
      actionId = "obedience-help";
      speaker = "Brother Garden";
    } else if (npc?.id === "neighbor") {
      if (state.tasks?.introduced && state.hasBag !== false && !state.tasks?.poverty) {
        actionId = "poverty-give";
      } else {
        actionId = "neighbor-chat";
      }
      speaker = "Neighbor";
    } else if (prop?.id === "ourLady") {
      actionId = "chastity-pray";
      speaker = "Our Lady Untier of Knots";
    } else if (prop?.id === "crucifix") {
      actionId = "crucifix-pray";
      speaker = "";
    } else if (frontTile?.id === "door") {
      hooks.onDialogue?.({
        speaker: "",
        lines: ["The door is shut. The Local Servant meets seekers in the yard."],
      });
      hooks.onBeep?.();
      return;
    }

    if (!actionId) return;

    const result = applyQuestAction(state, actionId);
    state = {
      ...state,
      ...result.state,
      tasks: result.state.tasks,
      rank: result.state.rank ?? state.rank,
      role: result.state.role ?? state.role,
      hasBag: result.state.hasBag,
    };
    emitState();
    paint();
    hooks.onBeep?.();
    hooks.onDialogue?.({ speaker, lines: result.lines });
  }

  paint();

  return {
    root,
    setHeld(action, isDown) {
      if (!action) return;
      if (isDown) held.add(action);
      else held.delete(action);
    },
    clearHeld() {
      held.clear();
    },
    handleAction(action) {
      if (!action) return;
      if (action === "start") {
        hooks.onOpenMenu?.();
        return;
      }
      const facing = facingFromAction(action);
      if (facing) {
        tryMove(facing);
        stepCooldown = STEP_MS;
        return;
      }
      if (action === "a") interact();
    },
    applySave(save) {
      state = syncFromSave(save);
      paint();
    },
    setViewport(cssW, cssH) {
      viewCssW = Math.max(1, Math.round(cssW));
      viewCssH = Math.max(1, Math.round(cssH));
      viewScale = chooseWorldScale(viewCssW, viewCssH, TILE_SIZE);
      centerCamera();
      paintHud();
    },
    getPixelScale() {
      return viewScale;
    },
    tick(deltaMs) {
      stepCooldown = Math.max(0, stepCooldown - deltaMs);
      const dir = firstHeld(["up", "down", "left", "right"], held);
      if (dir) {
        frameTimer += deltaMs;
        if (frameTimer >= FRAME_MS) {
          frameTimer = 0;
          walkFrame = (walkFrame + 1) % 4;
        }
        if (stepCooldown <= 0) {
          tryMove(dir);
          stepCooldown = STEP_MS;
        } else {
          moving = true;
          paint();
        }
      } else if (moving) {
        moving = false;
        walkFrame = 0;
        frameTimer = 0;
        paint();
      }
    },
    destroy() {
      clearTextureCache();
      for (const tex of frames.values()) tex.destroy(true);
      frames.clear();
      root.destroy({ children: true });
    },
  };
}

function firstHeld(order, held) {
  for (const key of order) {
    if (held.has(key)) return key;
  }
  return null;
}

function syncFromSave(save) {
  const spawn = FRIARY_MAP.spawn;
  const pos = save?.position || {};
  const mapOk = !pos.mapId || pos.mapId === MAP_ID || pos.mapId === "grounds";
  const x = mapOk && typeof pos.x === "number" ? pos.x : spawn.x;
  const y = mapOk && typeof pos.y === "number" ? pos.y : spawn.y;
  return {
    x: clamp(x, 0, FRIARY_MAP.width - 1),
    y: clamp(y, 0, FRIARY_MAP.height - 1),
    facing: save?.facing === "up" || save?.facing === "left" || save?.facing === "right"
      ? save.facing
      : "down",
    rank: save?.rank || "applicant",
    role: save?.role || "seeker",
    tasks: save?.tasks || {
      introduced: false,
      poverty: false,
      chastity: false,
      obedience: false,
      received: false,
    },
    hasBag: save?.hasBag !== false,
  };
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, Math.round(n)));
}
