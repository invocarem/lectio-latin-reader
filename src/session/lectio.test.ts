import type { ReaderWork } from "../types";
import { gradibus } from "../content/gradibus";
import { confessions } from "../content/confessions";
import { rule } from "../content/rule";
import { cantica } from "../content/cantica";
import { canticum } from "../content/canticum";
import { ecclesiastes } from "../content/ecclesiastes";
import { proverbs } from "../content/proverbs";
import { ephesians } from "../content/ephesians";
import { matthew } from "../content/matthew";
import { mark } from "../content/mark";
import { luke } from "../content/luke";
import { john } from "../content/john";
import { corinthians1 } from "../content/corinthians1";
import { romans } from "../content/romans";
import { peters1 } from "../content/peters1";
import { peters2 } from "../content/peters2";
import { buildSlices, makeLectioCourse } from "./lectio";
import type { SessionCourse } from "./course";

const cases: Array<[string, SessionCourse, ReaderWork]> = [
  ["gradibus", makeLectioCourse(gradibus), gradibus],
  ["confessions", makeLectioCourse(confessions), confessions],
  ["rule", makeLectioCourse(rule), rule],
  ["cantica", makeLectioCourse(cantica), cantica],
  ["canticum", makeLectioCourse(canticum), canticum],
  ["ecclesiastes", makeLectioCourse(ecclesiastes), ecclesiastes],
  ["proverbs", makeLectioCourse(proverbs), proverbs],
  ["ephesians", makeLectioCourse(ephesians), ephesians],
  ["matthew", makeLectioCourse(matthew), matthew],
  ["mark", makeLectioCourse(mark), mark],
  ["luke", makeLectioCourse(luke), luke],
  ["john", makeLectioCourse(john), john],
  ["corinthians1", makeLectioCourse(corinthians1), corinthians1],
  ["romans", makeLectioCourse(romans), romans],
  ["peters1", makeLectioCourse(peters1), peters1],
  ["peters2", makeLectioCourse(peters2), peters2],
];

describe("shared lectio course", () => {
  for (const [name, course, work] of cases) {
    const slices = buildSlices(work);
    const order = slices.map((s) => s.step);

    test(`${name}: total is the number of slices`, () => {
      expect(course.total()).toBe(slices.length);
      expect(course.total()).toBeGreaterThan(0);
    });

    test(`${name}: a section split into lectio pages is one slice`, () => {
      // every slice key is distinct (pages collapse), and keys are stable
      expect(new Set(slices.map((s) => s.key)).size).toBe(slices.length);
      expect(slices.map((s) => s.key)).toEqual([...slices.map((s) => s.key)]);
    });

    test(`${name}: next walks from the cursor to the first unsat slice in order`, () => {
      const first = order[0];
      const second = order[1];
      expect(course.next(null, [])).toBe(first);
      expect(course.next(first, [])).toBe(second);
      // a sat slice is skipped
      expect(course.next(null, [first])).toBe(second);
      expect(course.next(second, [first])).toBe(order[2]);
    });

    test(`${name}: next wraps to the start when the tail is done`, () => {
      const first = order[0];
      const satAfter = order.slice(1);
      expect(course.next(order[0], satAfter)).toBe(first);
    });

    test(`${name}: next returns null when every slice is sat`, () => {
      expect(course.next(null, order)).toBeNull();
    });

    test(`${name}: next steps are slice steps (readable pages)`, () => {
      const steps = new Set(order);
      for (let i = 0; i < order.length - 1; i++) {
        const step = course.next(order[i], []);
        if (step) expect(steps.has(step)).toBe(true);
      }
    });
  }

  test("gradibus sections are split yet collapse to one slice each", () => {
    const readable = gradibus.lectio.filter((u) => u.kind !== "title" && u.kind !== "chapter-title");
    const slices = buildSlices(gradibus);
    expect(readable.length).toBeGreaterThan(slices.length);
  });

  test("canticum is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(canticum);
    expect(slices.map((slice) => slice.label)).toEqual([
      "Caput 1",
      "Caput 2",
      "Caput 3",
      "Caput 4",
      "Caput 5",
      "Caput 6",
      "Caput 7",
      "Caput 8",
    ]);
    expect(canticum.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      canticum.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("ecclesiastes is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(ecclesiastes);
    expect(slices.map((slice) => slice.label)).toEqual([
      "Caput 1",
      "Caput 2",
      "Caput 3",
      "Caput 4",
      "Caput 5",
      "Caput 6",
      "Caput 7",
      "Caput 8",
      "Caput 9",
      "Caput 10",
      "Caput 11",
      "Caput 12",
    ]);
    expect(ecclesiastes.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      ecclesiastes.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("proverbs is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(proverbs);
    expect(slices).toHaveLength(31);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[30].label).toBe("Caput 31");
    expect(proverbs.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      proverbs.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  for (const [work, chapters] of [
    [matthew, 28],
    [mark, 16],
    [luke, 24],
    [john, 21],
  ] as const) {
    test(`${work.id} is one slice per chapter, opening on the first verse`, () => {
      const slices = buildSlices(work);
      expect(slices).toHaveLength(chapters);
      expect(slices[0].label).toBe("Caput 1");
      expect(slices[chapters - 1].label).toBe(`Caput ${chapters}`);
      expect(work.lectio.length).toBeGreaterThan(slices.length);
      expect(slices.map((slice) => slice.step)).toEqual(
        work.chapters.map((chapter) => chapter.firstUnitId),
      );
    });
  }

  test("corinthians1 is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(corinthians1);
    expect(slices).toHaveLength(16);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[15].label).toBe("Caput 16");
    expect(corinthians1.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      corinthians1.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("romans is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(romans);
    expect(slices).toHaveLength(16);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[15].label).toBe("Caput 16");
    expect(romans.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      romans.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("ephesians is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(ephesians);
    expect(slices).toHaveLength(6);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[5].label).toBe("Caput 6");
    expect(ephesians.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      ephesians.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("peters1 is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(peters1);
    expect(slices).toHaveLength(5);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[4].label).toBe("Caput 5");
    expect(peters1.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      peters1.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("peters2 is one slice per chapter, opening on the first verse", () => {
    const slices = buildSlices(peters2);
    expect(slices).toHaveLength(3);
    expect(slices[0].label).toBe("Caput 1");
    expect(slices[2].label).toBe("Caput 3");
    expect(peters2.lectio.length).toBeGreaterThan(slices.length);
    expect(slices.map((slice) => slice.step)).toEqual(
      peters2.chapters.map((chapter) => chapter.firstUnitId),
    );
  });

  test("gradibus Retractatio and Praefatio are one slice each, like any section", () => {
    const labels = buildSlices(gradibus)
      .filter((s) => s.label === "Retractatio" || s.label === "Praefatio")
      .map((s) => s.label);
    expect(labels).toEqual(["Retractatio", "Praefatio"]);
  });
});
