/**
 * characters.js
 * Which outfit a person wears.
 *
 * The pixels themselves live in src/game/sprites.js (a plain grid the
 * tests can measure). This file only maps a rank or an NPC id to a
 * look name, so the overworld does not need to know the colors.
 *
 * pilgrim  — lay clothes at the door
 * postulant — modest gray outfit after the three tasks, not a habit yet
 * servant / friar — brown habit, cord, sandals
 * neighbor — street clothes
 */

/** @param {string} rank */
export function lookForRank(rank) {
  return rank === "postulant" ? "postulant" : "pilgrim";
}

/** @param {string} npcId */
export function lookForNpc(npcId) {
  if (npcId === "local-servant") return "servant";
  if (npcId === "garden-friar") return "friar";
  if (npcId === "neighbor") return "neighbor";
  return "pilgrim";
}
