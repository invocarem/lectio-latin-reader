import { ecclesiastes as source } from "./work";
import { ecclesiastes } from "./index";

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
    expect(ecclesiastes.studyEnabled).toBe(false);
    expect(ecclesiastes.session).toBe(true);
    expect(ecclesiastes.chapters.every((chapter) => chapter.firstUnitId !== "")).toBe(true);
  });
});
