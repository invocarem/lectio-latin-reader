import { peters1 as source } from "./work";
import { peters1 } from "./index";
import { works, workById } from "../works";
import { lexiconFor } from "../../dictionary";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for 1 Peter. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [25, 25, 22, 19, 14];

function versesIn(chapterId: string) {
  return peters1.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("peters1 content", () => {
  test("five chapters and 105 verses", () => {
    expect(peters1.chapters).toHaveLength(5);
    expect(peters1.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(peters1.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of peters1.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of peters1.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = peters1.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of peters1.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("peters1:1")[0];
    expect(first.id).toBe(peters1.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("peters1:1")[1].heading).toBeNull();
    expect(versesIn("peters1:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(105);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("peters1:1")[0];
    expect(first.latin).toBe(
      "Petrus Apostolus Iesu Christi, electis advenis dispersionis Ponti, Galatiae, Cappadociae, Asiae, et Bithyniae,",
    );
    expect(first.english).toBe(
      "Peter, an apostle of Jesus Christ, to the strangers dispersed through Pontus, Galatia, Cappadocia, Asia and Bithynia, elect,",
    );

    const lion = versesIn("peters1:5").find((unit) => unit.section === 8);
    expect(lion?.latin).toContain("tamquam leo rugiens");
    expect(lion?.english).toContain("as a roaring lion");

    const last = versesIn("peters1:5").at(-1);
    expect(last?.section).toBe(14);
    expect(last?.latin).toContain("in osculo sancto");
    expect(last?.english).toContain("with a holy kiss");
  });

  // Gutenberg #8300 drops Galatia from the province list; ingest_peters1()
  // restores it against the Latin, so it cannot go missing again.
  test("the restored Galatia reads in 1:1", () => {
    const first = versesIn("peters1:1")[0];
    expect(first.latin).toContain("Galatiae");
    expect(first.english).toContain("Pontus, Galatia, Cappadocia");
  });

  // The wikitext breaks a paragraph inside 5:5. parse_vulgate() joins it, so
  // the verse is one string and latin.md gets no stray unnumbered line.
  test("the paragraph break inside 5:5 is joined into the verse", () => {
    const verse = versesIn("peters1:5").find((unit) => unit.section === 5);
    expect(verse?.latin).toBe(
      "Similiter adolescentes subditi estote senioribus. Omnes autem invicem humilitatem insinuate, quia Deus superbis resistit, humilibus autem dat gratiam.",
    );
    expect(verse?.latin).not.toContain("\n");
    expect(verse?.english).toContain("insinuate humility one to another");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(peters1.session).toBe(true);
    expect(peters1.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("peters1");
    expect(workById("peters1")).toBe(peters1);
  });
});

describe("peters1 lexicon", () => {
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; no_gloss?: boolean }>;
  };

  // The two coë- words split into fragments that the reader cannot reach:
  // coërceat -> co + rceat, coëlecta -> co + lecta. See the lexicon README.
  const UNREACHABLE = new Set(["coërceat", "coëlecta"]);

  test("every reachable verse word resolves through the reader's lookup", () => {
    const lexicon = lexiconFor("peters1");
    const missing = new Set<string>();
    for (const unit of peters1.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        const key = raw.toLowerCase();
        if (UNREACHABLE.has(key)) continue;
        if (!lexicon.lookup(raw)) missing.add(key);
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("the split Noë resolves to the curated card", () => {
    const entry = lexiconFor("peters1").lookup("Noë");
    expect(entry?.key).toBe("no");
    expect(entry?.curated).toBe(true);
    expect(entry?.edited?.lemma).toBe("Noë");
    expect(lex.curated_count).toBe(1);
  });

  test("the two coë- words do not resolve, and their fragments are the gaps", () => {
    const lexicon = lexiconFor("peters1");
    expect(lexicon.lookup("coërceat")).toBeUndefined();
    expect(lexicon.lookup("coëlecta")).toBeUndefined();

    const unglossed = lex.entries
      .filter((entry) => entry.no_gloss)
      .map((entry) => entry.key)
      .sort();
    expect(unglossed).toEqual(["bithyniae", "cappadociae", "co", "rceat", "sara", "sion"]);
  });
});

describe("peters1 study", () => {
  const units = peters1.study?.units ?? [];
  const studyChapters = peters1.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(peters1.studyEnabled).toBe(true);
    expect(peters1.study?.mount).toBe("caput");
    expect(peters1.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(105);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(5);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the five chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual([1, 2, 3, 4, 5]);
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
    expect(units.map((unit) => unit.id)).toEqual(peters1.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
