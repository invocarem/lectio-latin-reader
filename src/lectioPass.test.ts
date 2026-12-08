import { passFor } from "./lectioPass";
import { works } from "./content/works";

describe("passFor", () => {
  test("a lectio work keeps its own pass", () => {
    expect(passFor({ session: true })).toBe("lectio");
  });

  test("the psalter opens the cursus pass", () => {
    expect(passFor({ officeEnabled: true })).toBe("cursus");
  });

  test("a work with neither flag has no pass", () => {
    expect(passFor({})).toBe(null);
    expect(passFor({ session: false, officeEnabled: false })).toBe(null);
  });

  test("every registered work offers a pass", () => {
    for (const work of works) {
      expect(passFor(work), work.id).not.toBeNull();
    }
  });

  test("the psalter is the only cursus pass", () => {
    expect(works.filter((work) => passFor(work) === "cursus").map((work) => work.id)).toEqual([
      "psalter",
    ]);
  });
});
