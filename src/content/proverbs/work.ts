import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * Proverbs is wired to the auto-generated Latin scaffold. English is merged
 * from content/proverbs/renderings/douay.json so regenerating scaffold.ts
 * does not wipe it. Keep latin.md authoritative.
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

export const proverbs: Work = {
  id: "proverbs",
  title: "Proverbs",
  latinTitle: "Liber Proverbiorum",
  source:
    "Working Latin in content/proverbs/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Liber Proverbiorum (quem Hebræi Misle appellant), per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). Because it translates the Vulgate it aligns 1:1 with the working Clementine Latin — all 915 verses under the same chapter and verse numbers, with no join or split to reconcile.",
    },
  ],
  parts: [
    {
      id: "proverbs",
      title: "Liber Proverbiorum",
      chapters: renderedChapters,
    },
  ],
};
