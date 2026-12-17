import { ecclesiastes as source } from "./work";
import { ecclesiastes } from "./index";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Ecclesiastes. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [18, 26, 22, 17, 19, 11, 30, 17, 18, 20, 10, 14];

function versesIn(chapterId: string) {
  return ecclesiastes.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("ecclesiastes content", () => {
  test("twelve chapters and 222 verses", () => {
    expect(ecclesiastes.chapters).toHaveLength(12);
    expect(ecclesiastes.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(ecclesiastes.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of ecclesiastes.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of ecclesiastes.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = ecclesiastes.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of ecclesiastes.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("ecclesiastes:1")[0];
    expect(first.id).toBe(ecclesiastes.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("ecclesiastes:1")[1].heading).toBeNull();
    expect(versesIn("ecclesiastes:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(222);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("ecclesiastes:1")[0];
    expect(first.latin).toBe("Verba Ecclesiastae, filii David, regis Ierusalem.");
    expect(first.english).toBe(
      "The words of Ecclesiastes, the son of David, king of Jerusalem.",
    );

    const last = versesIn("ecclesiastes:12").at(-1);
    expect(last?.section).toBe(14);
    expect(last?.latin).toContain("cuncta quae fiunt adducet Deus in iudicium");
    expect(last?.english).toContain("God will bring into judgment for every error");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(ecclesiastes.session).toBe(true);
    expect(ecclesiastes.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
  });
});

describe("ecclesiastes study", () => {
  const units = ecclesiastes.study?.units ?? [];
  const studyChapters = ecclesiastes.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(ecclesiastes.studyEnabled).toBe(true);
    expect(ecclesiastes.study?.mount).toBe("caput");
    expect(ecclesiastes.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(222);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(12);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the twelve chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(
      ecclesiastes.lectio.map((unit) => unit.id),
    );
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});

describe("ecclesiastes fold and lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("no verse keeps the diaeresis", () => {
    for (const unit of ecclesiastes.lectio) {
      expect(unit.latin).not.toContain("ë");
    }
  });

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("ecclesiastes");
    const missing = new Set<string>();
    for (const unit of ecclesiastes.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded Israel is a Whitaker word, not a split fragment", () => {
    const lexicon = lexiconFor("ecclesiastes");
    expect(lexicon.lookup("Israël")).toBeUndefined();
    expect(lexicon.lookup("Israel")?.no_gloss).toBe(false);
    expect(lexicon.lookup("Isra")).toBeUndefined();
    expect(lex.curated_count).toBe(0);
  });
});
