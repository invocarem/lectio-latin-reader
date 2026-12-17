import { luke as source } from "./work";
import { luke } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Luke. The Challoner Douay column follows
 * the same chapter and verse numbers — no join, no split. A count drift here
 * means an ingest regression.
 */
const VERSES_PER_CHAPTER = [
  80, 52, 38, 44, 39, 49, 50, 56, 62, 42, 54, 59,
  35, 35, 32, 31, 37, 43, 48, 47, 38, 71, 56, 53,
];

function versesIn(chapterId: string) {
  return luke.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("luke content", () => {
  test("twenty-four chapters and 1151 verses", () => {
    expect(luke.chapters).toHaveLength(24);
    expect(luke.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(luke.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of luke.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of luke.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = luke.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of luke.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("luke:1")[0];
    expect(first.id).toBe(luke.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("luke:1")[1].heading).toBeNull();
    expect(versesIn("luke:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(1151);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("luke:1")[0];
    expect(first.latin).toContain("Quoniam quidem multi conati sunt");
    expect(first.english).toContain("Forasmuch as many have taken in hand");

    const magnificat = versesIn("luke:1").find((unit) => unit.section === 46);
    expect(magnificat?.latin).toContain("Magnificat anima mea Dominum");
    expect(magnificat?.english).toContain("My soul doth magnify the Lord");

    const last = versesIn("luke:24").at(-1);
    expect(last?.section).toBe(53);
    expect(last?.latin).toContain("laudantes et benedicentes Deum");
    expect(last?.english).toContain("praising and blessing God");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(luke.session).toBe(true);
    expect(luke.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("luke");
    expect(workById("luke")).toBe(luke);
  });
});

describe("luke lexicon", () => {
  const lex = lexiconData as {
    form_count?: number;
    no_gloss_count?: number;
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("luke");
    const missing = new Set<string>();
    for (const unit of luke.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded names carry curated cards", () => {
    const lexicon = lexiconFor("luke");
    expect(lexicon.lookup("Noe")?.edited?.lemma).toBe("Noë");
    expect(lexicon.lookup("Siloe")?.edited?.lemma).toBe("Siloë");
    expect(lexicon.lookup("Maria")?.edited?.lemma).toBe("Maria");
    expect(lexicon.lookup("Anna")?.edited?.lemma).toBe("Anna");
    expect(lexicon.lookup("Elisabeth")?.edited?.lemma).toBe("Elisabeth");
    expect(lexicon.lookup("Ioanna")?.edited?.lemma).toBe("Ioanna");
    // Luke 21:2's aera is copper money (aes), not air.
    expect(lexicon.lookup("aera")?.edited?.lemma).toBe("aes");
    expect(lex.curated_count).toBe(7);
  });

  test("the unglossed forms are the proper names Whitaker does not know", () => {
    const unglossed = lex.entries.filter((entry) => entry.no_gloss);
    expect(unglossed).toHaveLength(lex.no_gloss_count ?? -1);
    expect(lex.form_count).toBe(lex.entries.length);
  });
});

describe("luke study", () => {
  const units = luke.study?.units ?? [];
  const studyChapters = luke.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(luke.studyEnabled).toBe(true);
    expect(luke.study?.mount).toBe("caput");
    expect(luke.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(1151);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(24);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the twenty-four chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 24 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(luke.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
