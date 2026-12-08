import type { Chapter, LectioUnit, ReaderWork } from "../../types";
import { ecclesiastes as source } from "./work";

/**
 * Ecclesiastes, adapted from the nested schema into the common ReaderWork
 * shape for Lectio. Each verse becomes one short reading.
 *
 * Lectio English is the aligned Challoner Douay-Rheims column.
 * Study mode is not enabled: there are no facsimile plates.
 *
 * The session pass is the twelve chapters. Verses stay separate lectio pages,
 * but they share the chapter id as sourceId so the pass counts one slice
 * per chapter and opens on that chapter's first verse.
 */
function adapt(): ReaderWork {
  const lectio: LectioUnit[] = [];
  const chapters: Chapter[] = [];

  for (const part of source.parts) {
    for (const chapter of part.chapters) {
      const chapterId = chapter.id;
      let firstUnitId: string | undefined;
      for (const paragraph of chapter.paragraphs) {
        for (const segment of paragraph.segments) {
          const unitId = `${chapterId}:${segment.id}`;
          const isFirst = firstUnitId == null;
          if (!firstUnitId) firstUnitId = unitId;
          const verseNo = paragraph.n;
          lectio.push({
            id: unitId,
            sourceId: chapterId,
            chapterId,
            kind: "section",
            caput: null,
            section: verseNo ? Number(verseNo) : null,
            // Names the chapter slice. The reader kicker still uses `label`.
            heading: isFirst ? chapter.title : null,
            latin: segment.latin,
            english: segment.translations.douay ?? "",
            column: 0,
            facsimile: null,
            label:
              chapter.number != null
                ? `Caput ${chapter.number}${verseNo ? ` · ${verseNo}` : ""}`
                : chapter.title,
            part: 1,
            parts: 1,
          });
        }
      }
      chapters.push({
        id: chapterId,
        caput: null,
        title: chapter.title,
        firstUnitId: firstUnitId ?? "",
      });
    }
  }

  return {
    id: "ecclesiastes",
    latinTitle: source.latinTitle,
    englishTitle: source.title,
    edition: source.edition,
    brandShort: "Ecclesiastes",
    brandLine: "Vulgata Clementina · Liber Ecclesiastes",
    intro:
      "The Preacher, one verse at a time — Clementine Latin with the Challoner Douay-Rheims at hand.",
    studyEnabled: false,
    session: true,
    lectio,
    chapters,
  };
}

export const ecclesiastes: ReaderWork = adapt();
