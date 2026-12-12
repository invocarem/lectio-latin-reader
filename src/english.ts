/**
 * English beside the Latin, the English alone, or the Latin alone, for Lectio,
 * Study and Cursus. One switch walks the three states in order:
 * latin -> both -> english -> latin.
 */

export type EnglishMode = "latin" | "both" | "english";

export const ENGLISH_KEY = "lectio.english";

/** Saved choice. The Latin alone is the default. */
export function parseEnglish(stored: string | null): EnglishMode {
  if (stored === "english") return "english";
  // "on" is what the two-state switch saved before there was a third state.
  if (stored === "on" || stored === "both") return "both";
  return "latin";
}

/** The one switch walks latin -> both -> english -> latin. */
export function nextEnglish(mode: EnglishMode): EnglishMode {
  if (mode === "latin") return "both";
  if (mode === "both") return "english";
  return "latin";
}
