import { mark as source } from "./work";
import { mark } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Mark. The Challoner Douay column follows
 * the same chapter and verse numbers — no join, no split. A count drift here
 * means an ingest regression.
 */
const VERSES_PER_CHAPTER = [45, 28, 35, 40, 43, 56, 37, 39, 49, 52, 33, 44, 37, 72, 47, 20];

function versesIn(chapterId: string) {
  return mark.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("mark content", () => {
  test("sixteen chapters and 677 verses", () => {
    expect(mark.chapters).toHaveLength(16);
    expect(mark.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(mark.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of mark.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of mark.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = mark.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of mark.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("mark:1")[0];
    expect(first.id).toBe(mark.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("mark:1")[1].heading).toBeNull();
    expect(versesIn("mark:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(677);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("mark:1")[0];
    expect(first.latin).toContain("Initium Evangelii Iesu Christi");
    expect(first.english).toContain("The beginning of the gospel of Jesus Christ");

    const last = versesIn("mark:16").at(-1);
    expect(last?.section).toBe(20);
    expect(last?.latin).toContain("Domino cooperante");
    expect(last?.english).toContain("the Lord working withal");
  });

  // Gutenberg #8300 drops short words, misreads letters and prints apostrophe
  // and comma slips; ingest_mark() repairs each one against the Latin.
  test("the nine repaired Douay verses read correctly", () => {
    const verse = (chapterId: string, section: number) =>
      versesIn(chapterId).find((unit) => unit.section === section) ?? null;

    expect(verse("mark:1", 6)?.english).toContain("clothed with camel's hair");
    expect(verse("mark:8", 39)?.english).toContain("Amen I say to you");
    expect(verse("mark:8", 39)?.english).not.toContain("Amen f say");
    expect(verse("mark:14", 71)?.english).toContain("began to curse and to swear");
    expect(verse("mark:16", 16)?.english).toContain("shall be condemned");
    expect(verse("mark:16", 16)?.english).not.toContain("shall he condemned");

    expect(verse("mark:4", 38)?.english).toContain("doth it not concern thee");
    expect(verse("mark:4", 38)?.english).not.toContain("doth, it");
    expect(verse("mark:5", 38)?.english).toContain("they come to the house");
    expect(verse("mark:5", 38)?.english).not.toContain("cone");
    expect(verse("mark:5", 39)?.english).toContain("to them: Why make you this ado");
    expect(verse("mark:14", 58)?.english).toContain("I will destroy this temple");
    expect(verse("mark:14", 58)?.english).not.toContain("I Will");
    expect(verse("mark:14", 70)?.english).toContain("after a while");
    expect(verse("mark:14", 70)?.english).not.toContain("a, while");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(mark.session).toBe(true);
    expect(mark.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("mark");
    expect(workById("mark")).toBe(mark);
  });
});

describe("mark lexicon", () => {
  const lex = lexiconData as {
    form_count?: number;
    no_gloss_count?: number;
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("mark");
    const missing = new Set<string>();
    for (const unit of mark.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded words keep Whitaker's own glosses, and Maria is carded", () => {
    const lexicon = lexiconFor("mark");
    expect(lexicon.lookup("introëuntes")).toBeUndefined();
    expect(lexicon.lookup("introeuntes")?.no_gloss).toBe(false);
    expect(lexicon.lookup("coegit")?.no_gloss).toBe(false);
    expect(lexicon.lookup("Maria")?.edited?.lemma).toBe("Maria");
    expect(lex.curated_count).toBe(1);
  });

  test("the unglossed forms are the proper names Whitaker does not know", () => {
    const unglossed = lex.entries.filter((entry) => entry.no_gloss);
    expect(unglossed).toHaveLength(lex.no_gloss_count ?? -1);
    expect(lex.form_count).toBe(lex.entries.length);
  });
});

describe("mark study", () => {
  const units = mark.study?.units ?? [];
  const studyChapters = mark.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(mark.studyEnabled).toBe(true);
    expect(mark.study?.mount).toBe("caput");
    expect(mark.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(677);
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
    expect(units.map((unit) => unit.id)).toEqual(mark.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
