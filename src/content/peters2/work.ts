import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * 2 Peter is wired to the auto-generated Latin scaffold. English is merged
 * from content/peters2/renderings/douay.json so regenerating scaffold.ts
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

export const peters2: Work = {
  id: "peters2",
  title: "2 Peter",
  latinTitle: "Petri Epistola II",
  source:
    "Working Latin in content/peters2/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Petri Epistola II (Epistola Beati Petri Apostoli Secunda), per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). Because it translates the Vulgate it aligns 1:1 with the working Clementine Latin — all 61 verses under the same chapter and verse numbers, with no join or split to reconcile. The Challoner note that Gutenberg prints inside 2:13 is cut on ingest.",
    },
  ],
  parts: [
    {
      id: "peters2",
      title: "Petri Epistola II",
      chapters: renderedChapters,
    },
  ],
};
