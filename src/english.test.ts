import { parseEnglish } from "./english";

describe("parseEnglish", () => {
  test("off hides the English", () => {
    expect(parseEnglish("off")).toBe(false);
  });

  test("on, nothing, or junk shows the English", () => {
    expect(parseEnglish("on")).toBe(true);
    expect(parseEnglish(null)).toBe(true);
    expect(parseEnglish("")).toBe(true);
    expect(parseEnglish("latin")).toBe(true);
  });
});
