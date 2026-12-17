import { john as source } from "./work";
import { john } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for John. The Challoner Douay column follows
 * the same chapter and verse numbers — no join, no split. A count drift here
 * means an ingest regression.
 */
const VERSES_PER_CHAPTER = [
  51, 25, 36, 54, 47, 72, 53, 59, 41, 42, 56,
  50, 38, 31, 27, 33, 26, 40, 42, 31, 25,
];

function versesIn(chapterId: string) {
  return john.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("john content", () => {
  test("twenty-one chapters and 879 verses", () => {
    expect(john.chapters).toHaveLength(21);
    expect(john.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(john.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of john.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of john.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = john.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of john.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("john:1")[0];
    expect(first.id).toBe(john.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("john:1")[1].heading).toBeNull();
    expect(versesIn("john:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(879);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("john:1")[0];
    expect(first.latin).toContain("In principio erat Verbum");
    expect(first.english).toContain("In the beginning was the Word");

    const loved = versesIn("john:3").find((unit) => unit.section === 16);
    expect(loved?.latin).toContain("Sic enim Deus dilexit mundum");
    expect(loved?.english).toContain("For God so loved the world");

    const last = versesIn("john:21").at(-1);
    expect(last?.section).toBe(25);
    expect(last?.latin).toContain("Sunt autem et alia multa quae fecit Iesus");
    expect(last?.english).toContain("many other things");
  });

  // Gutenberg #8300 drops "in" in 10:42 and prints the Challoner note inside
  // 12:8 without an ellipsis; ingest_john() repairs both.
  test("the repaired Douay verses read correctly", () => {
    const believed = versesIn("john:10").find((unit) => unit.section === 42);
    expect(believed?.english).toContain("many believed in him");
    expect(believed?.english).not.toContain("believed n him");

    const poor = versesIn("john:12").find((unit) => unit.section === 8);
    expect(poor?.english.endsWith("but me you have not always.")).toBe(true);
    expect(poor?.english).not.toContain("See the annotation");

    const server = versesIn("john:9").find((unit) => unit.section === 31);
    expect(server?.english).toContain("doth his will, him he heareth");
    expect(server?.english).not.toContain("his, will");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(john.session).toBe(true);
    expect(john.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("john");
    expect(workById("john")).toBe(john);
  });
});

describe("john lexicon", () => {
  const lex = lexiconData as {
    form_count?: number;
    no_gloss_count?: number;
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("john");
    const missing = new Set<string>();
    for (const unit of john.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded names carry curated cards", () => {
    const lexicon = lexiconFor("john");
    expect(lexicon.lookup("Nathanael")?.edited?.lemma).toBe("Nathanael");
    expect(lexicon.lookup("Siloe")?.edited?.lemma).toBe("Siloë");
    expect(lexicon.lookup("Maria")?.edited?.lemma).toBe("Maria");
    expect(lex.curated_count).toBe(3);
  });

  test("the unglossed forms are the proper names Whitaker does not know", () => {
    const unglossed = lex.entries.filter((entry) => entry.no_gloss);
    expect(unglossed).toHaveLength(lex.no_gloss_count ?? -1);
    expect(lex.form_count).toBe(lex.entries.length);
  });
});

describe("john study", () => {
  const units = john.study?.units ?? [];
  const studyChapters = john.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(john.studyEnabled).toBe(true);
    expect(john.study?.mount).toBe("caput");
    expect(john.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(879);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(21);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the twenty-one chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 21 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(john.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
