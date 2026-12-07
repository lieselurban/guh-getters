// Validated categorical palette (fixed order, never cycled). Players get a slot by
// signup order so their color never changes; anyone past slot 8 folds into "Others".
const PALETTE = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"];
export const OTHER_COLOR = "#8a8984";
export const MAX_COLORED_PLAYERS = PALETTE.length;

/** Map of playerId -> color, given every player's id. */
export function playerColors(playerIds: number[]): Map<number, string> {
  const sorted = [...playerIds].sort((a, b) => a - b);
  return new Map(sorted.map((id, i) => [id, PALETTE[i] ?? OTHER_COLOR]));
}
