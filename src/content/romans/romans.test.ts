import { romans as source } from "./work";
import { romans } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Romans. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [
  32, 29, 31, 25, 21, 23, 25, 39, 33, 21, 36, 21, 14, 23, 33, 27,
];

function versesIn(chapterId: string) {
  return romans.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("romans content", () => {
  test("sixteen chapters and 433 verses", () => {
    expect(romans.chapters).toHaveLength(16);
    expect(romans.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(romans.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of romans.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of romans.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = romans.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of romans.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("romans:1")[0];
    expect(first.id).toBe(romans.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("romans:1")[1].heading).toBeNull();
    expect(versesIn("romans:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(433);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("romans:1")[0];
    expect(first.latin).toBe(
      "Paulus, servus Iesu Christi, vocatus Apostolus, segregatus in Evangelium Dei,",
    );
    expect(first.english).toBe(
      "Paul, a servant of Jesus Christ, called to be an apostle, separated unto the gospel of God.",
    );

    const good = versesIn("romans:8").find((unit) => unit.section === 28);
    expect(good?.latin).toContain("omnia cooperantur in bonum");
    expect(good?.english).toContain("all things work together unto good");

    const last = versesIn("romans:16").at(-1);
    expect(last?.section).toBe(27);
    expect(last?.latin).toContain("in saecula saeculorum");
    expect(last?.english).toContain("for ever and ever");

    const israelites = versesIn("romans:9").find((unit) => unit.section === 6);
    expect(israelites?.latin).toContain("Israëlitae");
    expect(israelites?.english).toContain("Israelites");
  });

  // Two Challoner notes in Gutenberg #8300 carry no ellipsis, so the parser
  // cannot spot them; ingest_romans() cuts them off the end of the verse.
  test("the two printed notes are cut out of 3:4 and 14:2", () => {
    const judged = versesIn("romans:3").find((unit) => unit.section === 4);
    expect(judged?.english.endsWith("when thou art judged.")).toBe(true);
    expect(judged?.english).not.toContain("God only is essentially true");

    const herbs = versesIn("romans:14").find((unit) => unit.section === 2);
    expect(herbs?.english.endsWith("let him eat herbs.")).toBe(true);
    expect(herbs?.english).not.toContain("Viz.");
    expect(herbs?.english).not.toContain("Christian religion");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(romans.session).toBe(true);
    expect(romans.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("romans");
    expect(workById("romans")).toBe(romans);
  });
});

describe("romans lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  // The reader keeps these whole, but the extractor splits them at the ë, so
  // the word list has no key for any of the three spellings.
  const UNREACHABLE = ["israël", "israëlita", "israëlitae"];

  test("the three ë spellings are the only words the click path cannot resolve", () => {
    const lexicon = lexiconFor("romans");
    const missing = new Set<string>();
    for (const unit of romans.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing].sort()).toEqual([...UNREACHABLE].sort());
  });

  test("the split fragments carry curated cards in the word list", () => {
    // The extractor tokenises [A-Za-z]+, so the three spellings reach the list
    // as isra, lita and litae. The cards repair that data; they are not a click
    // path, which the test above pins down.
    const lexicon = lexiconFor("romans");
    expect(lexicon.lookup("Isra")?.edited?.lemma).toBe("Israël");
    expect(lexicon.lookup("lita")?.edited?.lemma).toBe("Israëlita");
    expect(lexicon.lookup("litae")?.edited?.lemma).toBe("Israëlitae");
    expect(lex.curated_count).toBe(3);
  });

  test("the unglossed forms are 24 proper names plus the curated isra", () => {
    const unglossed = lex.entries
      .filter((entry) => entry.no_gloss)
      .map((entry) => entry.key)
      .sort();
    expect(unglossed).toHaveLength(25);
    expect(unglossed).toContain("isra");
    for (const name of ["abraham", "beniamin", "isaac", "sion", "timotheus"]) {
      expect(unglossed).toContain(name);
    }
    // lita and litae do have Whitaker senses; their cards replace a wrong gloss.
    expect(unglossed).not.toContain("lita");
    expect(unglossed).not.toContain("litae");
  });
});

describe("romans study", () => {
  const units = romans.study?.units ?? [];
  const studyChapters = romans.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(romans.studyEnabled).toBe(true);
    expect(romans.study?.mount).toBe("caput");
    expect(romans.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(433);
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
    expect(units.map((unit) => unit.id)).toEqual(romans.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
