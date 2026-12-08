/**
 * English on or off, for Lectio, Study and Cursus. Latin is always shown in
 * all three, so this one switch only says whether the English is beside it.
 */

export const ENGLISH_KEY = "lectio.english";

/** Saved choice. English is shown unless it was turned off. */
export function parseEnglish(stored: string | null): boolean {
  return stored !== "off";
}
