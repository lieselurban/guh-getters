// Shared by the client (instant feedback) and the worker (source of truth).

export const MAX_NAME_LENGTH = 40;

/** Uppercase and strip spaces/dashes: "guh-123" -> "GUH123". */
export function normalizePlate(input: string): string {
  return input.toUpperCase().replace(/[\s-]+/g, "");
}

/** Returns the canonical plate ("GUH123") or null if invalid. */
export function parsePlate(input: string): string | null {
  const plate = normalizePlate(input);
  return /^GUH\d{3}$/.test(plate) ? plate : null;
}

/** "GUH123" -> "GUH 123" */
export function displayPlate(canonical: string): string {
  return `${canonical.slice(0, 3)} ${canonical.slice(3)}`;
}

/** Trim and collapse internal whitespace, keeping the user's casing. */
export function cleanName(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

/** Dedupe key: "  Liesel   KING " -> "liesel king". */
export function nameKey(input: string): string {
  return cleanName(input).toLowerCase();
}

/** Returns an error message, or null if the name is acceptable. */
export function validateName(input: string): string | null {
  const name = cleanName(input);
  if (!name) return "Please enter a name.";
  if (name.length > MAX_NAME_LENGTH) return `Names can be at most ${MAX_NAME_LENGTH} characters.`;
  return null;
}
