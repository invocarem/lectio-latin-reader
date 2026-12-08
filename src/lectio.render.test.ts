/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Lectio } from "./components/Lectio";
import { proverbs } from "./content/proverbs";
import { works } from "./content/works";
import type { ReaderWork } from "./types";

function markup(work: ReaderWork, focusId: string): string {
  return renderToStaticMarkup(
    createElement(Lectio, {
      work,
      focusId,
      onFocus: () => {},
      onHome: () => {},
    }),
  );
}

describe("lectio reading switch", () => {
  const first = proverbs.lectio[0];

  test("the Latin is always on the page, with the English beside it", () => {
    const html = markup(proverbs, first.id);
    expect(html).toContain('class="lectio-latin"');
    expect(html).toContain("Parabolae");
    expect(html).toContain("The parables of Solomon");
  });

  test("one English switch in the top bar, and no reading-language choice", () => {
    const html = markup(proverbs, first.id);
    expect(html).toContain('aria-label="Hide English translation"');
    expect(html).not.toContain('aria-label="Latin only"');
    expect(html).not.toContain('aria-label="English only"');
    expect(html).not.toContain('aria-label="Reading language"');
    expect(html).not.toContain("lang-english");
  });
});

describe("lectio session switch", () => {
  test("every work offers its pass in the top bar", () => {
    for (const work of works) {
      const html = markup(work, work.lectio[0].id);
      expect(html, work.id).toContain('aria-label="Open session"');
    }
  });

  test("the psalter keeps its chapter list beside the switch", () => {
    const psalter = works.find((work) => work.id === "psalter");
    expect(psalter).toBeDefined();
    const html = markup(psalter as ReaderWork, (psalter as ReaderWork).lectio[0].id);
    expect(html).toContain('aria-label="Open session"');
    expect(html).toContain('aria-label="Capita"');
  });
});
