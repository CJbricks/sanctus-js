/**
 * DialogueBox.js
 * GBC text window for the friary yard.
 *
 * The words still come from dialogue.js (typewriter, A, B). This file
 * only paints them. Letters are the 3×5 bitmap font on a flat cream
 * plate with a dark frame, then CSS scales that canvas by the same
 * whole number as the game. No gradient and no parchment texture —
 * those went muddy against the yard.
 */

"use client";

import { useEffect, useRef } from "react";
import { paintDialogueCanvas } from "@/game/art";

/**
 * @param {object} props
 * @param {string} props.text
 * @param {string} [props.speaker]
 * @param {boolean} [props.showCursor]
 * @param {() => void} [props.onAdvance]
 * @param {() => void} [props.onCancel]
 */
export function DialogueBox({
  text,
  speaker,
  showCursor = false,
  onAdvance,
  onCancel,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || text == null) return undefined;
    const painted = paintDialogueCanvas({ speaker, text, showCursor });
    canvas.width = painted.width;
    canvas.height = painted.height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(painted, 0, 0);
    return undefined;
  }, [speaker, text, showCursor]);

  if (text == null) return null;

  const label = speaker ? `${speaker}. ${text}` : text;

  return (
    <div
      className="dialogue-box"
      data-testid="dialogue-box"
      role="dialog"
      aria-live="polite"
      aria-label={label}
      onClick={onAdvance}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " " || event.key === "z" || event.key === "Z") {
          event.preventDefault();
          onAdvance?.();
        }
        if (event.key === "Escape" || event.key === "x" || event.key === "X") {
          event.preventDefault();
          onCancel?.();
        }
      }}
      tabIndex={0}
    >
      <canvas ref={ref} />
    </div>
  );
}
