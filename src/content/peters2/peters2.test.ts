import { peters2 as source } from "./work";
import { peters2 } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for 2 Peter. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [21, 22, 18];

function versesIn(chapterId: string) {
  return peters2.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("peters2 content", () => {
  test("three chapters and 61 verses", () => {
    expect(peters2.chapters).toHaveLength(3);
    expect(peters2.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(peters2.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of peters2.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of peters2.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = peters2.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of peters2.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("peters2:1")[0];
    expect(first.id).toBe(peters2.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("peters2:1")[1].heading).toBeNull();
    expect(versesIn("peters2:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(61);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("peters2:1")[0];
    expect(first.latin).toBe(
      "Simon Petrus, servus et apostolus Iesu Christi, iis qui coaequalem nobiscum sortiti sunt fidem in iustitia Dei nostri, et Salvatoris Iesu Christi.",
    );
    expect(first.english).toBe(
      "Simon Peter, servant and apostle of Jesus Christ: to them that have obtained equal faith with us in the justice of our God and Saviour Jesus Christ.",
    );

    const falseTeachers = versesIn("peters2:2").find((unit) => unit.section === 1);
    expect(falseTeachers?.latin).toContain("pseudoprophetae");
    expect(falseTeachers?.english).toContain("false prophets");

    const last = versesIn("peters2:3").at(-1);
    expect(last?.section).toBe(18);
    expect(last?.latin).toContain("crescite vero in gratia");
    expect(last?.english).toContain("But grow in grace");
  });

  // Gutenberg #8300 prints the Challoner note on 2:13 without the ellipsis the
  // parser uses to spot notes; ingest_peters2() cuts it, so it cannot return.
  test("the Challoner note printed inside 2:13 is cut", () => {
    const verse = versesIn("peters2:2").find((unit) => unit.section === 13);
    expect(verse?.latin).toContain("luxuriantes vobiscum");
    expect(verse?.english.endsWith("rioting in their feasts with you:")).toBe(true);
    expect(verse?.english).not.toContain("The delights of a day");
    expect(verse?.english).not.toContain("short delights of this world");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(peters2.session).toBe(true);
    expect(peters2.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("peters2");
    expect(workById("peters2")).toBe(peters2);
  });
});

describe("peters2 lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  test("every verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("peters2");
    const missing = new Set<string>();
    for (const unit of peters2.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        if (!lexicon.lookup(raw)) missing.add(raw.toLowerCase());
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the split Noë resolves to the curated card", () => {
    // extract_wordlist.py tokenises [A-Za-z]+, so latin.md's Noë arrives as No
    // and Whitaker reads it as the verb "swim". The card corrects that, and
    // normalise() strips the trailing ë, so the click lands on the card.
    const entry = lexiconFor("peters2").lookup("Noë");
    expect(entry?.key).toBe("no");
    expect(entry?.curated).toBe(true);
    expect(entry?.edited?.lemma).toBe("Noë");
    expect(lex.curated_count).toBe(1);
  });

  test("the only unglossed forms are the proper names Whitaker does not know", () => {
    const unglossed = lex.entries
      .filter((entry) => entry.no_gloss)
      .map((entry) => entry.key)
      .sort();
    expect(unglossed).toEqual(["balaam", "bosor", "gomorrhaeorum", "lot", "simon", "sodomorum"]);
  });
});

describe("peters2 study", () => {
  const units = peters2.study?.units ?? [];
  const studyChapters = peters2.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(peters2.studyEnabled).toBe(true);
    expect(peters2.study?.mount).toBe("caput");
    expect(peters2.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(61);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(3);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the three chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual([1, 2, 3]);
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
    expect(units.map((unit) => unit.id)).toEqual(peters2.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
