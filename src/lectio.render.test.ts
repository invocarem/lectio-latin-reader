/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Lectio } from "./components/Lectio";
import { ENGLISH_KEY } from "./english";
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

/** Render with a saved switch state, which the hook reads once at mount. */
function markupWith(stored: string | null, work: ReaderWork, focusId: string): string {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (key === ENGLISH_KEY ? stored : null),
  });
  try {
    return markup(work, focusId);
  } finally {
    vi.unstubAllGlobals();
  }
}

describe("lectio reading switch", () => {
  const first = proverbs.lectio[0];
  const latin = "Parabolae";
  const english = "The parables of Solomon";

  test("the Latin alone is the default", () => {
    const html = markup(proverbs, first.id);
    expect(html).toContain('class="lectio-latin"');
    expect(html).toContain(latin);
    expect(html).not.toContain(english);
    expect(html).toContain('aria-label="Show English translation"');
    expect(html).toContain('data-english="latin"');
  });

  test("one press puts the English beside the Latin", () => {
    const html = markupWith("both", proverbs, first.id);
    expect(html).toContain(latin);
    expect(html).toContain(english);
    expect(html).toContain('aria-label="Show English only"');
    expect(html).toContain('data-english="both"');
  });

  test("the next press leaves the English alone", () => {
    const html = markupWith("english", proverbs, first.id);
    expect(html).not.toContain('class="lectio-latin"');
    expect(html).not.toContain(latin);
    expect(html).toContain(english);
    expect(html).toContain('aria-label="Show Latin only"');
    expect(html).toContain('data-english="english"');
    expect(html).toContain("english-only");
  });

  test("one English switch, and no separate reading-language choice", () => {
    for (const stored of ["latin", "both", "english"]) {
      const html = markupWith(stored, proverbs, first.id);
      expect(html, stored).not.toContain('aria-label="Reading language"');
      expect(html, stored).not.toContain("lang-english");
    }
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
