import { canticum } from "./index";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * Canticum has no per-work content test (its shape is covered by the shared
 * lectio tests), but the diaeresis fold and the curated place names are worth
 * pinning: the Song is where the fold first bit.
 */
describe("canticum fold and lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("no verse keeps the diaeresis", () => {
    for (const unit of canticum.lectio) {
      expect(unit.latin).not.toContain("ë");
    }
  });

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("canticum");
    const missing = new Set<string>();
    for (const unit of canticum.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded Israel and aloe are Whitaker words, and the place cards survive", () => {
    const lexicon = lexiconFor("canticum");
    expect(lexicon.lookup("Israël")).toBeUndefined();
    expect(lexicon.lookup("Israel")?.no_gloss).toBe(false);
    expect(lexicon.lookup("aloë")).toBeUndefined();
    expect(lexicon.lookup("aloe")?.no_gloss).toBe(false);
    expect(lexicon.lookup("Galaad")?.curated).toBe(true);
    expect(lex.curated_count).toBe(8);
  });
});
