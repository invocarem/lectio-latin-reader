import { corinthians1 as source } from "./work";
import { corinthians1 } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for 1 Corinthians. The Challoner Douay column
 * is translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [
  31, 16, 23, 21, 13, 20, 40, 13, 27, 33, 34, 31, 13, 40, 58, 24,
];

function versesIn(chapterId: string) {
  return corinthians1.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("corinthians1 content", () => {
  test("sixteen chapters and 437 verses", () => {
    expect(corinthians1.chapters).toHaveLength(16);
    expect(corinthians1.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(corinthians1.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of corinthians1.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of corinthians1.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = corinthians1.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of corinthians1.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("corinthians1:1")[0];
    expect(first.id).toBe(corinthians1.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("corinthians1:1")[1].heading).toBeNull();
    expect(versesIn("corinthians1:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(437);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("corinthians1:1")[0];
    expect(first.latin).toBe(
      "Paulus vocatus Apostolus Iesu Christi per voluntatem Dei, et Sosthenes frater,",
    );
    expect(first.english).toBe(
      "Paul, called to be an apostle of Jesus Christ by the will of God, and Sosthenes a brother,",
    );

    const charity = versesIn("corinthians1:13").at(-1);
    expect(charity?.section).toBe(13);
    expect(charity?.latin).toContain("maior autem horum est caritas");
    expect(charity?.english).toContain("the greatest of these is charity");

    const last = versesIn("corinthians1:16").at(-1);
    expect(last?.section).toBe(24);
    expect(last?.latin).toContain("Caritas mea cum omnibus vobis");
    expect(last?.english).toContain("My charity be with you all");
  });

  test("the four ë verses keep their diaeresis", () => {
    const verse = (chapterId: string, section: number) =>
      versesIn(chapterId).find((unit) => unit.section === section) ?? null;

    expect(verse("corinthians1:1", 11)?.latin).toContain("Chloës");
    expect(verse("corinthians1:9", 26)?.latin).toContain("aërem");
    expect(verse("corinthians1:10", 18)?.latin).toContain("Israël");
    expect(verse("corinthians1:14", 9)?.latin).toContain("aëra");
  });

  // Gutenberg #8300 drops "the third day" from 15:4 and slips in 15:8 and 9:1;
  // ingest_corinthians1() repairs all three against the Latin.
  test("the three repaired Douay verses read correctly", () => {
    const verse = (chapterId: string, section: number) =>
      versesIn(chapterId).find((unit) => unit.section === section) ?? null;

    expect(verse("corinthians1:15", 4)?.latin).toContain("tertia die");
    expect(verse("corinthians1:15", 4)?.english).toContain("rose again the third day");
    expect(verse("corinthians1:15", 8)?.english).toContain("out of due time");
    expect(verse("corinthians1:15", 8)?.english).not.toContain("tine");
    expect(verse("corinthians1:9", 1)?.english).toContain("Am not I free?");
    expect(verse("corinthians1:9", 1)?.english).not.toContain("Am I not I free?");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(corinthians1.session).toBe(true);
    expect(corinthians1.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("corinthians1");
    expect(workById("corinthians1")).toBe(corinthians1);
  });
});

describe("corinthians1 lexicon", () => {
  const lex = lexiconData as {
    form_count?: number;
    no_gloss_count?: number;
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  // The reader keeps these whole, but the extractor splits them at the ë, so
  // the word list has no key for any of the four spellings.
  const UNREACHABLE = ["aëra", "aërem", "chloës", "israël"];

  test("the four ë spellings are the only words the click path cannot resolve", () => {
    const lexicon = lexiconFor("corinthians1");
    const missing = new Set<string>();
    for (const unit of corinthians1.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing].sort()).toEqual([...UNREACHABLE].sort());
  });

  // A fifth diaeresis word would be a decision, not a silent pass: a trailing
  // ë resolves to the wrong key rather than none, so pin the tokens too.
  test("the only non-ascii words in the text are the four known spellings", () => {
    const tokens = new Set<string>();
    for (const unit of corinthians1.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (/[^\x00-\x7F]/.test(raw)) tokens.add(raw.toLowerCase());
      }
    }
    expect([...tokens].sort()).toEqual([...UNREACHABLE].sort());
  });

  test("the split fragments carry curated cards in the word list", () => {
    // The extractor tokenises [A-Za-z]+, so the spellings reach the list as
    // chlo, isra, ra and rem. The cards repair that data; they are not a click
    // path, which the test above pins down.
    const lexicon = lexiconFor("corinthians1");
    expect(lexicon.lookup("Chlo")?.edited?.lemma).toBe("Chloë");
    expect(lexicon.lookup("Isra")?.edited?.lemma).toBe("Israël");
    expect(lexicon.lookup("ra")?.edited?.lemma).toBe("aër");
    expect(lexicon.lookup("rem")?.edited?.lemma).toBe("aër");
    expect(lex.curated_count).toBe(4);
  });

  test("the unglossed forms are exactly the 11 names plus the three curated fragments", () => {
    const unglossed = lex.entries
      .filter((entry) => entry.no_gloss)
      .map((entry) => entry.key)
      .sort();
    expect(unglossed).toEqual([
      "achaiae",
      "achaici",
      "atha",
      "barnabas",
      "chlo",
      "iacobo",
      "isra",
      "maran",
      "priscilla",
      "ra",
      "sosthenes",
      "stephanae",
      "timotheum",
      "timotheus",
    ]);
    // rem does have Whitaker senses (of res); its card replaces a wrong gloss.
    expect(unglossed).not.toContain("rem");
    expect(lex.no_gloss_count).toBe(14);
    expect(lex.form_count).toBe(1948);
    expect(lex.entries).toHaveLength(1948);
  });
});

describe("corinthians1 study", () => {
  const units = corinthians1.study?.units ?? [];
  const studyChapters = corinthians1.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(corinthians1.studyEnabled).toBe(true);
    expect(corinthians1.study?.mount).toBe("caput");
    expect(corinthians1.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(437);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(16);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the sixteen chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 16 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(corinthians1.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
