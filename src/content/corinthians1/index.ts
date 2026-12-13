import type { Chapter, LectioUnit, ReaderWork, Unit } from "../../types";
import { corinthians1 as source } from "./work";

/**
 * 1 Corinthians, adapted from the nested schema into the common ReaderWork
 * shape for Lectio. Each verse becomes one short reading.
 *
 * Lectio English is the aligned Challoner Douay-Rheims column.
 * Study mounts one chapter at a time, all of its verses at once in the two
 * columns. The letter has no plates, so Study carries no facsimile column and
 * no plate control.
 *
 * The session pass is the sixteen chapters. Verses stay separate lectio pages,
 * but they share the chapter id as sourceId so the pass counts one slice per
 * chapter and opens on that chapter's first verse.
 */
function adapt(): ReaderWork {
  const lectio: LectioUnit[] = [];
  const chapters: Chapter[] = [];
  const studyUnits: Unit[] = [];
  const studyChapters: Chapter[] = [];

  for (const part of source.parts) {
    for (const chapter of part.chapters) {
      const chapterId = chapter.id;
      const n = chapter.number;
      let firstUnitId: string | undefined;
      for (const paragraph of chapter.paragraphs) {
        for (const segment of paragraph.segments) {
          const unitId = `${chapterId}:${segment.id}`;
          const isFirst = firstUnitId == null;
          if (!firstUnitId) firstUnitId = unitId;
          const verseNo = paragraph.n;
          const label =
            chapter.number != null
              ? `Caput ${chapter.number}${verseNo ? ` · ${verseNo}` : ""}`
              : chapter.title;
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
            label,
            part: 1,
            parts: 1,
          });
          if (n != null) {
            studyUnits.push({
              id: unitId,
              kind: "section",
              caput: n,
              section: verseNo ? Number(verseNo) : null,
              heading: null,
              latin: segment.latin,
              english: segment.translations.douay ?? "",
              column: 0,
              facsimile: null,
              label,
            });
          }
        }
      }
      chapters.push({
        id: chapterId,
        caput: null,
        title: chapter.title,
        firstUnitId: firstUnitId ?? "",
      });
      if (n != null && firstUnitId) {
        // The letter gives its chapters no names: the number is the title, so
        // the Study TOC reads "Caput 1" and nothing twice.
        studyChapters.push({
          id: chapterId,
          caput: n,
          capLabel: "Caput",
          title: "",
          firstUnitId,
        });
      }
    }
  }

  return {
    id: "corinthians1",
    latinTitle: source.latinTitle,
    englishTitle: source.title,
    edition: source.edition,
    brandShort: "1 Corinthians",
    brandLine: "Vulgata Clementina · Pauli Epistola ad Corinthios I",
    intro:
      "The first letter of St Paul to the Corinthians, one verse at a time — Clementine Latin with the Challoner Douay-Rheims at hand. Study sets a whole chapter of verses in two columns.",
    studyEnabled: true,
    session: true,
    lectio,
    chapters,
    study: {
      units: studyUnits,
      chapters: studyChapters,
      mount: "caput",
      facsimile: false,
    },
  };
}

export const corinthians1: ReaderWork = adapt();
