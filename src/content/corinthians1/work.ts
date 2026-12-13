import type { Chapter, Segment, Work } from "../schema";
import { scaffoldChapters } from "./scaffold";
import douay from "./renderings/douay.json";

/**
 * 1 Corinthians is wired to the auto-generated Latin scaffold. English is
 * merged from content/corinthians1/renderings/douay.json so regenerating
 * scaffold.ts does not wipe it. Keep latin.md authoritative.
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

export const corinthians1: Work = {
  id: "corinthians1",
  title: "1 Corinthians",
  latinTitle: "Pauli Epistola ad Corinthios I",
  source:
    "Working Latin in content/corinthians1/latin.md (Vulgata Clementina). The app never edits this file.",
  edition:
    "Vulgata Clementina — Pauli Epistola ad Corinthios I (Epistola ad Corinthios Prima), per la.wikisource.org (The Clementine Vulgate Project).",
  translations: [
    {
      id: "douay",
      label: "Douay-Rheims (Challoner)",
      year: 1750,
      note: "Douay-Rheims, Challoner revision (1749–52). Public domain (Project Gutenberg #8300). Because it translates the Vulgate it aligns 1:1 with the working Clementine Latin — all 437 verses under the same chapter and verse numbers, with no join or split to reconcile. Gutenberg drops “the third day” from 15:4 and slips in 15:8 (“tine” for “time”) and 9:1 (a doubled “I”); all three are repaired on ingest against the Latin.",
    },
  ],
  parts: [
    {
      id: "corinthians1",
      title: "Pauli Epistola ad Corinthios I",
      chapters: renderedChapters,
    },
  ],
};
