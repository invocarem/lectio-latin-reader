import { proverbs as source } from "./work";
import { proverbs } from "./index";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Proverbs. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [
  33, 22, 35, 27, 23, 35, 27, 36, 18, 32, 31, 28, 25, 35, 33, 33, 28, 24, 29,
  30, 31, 29, 35, 34, 28, 28, 27, 28, 27, 33, 31,
];

function versesIn(chapterId: string) {
  return proverbs.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("proverbs content", () => {
  test("thirty-one chapters and 915 verses", () => {
    expect(proverbs.chapters).toHaveLength(31);
    expect(proverbs.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(proverbs.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of proverbs.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of proverbs.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = proverbs.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of proverbs.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("proverbs:1")[0];
    expect(first.id).toBe(proverbs.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("proverbs:1")[1].heading).toBeNull();
    expect(versesIn("proverbs:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(915);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("proverbs:1")[0];
    expect(first.latin).toBe("Parabolae Salomonis, filii David, regis Israel,");
    expect(first.english).toBe(
      "The parables of Solomon, the son of David, king of Israel,",
    );

    const strong = versesIn("proverbs:31").find((unit) => unit.section === 10);
    expect(strong?.latin).toContain("Mulierem fortem quis inveniet?");
    expect(strong?.english).toContain("Who shall find a valiant woman?");

    const last = versesIn("proverbs:31").at(-1);
    expect(last?.section).toBe(31);
    expect(last?.latin).toContain("Date ei de fructu manuum suarum");
    expect(last?.english).toContain("Give her of the fruit of her hands");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(proverbs.session).toBe(true);
    expect(proverbs.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
  });
});

describe("proverbs study", () => {
  const units = proverbs.study?.units ?? [];
  const studyChapters = proverbs.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(proverbs.studyEnabled).toBe(true);
    expect(proverbs.study?.mount).toBe("caput");
    expect(proverbs.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(915);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(31);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the thirty-one chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 31 }, (_, index) => index + 1),
    );
    for (const chapter of studyChapters) {
      expect(chapter.capLabel).toBe("Caput");
      expect(chapter.title).toBe("");
    }
    for (const [index, chapter] of studyChapters.entries()) {
      const verses = units.filter((unit) => unit.caput === chapter.caput);
      expect(verses).toHaveLength(VERSES_PER_CHAPTER[index]);
      expect(chapter.firstUnitId).toBe(verses[0].id);
    }
  });

  test("study reuses the lectio verse ids, so a focus survives both modes", () => {
    expect(units.map((unit) => unit.id)).toEqual(proverbs.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});

describe("proverbs fold and lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    no_gloss_count?: number;
    form_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("no verse keeps the diaeresis", () => {
    for (const unit of proverbs.lectio) {
      expect(unit.latin).not.toContain("ë");
    }
  });

  // The wikitext breaks a paragraph inside 19:7; the verse is joined here.
  test("19:7 is one verse, not a stray unnumbered line", () => {
    const verse = proverbs.lectio.find(
      (unit) => unit.chapterId === "proverbs:19" && unit.section === 7,
    );
    expect(verse?.latin).toContain("Qui tantum verba sectatur nihil habebit;");
    expect(verse?.latin).not.toContain("\n");
  });

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("proverbs");
    const missing = new Set<string>();
    for (const unit of proverbs.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the lexicon is a fresh Whitaker analysis, not the borrowed stopgap", () => {
    expect(lex.form_count).toBe(3426);
    expect(lex.entries).toHaveLength(3426);
    expect(lex.no_gloss_count).toBe(3);
    expect(lex.curated_count).toBe(0);
    expect(lexiconFor("proverbs").lookup("Israel")?.no_gloss).toBe(false);
  });
});
