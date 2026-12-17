import { matthew as source } from "./work";
import { matthew } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Matthew. The Challoner Douay column follows
 * the same chapter and verse numbers — no join, no split — except at 16:3,
 * where the Clementine starts 16:4 with the clause the Douay ends 16:3 with.
 */
const VERSES_PER_CHAPTER = [
  25, 23, 17, 25, 48, 34, 29, 34, 38, 42, 30, 50, 58, 36,
  39, 28, 26, 35, 30, 34, 46, 46, 39, 51, 46, 75, 66, 20,
];

function versesIn(chapterId: string) {
  return matthew.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("matthew content", () => {
  test("twenty-eight chapters and 1070 verses", () => {
    expect(matthew.chapters).toHaveLength(28);
    expect(matthew.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(matthew.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of matthew.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of matthew.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = matthew.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of matthew.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("matthew:1")[0];
    expect(first.id).toBe(matthew.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("matthew:1")[1].heading).toBeNull();
    expect(versesIn("matthew:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(1070);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("matthew:1")[0];
    expect(first.latin).toContain("Liber generationis Iesu Christi");
    expect(first.english).toContain("The book of the generation of Jesus Christ");

    const blessed = versesIn("matthew:5").find((unit) => unit.section === 3);
    expect(blessed?.latin).toContain("Beati pauperes spiritu");
    expect(blessed?.english).toContain("Blessed are the poor in spirit");

    const last = versesIn("matthew:28").at(-1);
    expect(last?.section).toBe(20);
    expect(last?.latin).toContain("ego vobiscum sum omnibus diebus");
    expect(last?.english).toContain("I am with you all days");
  });

  // The one seam: the Clementine puts the "Faciem ergo caeli" clause at the
  // head of 16:4, the Douay ends 16:3 with it.
  test("the 16:3 seam is documented, not silently repaired", () => {
    const three = versesIn("matthew:16").find((unit) => unit.section === 3);
    const four = versesIn("matthew:16").find((unit) => unit.section === 4);
    expect(three?.latin).toBe("Et mane: Hodie tempestas, rutilat enim triste caelum.");
    expect(three?.english).toContain("signs of the times");
    expect(four?.latin).toContain("Faciem ergo caeli diiudicare nostis");
  });

  test("the apostrophe slip in 17:26 is repaired", () => {
    const verse = versesIn("matthew:17").find((unit) => unit.section === 26);
    expect(verse?.english).toContain("opened its mouth");
    expect(verse?.english).not.toContain("it's mouth");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(matthew.session).toBe(true);
    expect(matthew.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("matthew");
    expect(workById("matthew")).toBe(matthew);
  });
});

describe("matthew lexicon", () => {
  const lex = lexiconData as {
    form_count?: number;
    no_gloss_count?: number;
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("matthew");
    const missing = new Set<string>();
    for (const unit of matthew.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the folded Noe and Maria carry curated cards", () => {
    const lexicon = lexiconFor("matthew");
    const noe = lexicon.lookup("Noe");
    expect(noe?.key).toBe("noe");
    expect(noe?.curated).toBe(true);
    expect(noe?.edited?.lemma).toBe("Noë");
    expect(lexicon.lookup("Maria")?.edited?.lemma).toBe("Maria");
    expect(lex.curated_count).toBe(2);
  });

  test("the unglossed forms are the proper names Whitaker does not know", () => {
    const unglossed = lex.entries.filter((entry) => entry.no_gloss);
    expect(unglossed).toHaveLength(lex.no_gloss_count ?? -1);
    expect(unglossed.map((entry) => entry.key)).toContain("ioseph");
    expect(lex.form_count).toBe(lex.entries.length);
  });
});

describe("matthew study", () => {
  const units = matthew.study?.units ?? [];
  const studyChapters = matthew.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(matthew.studyEnabled).toBe(true);
    expect(matthew.study?.mount).toBe("caput");
    expect(matthew.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(1070);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(28);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the twenty-eight chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 28 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(matthew.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
