import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * Matthew is wired to the auto-generated Latin scaffold. English is merged
 * from content/matthew/renderings/douay.json so regenerating scaffold.ts does
 * not wipe it. Keep latin.md authoritative.
 */

type RenderingFile = {
  source: string;
  chapters: Record<string, Record<string, string>>;
};

function applyRenderings(chapters: Chapter[]): Chapter[] {
  const eng = (douay as RenderingFile).chapters;
  return chapters.map((chapter) => {
    const key = String(chapter.number ?? "");
    return {
      ...chapter,
      paragraphs: chapter.paragraphs.map((paragraph) => ({
        ...paragraph,
        segments: paragraph.segments.map(
          (segment): Segment => ({
            ...segment,
            translations: {
              douay: eng[key]?.[paragraph.n ?? ""] ?? "",
            },
          }),
        ),
      })),
    };
  });
}

const renderedChapters = applyRenderings(scaffoldChapters);

export const matthew: Work = {
  id: "matthew",
  title: "Matthew",
  latinTitle: "Evangelium Secundum Matthaeum",
  source:
    "Working Latin in content/matthew/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Evangelium Secundum Matthaeum, per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). It translates the Vulgate, so all 1070 verses pair under the same chapter and verse numbers, with one seam: at 16:3 the Clementine starts 16:4 with the “Faciem ergo caeli” clause that the Douay ends 16:3 with.",
    },
  ],
  parts: [
    {
      id: "matthew",
      title: "Evangelium Secundum Matthaeum",
      chapters: renderedChapters,
    },
  ],
};
