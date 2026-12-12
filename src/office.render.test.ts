/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Office } from "./components/Office";
import { ENGLISH_KEY } from "./english";
import { psalter } from "./content/psalter";

function markup(reading: "line" | "hour"): string {
  return renderToStaticMarkup(
    createElement(Office, { work: psalter, reading, onHome: () => {} }),
  );
}

/** Render with a saved switch state, which the hook reads once at mount. */
function markupWith(stored: string | null, reading: "line" | "hour"): string {
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => (key === ENGLISH_KEY ? stored : null),
  });
  try {
    return markup(reading);
  } finally {
    vi.unstubAllGlobals();
  }
}

describe("cursus reading switch", () => {
  for (const reading of ["line", "hour"] as const) {
    test(`${reading}: the Latin alone is the default`, () => {
      const html = markup(reading);
      expect(html).toMatch(/class="(lectio|office)-latin/);
      expect(html).not.toMatch(/class="(lectio|office)-english/);
      expect(html).toContain('aria-label="Show English translation"');
      expect(html).toContain('data-english="latin"');
    });

    test(`${reading}: a press puts the English beside the Latin`, () => {
      const html = markupWith("both", reading);
      expect(html).toMatch(/class="(lectio|office)-latin/);
      expect(html).toMatch(/class="(lectio|office)-english/);
      expect(html).toContain('aria-label="Show English only"');
      expect(html).toContain('data-english="both"');
    });

    test(`${reading}: the next press leaves the English alone`, () => {
      const html = markupWith("english", reading);
      expect(html).not.toMatch(/class="(lectio|office)-latin/);
      expect(html).toMatch(/class="(lectio|office)-english/);
      expect(html).toContain('aria-label="Show Latin only"');
      expect(html).toContain('data-english="english"');
    });

    test(`${reading}: one switch, and no separate reading-language choice`, () => {
      const html = markup(reading);
      expect(html).not.toContain('aria-label="Reading language"');
      expect(html).not.toContain("lang-english");
    });
  }
});
