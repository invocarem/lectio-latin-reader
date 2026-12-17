import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * Mark is wired to the auto-generated Latin scaffold. English is merged from
 * content/mark/renderings/douay.json so regenerating scaffold.ts does not
 * wipe it. Keep latin.md authoritative.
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

export const mark: Work = {
  id: "mark",
  title: "Mark",
  latinTitle: "Evangelium Secundum Marcum",
  source:
    "Working Latin in content/mark/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Evangelium Secundum Marcum, per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). Because it translates the Vulgate it aligns 1:1 with the working Clementine Latin — all 677 verses under the same chapter and verse numbers. Gutenberg drops “with” in 1:6 and “be” in 16:16, and misreads two letters (8:39, 14:71); all four are repaired on ingest against the Latin.",
    },
  ],
  parts: [
    {
      id: "mark",
      title: "Evangelium Secundum Marcum",
      chapters: renderedChapters,
    },
  ],
};
