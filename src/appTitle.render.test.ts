/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppTitle, APP_TITLE } from "./components/AppTitle";

describe("app title", () => {
  test("the top bar carries the window mark beside the wordmark", () => {
    const html = renderToStaticMarkup(
      createElement(AppTitle, { line: "Through the gate, a psalm at a time" }),
    );
    expect(html).toContain(APP_TITLE);
    expect(html).toContain('class="brand-text"');
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Through the gate, a psalm at a time");
    // The app icon itself: its 1024 viewBox, its 24px size, and its crack ink.
    expect(html).toContain('viewBox="0 0 1024 1024"');
    expect(html).toContain('width="24"');
    expect(html).toContain("#2a2218");
  });

  test("with onHome the whole title is the way back", () => {
    const html = renderToStaticMarkup(
      createElement(AppTitle, { line: "Ecclesiastes · Vulgata", onHome: () => {} }),
    );
    expect(html).toContain('aria-label="Per cancellos, home"');
    expect(html).toContain("<button");
  });
});
