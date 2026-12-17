/**
 * engine.js
 * Tiny Pixi scene host for SANCTUS.
 *
 * Owns one Application, swaps title ↔ calling ↔ overworld, and forwards
 * game actions from the React input layer. Drawing stays in scenes;
 * this file is just the stage manager + ticker.
 *
 * WHY a thin engine:
 * Overworld, menus, and future maps plug in here without rewriting the
 * React canvas host.
 */

import { Application, Container, TextureStyle } from "pixi.js";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/lib/constants";
import { PIXEL_SCALE_MODE, applyCrispCanvas, placeFixedScreen } from "@/lib/viewport";
import {
  playConfirmBeep,
  playCursorTick,
  startFriaryLoop,
  stopFriaryLoop,
} from "@/game/audio/engine";
import { createTitleScene } from "@/game/scenes/titleScene";
import { createCallingScene } from "@/game/scenes/callingScene";
import { createOverworldScene } from "@/game/scenes/overworldScene";
import { loadSave } from "@/lib/save";

/**
 * Boot Pixi into a DOM element and return a controller handle.
 *
 * @param {HTMLElement} host
 * @param {object} handlers
 * @param {(callingId: string) => void} handlers.onCallingChosen
 * @param {(payload: { speaker: string, lines: string[] }) => void} [handlers.onDialogue]
 * @param {(state: object) => void} [handlers.onStateChange]
 * @param {() => void} [handlers.onOpenMenu]
 * @param {() => void} [handlers.onTitle]
 * @param {(info: { cssW: number, cssH: number, scale: number, mode: string }) => void} [handlers.onViewport]
 */
export async function createGameEngine(host, handlers) {
  // Nearest-neighbor is the default for every texture this app uploads.
  // The world is then zoomed by a whole number of screen pixels.
  TextureStyle.defaultOptions.scaleMode = PIXEL_SCALE_MODE;

  const app = new Application();
  const bootW = Math.max(VIEW_WIDTH, Math.round(host.clientWidth) || 0);
  const bootH = Math.max(VIEW_HEIGHT, Math.round(host.clientHeight) || 0);
  const initOptions = {
    width: bootW,
    height: bootH,
    backgroundColor: 0x6d8a3e,
    antialias: false,
    // WHY resolution 1: devicePixelRatio would make the integer zoom
    // land between screen pixels. roundPixels keeps sprites on the grid.
    roundPixels: true,
    resolution: 1,
    autoDensity: false,
  };
  try {
    await app.init({ ...initOptions, preference: "webgl" });
  } catch {
    await app.init({ ...initOptions, preference: "canvas" });
  }

  const canvas = app.canvas;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  applyCrispCanvas(canvas);
  host.appendChild(canvas);

  const stageRoot = new Container();
  app.stage.addChild(stageRoot);

  /** @type {{ root: Container, handleAction: Function, tick: Function, destroy: Function, setHeld?: Function, clearHeld?: Function, applySave?: Function } | null} */
  let scene = null;
  /** @type {"title"|"calling"|"overworld"} */
  let mode = "title";
  let lastW = 0;
  let lastH = 0;

  /**
   * Size the renderer to the playfield. Menus are a 320×288 board
   * integer-scaled and centered. The yard zooms inside the same pixels
   * so a desktop shows more than one handheld screen.
   */
  function layoutScene() {
    const cssW = Math.round(host.clientWidth);
    const cssH = Math.round(host.clientHeight);
    if (cssW < 2 || cssH < 2 || !scene) return;
    lastW = cssW;
    lastH = cssH;
    if (app.renderer.width !== cssW || app.renderer.height !== cssH) {
      app.renderer.resize(cssW, cssH);
    }
    if (mode === "overworld" && typeof scene.setViewport === "function") {
      scene.root.scale.set(1);
      scene.root.position.set(0, 0);
      scene.setViewport(cssW, cssH);
      handlers.onViewport?.({
        cssW,
        cssH,
        scale: scene.getPixelScale?.() ?? 1,
        mode,
      });
      return;
    }
    const placed = placeFixedScreen(cssW, cssH, VIEW_WIDTH, VIEW_HEIGHT);
    scene.root.scale.set(placed.scale);
    scene.root.position.set(placed.x, placed.y);
    handlers.onViewport?.({ cssW, cssH, scale: placed.scale, mode });
  }

  function showScene(next, nextMode) {
    if (scene) {
      stageRoot.removeChild(scene.root);
      scene.destroy();
    }
    scene = next;
    mode = nextMode;
    stageRoot.addChild(scene.root);
    layoutScene();
  }

  function showTitle() {
    stopFriaryLoop();
    handlers.onTitle?.();
    const existing = loadSave();
    showScene(
      createTitleScene({
        hasSave: Boolean(existing),
        onStart: () => showCalling(),
        onContinue: () => {
          const save = loadSave();
          if (save?.callingId === "franciscan") {
            showOverworld(save);
          } else if (save) {
            // Non-Franciscan saves: back to calling with a note via React.
            handlers.onCallingChosen(save.callingId);
          } else {
            showCalling();
          }
        },
        onBeep: () => playConfirmBeep(),
      }),
      "title",
    );
  }

  function showCalling() {
    stopFriaryLoop();
    showScene(
      createCallingScene({
        onChoose: (id) => handlers.onCallingChosen(id),
        onBack: () => showTitle(),
        onMove: () => playCursorTick(),
        onBeep: () => playConfirmBeep(),
      }),
      "calling",
    );
  }

  function showOverworld(save) {
    startFriaryLoop();
    showScene(
      createOverworldScene({
        save,
        renderer: app.renderer,
        onStateChange: (next) => handlers.onStateChange?.(next),
        onDialogue: (payload) => handlers.onDialogue?.(payload),
        onOpenMenu: () => handlers.onOpenMenu?.(),
        onBeep: () => playConfirmBeep(),
      }),
      "overworld",
    );
  }

  showTitle();

  app.ticker.add((ticker) => {
    const w = Math.round(host.clientWidth);
    const h = Math.round(host.clientHeight);
    if (w !== lastW || h !== lastH) layoutScene();
    scene?.tick?.(ticker.deltaMS);
  });

  return {
    /** Forward a normalized game action from keyboard or touch. */
    handleAction(action) {
      if (!action) return;
      scene?.handleAction?.(action);
    },
    setHeld(action, isDown) {
      scene?.setHeld?.(action, isDown);
    },
    clearHeld() {
      scene?.clearHeld?.();
    },
    goTitle: showTitle,
    goCalling: showCalling,
    goOverworld: showOverworld,
    getMode: () => mode,
    applySave(save) {
      scene?.applySave?.(save);
    },
    destroy() {
      stopFriaryLoop();
      if (scene) scene.destroy();
      scene = null;
      app.destroy(true);
      if (canvas.parentNode === host) host.removeChild(canvas);
    },
  };
}
