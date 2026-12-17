/// <reference types="vitest/globals" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Reader } from "./components/Reader";
import { cantica } from "./content/cantica";
import { ecclesiastes } from "./content/ecclesiastes";
import { ephesians } from "./content/ephesians";
import { matthew } from "./content/matthew";
import { mark } from "./content/mark";
import { luke } from "./content/luke";
import { john } from "./content/john";
import { corinthians1 } from "./content/corinthians1";
import { romans } from "./content/romans";
import { peters1 } from "./content/peters1";
import { peters2 } from "./content/peters2";
import { gradibus } from "./content/gradibus";
import { ENGLISH_KEY } from "./english";
import { psalter } from "./content/psalter";
import { works } from "./content/works";

function markup(
  work: typeof cantica,
  focusId: string,
): string {
  return renderToStaticMarkup(
    createElement(Reader, {
      work,
      focusId,
      onFocus: () => {},
      onHome: () => {},
    }),
  );
}

function articleCount(html: string): number {
  return html.match(/<article/g)?.length ?? 0;
}

describe("study reader mount", () => {
  const canticaUnits = cantica.study?.units ?? [];
  const sermon1 = canticaUnits.filter((unit) => unit.caput === 1);
  const sermon2 = canticaUnits.filter((unit) => unit.caput === 2);

  test("cantica opens on sermon 1 with the plate closed and the full table of contents", () => {
    const html = markup(cantica, canticaUnits[0].id);
    expect(articleCount(html)).toBe(sermon1.length * 2);
    expect(html).toContain('data-unit="cantica:1:');
    expect(html).not.toContain('data-unit="cantica:2:');
    expect(html).toContain(">Sermo 86<");
    // the sermon heading now pairs with its English title in the Study pane
    expect(html).toContain("Concerning the very title of the book");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).toContain('aria-pressed="false" aria-label="Show facsimile"');
    expect(html).not.toContain("facsimile-viewport");
  });

  test("choosing another sermon mounts only that sermon", () => {
    const html = markup(cantica, sermon2[0].id);
    expect(articleCount(html)).toBe(sermon2.length * 2);
    expect(html).toContain('data-unit="cantica:2:');
    expect(html).not.toContain('data-unit="cantica:1:');
  });

  test("psalter mounts one psalm with its Clementine page open", () => {
    const units = psalter.study?.units ?? [];
    const psalm16 = units.filter((unit) => unit.caput === 16);
    const verse13 = psalm16.find((unit) => unit.section === 13);
    expect(verse13?.facsimile).toBe("psalter/p-344.png");
    const html = markup(psalter, verse13?.id ?? psalm16[0].id);
    expect(articleCount(html)).toBe(psalm16.length * 2);
    expect(html).toContain('data-unit="psalter:16:');
    expect(html).not.toContain('data-unit="psalter:17:');
    expect(html).toContain("/facsimiles/psalter/p-344.png");
    expect(html).toContain(">p. 344<");
    expect(html).toContain("facsimile-viewport");
  });

  test("ecclesiastes mounts one chapter of verses with no plate and no plate control", () => {
    const units = ecclesiastes.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(18);
    const html = markup(ecclesiastes, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="ecclesiastes:1:');
    expect(html).not.toContain('data-unit="ecclesiastes:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 12<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  test("ephesians mounts one chapter of verses with no plate and no plate control", () => {
    const units = ephesians.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(23);
    const html = markup(ephesians, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="ephesians:1:');
    expect(html).not.toContain('data-unit="ephesians:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 6<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  for (const [work, chapters, firstChapterVerses] of [
    [matthew, 28, 25],
    [mark, 16, 45],
    [luke, 24, 80],
    [john, 21, 51],
  ] as const) {
    test(`${work.id} mounts one chapter of verses with no plate and no plate control`, () => {
      const units = work.study?.units ?? [];
      const chapter1 = units.filter((unit) => unit.caput === 1);
      expect(chapter1).toHaveLength(firstChapterVerses);
      const html = markup(work, chapter1[0].id);
      expect(articleCount(html)).toBe(chapter1.length * 2);
      expect(html).toContain(`data-unit="${work.id}:1:`);
      expect(html).not.toContain(`data-unit="${work.id}:2:`);
      expect(html).toContain(">Caput 1<");
      expect(html).toContain(`>Caput ${chapters}<`);
      expect(html).toContain('class="reader no-facsimile no-english"');
      expect(html).not.toContain("facsimile-viewport");
      expect(html).not.toContain("Show facsimile");
    });
  }

  test("corinthians1 mounts one chapter of verses with no plate and no plate control", () => {
    const units = corinthians1.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(31);
    const html = markup(corinthians1, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="corinthians1:1:');
    expect(html).not.toContain('data-unit="corinthians1:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 16<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  test("romans mounts one chapter of verses with no plate and no plate control", () => {
    const units = romans.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(32);
    const html = markup(romans, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="romans:1:');
    expect(html).not.toContain('data-unit="romans:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 16<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  test("peters1 mounts one chapter of verses with no plate and no plate control", () => {
    const units = peters1.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(25);
    const html = markup(peters1, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="peters1:1:');
    expect(html).not.toContain('data-unit="peters1:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 5<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  test("peters2 mounts one chapter of verses with no plate and no plate control", () => {
    const units = peters2.study?.units ?? [];
    const chapter1 = units.filter((unit) => unit.caput === 1);
    expect(chapter1).toHaveLength(21);
    const html = markup(peters2, chapter1[0].id);
    expect(articleCount(html)).toBe(chapter1.length * 2);
    expect(html).toContain('data-unit="peters2:1:');
    expect(html).not.toContain('data-unit="peters2:2:');
    expect(html).toContain(">Caput 1<");
    expect(html).toContain(">Caput 3<");
    expect(html).toContain('class="reader no-facsimile no-english"');
    expect(html).not.toContain("facsimile-viewport");
    expect(html).not.toContain("Show facsimile");
  });

  test("the Latin alone is the default, so the English pane is hidden", () => {
    const units = ephesians.study?.units ?? [];
    const html = markup(ephesians, units[0].id);
    expect(html).toContain("no-english");
    expect(html).not.toContain("no-latin");
    expect(html).toContain(">Latina<");
  });

  test("latin + english keeps both panes", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === ENGLISH_KEY ? "both" : null),
    });
    try {
      const units = ephesians.study?.units ?? [];
      const html = markup(ephesians, units[0].id);
      expect(html).not.toContain("no-english");
      expect(html).not.toContain("no-latin");
      expect(html).toContain(">Latina<");
      expect(html).toContain(">English<");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("english alone drops the Latin pane and keeps one column", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === ENGLISH_KEY ? "english" : null),
    });
    try {
      const units = ephesians.study?.units ?? [];
      const html = markup(ephesians, units[0].id);
      expect(html).toContain("no-latin");
      expect(html).not.toContain("no-english");
      expect(html).toContain(">English<");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("de gradibus still mounts the whole treatise with the plate open", () => {
    const units = gradibus.study?.units ?? [];
    const html = markup(gradibus, units[0].id);
    expect(articleCount(html)).toBe(units.length * 2);
    expect(html).toContain("facsimile-viewport");
    expect(html).toContain('aria-pressed="true" aria-label="Hide facsimile"');
  });
});

describe("study session switch", () => {
  test("every work with Study offers its pass in the top bar", () => {
    for (const work of works.filter((w) => w.studyEnabled)) {
      const html = markup(work, work.study?.units[0]?.id ?? "");
      expect(html, work.id).toContain('aria-label="Open session"');
    }
  });

  test("the chapter list is still the left column while the panel is closed", () => {
    const units = ecclesiastes.study?.units ?? [];
    expect(markup(ecclesiastes, units[0].id)).toContain('aria-label="Chapters"');
  });
});
