/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Office } from "./components/Office";
import { psalter } from "./content/psalter";

function markup(reading: "line" | "hour"): string {
  return renderToStaticMarkup(
    createElement(Office, { work: psalter, reading, onHome: () => {} }),
  );
}

describe("cursus reading switch", () => {
  for (const reading of ["line", "hour"] as const) {
    test(`${reading}: the Latin is always on the page`, () => {
      expect(markup(reading)).toMatch(/class="(lectio|office)-latin/);
    });

    test(`${reading}: one English switch, and no reading-language choice`, () => {
      const html = markup(reading);
      expect(html).toContain('aria-label="Hide English translation"');
      expect(html).not.toContain('aria-label="Latin only"');
      expect(html).not.toContain('aria-label="English only"');
      expect(html).not.toContain('aria-label="Reading language"');
      expect(html).not.toContain("lang-english");
    });
  }
});
