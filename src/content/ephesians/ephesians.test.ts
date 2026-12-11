import { ephesians as source } from "./work";
import { ephesians } from "./index";
import { works, workById } from "../works";
import lexiconData from "./lexicon/lexicon.json";

/**
 * The Clementine Vulgate index for Ephesians. The Challoner Douay column is
 * translated from that Vulgate, so it must carry the same chapter and verse
 * numbers — no join, no split. A count drift here means an ingest regression.
 */
const VERSES_PER_CHAPTER = [23, 22, 21, 32, 33, 24];

function versesIn(chapterId: string) {
  return ephesians.lectio.filter((unit) => unit.chapterId === chapterId);
}

describe("ephesians content", () => {
  test("six chapters and 155 verses", () => {
    expect(ephesians.chapters).toHaveLength(6);
    expect(ephesians.lectio).toHaveLength(VERSES_PER_CHAPTER.reduce((a, b) => a + b, 0));
  });

  test("each chapter carries the Clementine verse count", () => {
    expect(ephesians.chapters.map((chapter) => versesIn(chapter.id).length)).toEqual(
      VERSES_PER_CHAPTER,
    );
  });

  test("every verse has Latin and its aligned Douay", () => {
    for (const unit of ephesians.lectio) {
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
    }
  });

  test("verse numbers run 1..n without a gap in every chapter", () => {
    for (const [index, chapter] of ephesians.chapters.entries()) {
      const sections = versesIn(chapter.id).map((unit) => unit.section);
      expect(sections).toEqual(
        Array.from({ length: VERSES_PER_CHAPTER[index] }, (_, verse) => verse + 1),
      );
    }
  });

  test("unit ids are unique and namespaced by chapter", () => {
    const ids = ephesians.lectio.map((unit) => unit.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of ephesians.lectio) {
      expect(unit.id.startsWith(`${unit.chapterId}:`)).toBe(true);
      expect(unit.sourceId).toBe(unit.chapterId);
    }
  });

  test("the chapter opens on its first verse and is labelled Caput N", () => {
    const first = versesIn("ephesians:1")[0];
    expect(first.id).toBe(ephesians.chapters[0].firstUnitId);
    expect(first.heading).toBe("Caput 1");
    expect(first.label).toBe("Caput 1 · 1");
    expect(versesIn("ephesians:1")[1].heading).toBeNull();
    expect(versesIn("ephesians:1")[1].label).toBe("Caput 1 · 2");
  });

  test("the Douay column is wired to the renderings file, not left empty", () => {
    const segments = source.parts.flatMap((part) =>
      part.chapters.flatMap((chapter) => chapter.paragraphs.flatMap((p) => p.segments)),
    );
    expect(segments).toHaveLength(155);
    for (const segment of segments) {
      expect(segment.translations.douay?.trim()).toBeTruthy();
    }
  });

  test("known verses line up across the two languages", () => {
    const first = versesIn("ephesians:1")[0];
    expect(first.latin).toBe(
      "Paulus Apostolus Iesu Christi per voluntatem Dei, omnibus sanctis qui sunt Ephesi, et fidelibus in Christo Iesu.",
    );
    expect(first.english).toBe(
      "Paul, an apostle of Jesus Christ, by the will of God, to all the saints who are at Ephesus and to the faithful in Christ Jesus.",
    );

    const grace = versesIn("ephesians:2").find((unit) => unit.section === 8);
    expect(grace?.latin).toContain("Gratia enim estis salvati per fidem");
    expect(grace?.english).toContain("by grace you are saved through faith");

    const armour = versesIn("ephesians:6").find((unit) => unit.section === 11);
    expect(armour?.latin).toContain("Induite vos armaturam Dei");
    expect(armour?.english).toContain("Put you on the armour of God");

    const last = versesIn("ephesians:6").at(-1);
    expect(last?.section).toBe(24);
    expect(last?.latin).toContain("Gratia cum omnibus qui diligunt");
    expect(last?.english).toContain("Grace be with all them that love");
  });

  // Project Gutenberg #8300 misprints these four verses; ingest_ephesians()
  // repairs them, so a re-ingest cannot quietly bring the slips back.
  test("the four repaired Douay verses read correctly", () => {
    const verse = (chapterId: string, section: number) =>
      versesIn(chapterId).find((unit) => unit.section === section)?.english ?? "";

    expect(verse("ephesians:1", 7)).toContain("according to the riches of his grace");
    expect(verse("ephesians:1", 7)).not.toContain("of his, grace");

    expect(verse("ephesians:2", 11)).toContain("being heretofore gentiles in the flesh");
    expect(verse("ephesians:2", 11)).not.toContain("gentiles is the flesh");

    expect(verse("ephesians:4", 12)).toContain("for the work of the ministry");
    expect(verse("ephesians:4", 12)).not.toContain("for the word of the ministry");

    expect(verse("ephesians:5", 30)).toContain("members of his body, of his flesh");
    expect(verse("ephesians:5", 30)).not.toContain("members of him, body");
  });

  test("the work is registered for the reader and the session pass", () => {
    expect(ephesians.session).toBe(true);
    expect(ephesians.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
    expect(works.map((work) => work.id)).toContain("ephesians");
    expect(workById("ephesians")).toBe(ephesians);
  });
});

describe("ephesians lexicon", () => {
  type Card = { lemma?: string; gloss?: string };
  const lex = lexiconData as {
    curated_count?: number;
    entries: Array<{ key: string; curated?: boolean; edited?: Card }>;
  };

  test("the two split diaeresis forms carry curated cards", () => {
    // extract_wordlist.py tokenises [A-Za-z]+, so latin.md's aëris and Israël
    // arrive as ris and Isra; the cards gloss those fragments, as Ecclesiastes
    // does for its own Israël.
    const byKey = new Map(lex.entries.map((entry) => [entry.key, entry]));
    expect(byKey.get("ris")?.curated).toBe(true);
    expect(byKey.get("ris")?.edited?.lemma).toBe("aër");
    expect(byKey.get("isra")?.curated).toBe(true);
    expect(byKey.get("isra")?.edited?.lemma).toBe("Israël");
    expect(lex.curated_count).toBe(2);
  });

  test("every verse word is in the closed list", () => {
    const keys = new Set(lex.entries.map((entry) => entry.key));
    const missing = new Set<string>();
    for (const unit of ephesians.lectio) {
      for (const raw of unit.latin.split(/[^A-Za-z\u00C0-\u024F]+/)) {
        if (!raw) continue;
        const key = raw.toLowerCase();
        // aëris / Israël split in the word list, so the tail is not a key.
        if (key === "aëris" || key === "israël") continue;
        if (!keys.has(key)) missing.add(key);
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe("ephesians study", () => {
  const units = ephesians.study?.units ?? [];
  const studyChapters = ephesians.study?.chapters ?? [];

  test("study is on, one chapter at a time, with no facsimile column", () => {
    expect(ephesians.studyEnabled).toBe(true);
    expect(ephesians.study?.mount).toBe("caput");
    expect(ephesians.study?.facsimile).toBe(false);
  });

  test("every verse is a study unit under its chapter number", () => {
    expect(units).toHaveLength(155);
    for (const unit of units) {
      expect(unit.caput).toBeGreaterThanOrEqual(1);
      expect(unit.caput).toBeLessThanOrEqual(6);
      expect(unit.latin.trim()).not.toBe("");
      expect(unit.english.trim()).not.toBe("");
      expect(unit.section).toBeGreaterThanOrEqual(1);
    }
  });

  test("the six chapters are the study table of contents", () => {
    expect(studyChapters.map((chapter) => chapter.caput)).toEqual(
      Array.from({ length: 6 }, (_, index) => index + 1),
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
    expect(units.map((unit) => unit.id)).toEqual(ephesians.lectio.map((unit) => unit.id));
  });

  test("no verse claims a plate", () => {
    expect(units.every((unit) => unit.facsimile === null)).toBe(true);
  });
});
