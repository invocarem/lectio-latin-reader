import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * John is wired to the auto-generated Latin scaffold. English is merged from
 * content/john/renderings/douay.json so regenerating scaffold.ts does not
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

export const john: Work = {
  id: "john",
  title: "John",
  latinTitle: "Evangelium Secundum Joannem",
  source:
    "Working Latin in content/john/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Evangelium Secundum Joannem, per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). Because it translates the Vulgate it aligns 1:1 with the working Clementine Latin — all 879 verses under the same chapter and verse numbers. Gutenberg drops “in” in 10:42, and a Challoner note printed inside 12:8 is cut on ingest.",
    },
  ],
  parts: [
    {
      id: "john",
      title: "Evangelium Secundum Joannem",
      chapters: renderedChapters,
    },
  ],
};
