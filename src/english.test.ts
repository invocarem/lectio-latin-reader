import { nextEnglish, parseEnglish } from "./english";

describe("parseEnglish", () => {
  test("nothing saved is the Latin alone", () => {
    expect(parseEnglish(null)).toBe("latin");
  });

  test("the three saved modes come back as themselves", () => {
    expect(parseEnglish("latin")).toBe("latin");
    expect(parseEnglish("both")).toBe("both");
    expect(parseEnglish("english")).toBe("english");
  });

  test("the old two-state values still read", () => {
    expect(parseEnglish("on")).toBe("both");
    expect(parseEnglish("off")).toBe("latin");
  });

  test("junk falls back to the Latin alone", () => {
    expect(parseEnglish("")).toBe("latin");
    expect(parseEnglish("English")).toBe("latin");
  });
});

describe("nextEnglish", () => {
  test("the switch walks latin -> both -> english -> latin", () => {
    expect(nextEnglish("latin")).toBe("both");
    expect(nextEnglish("both")).toBe("english");
    expect(nextEnglish("english")).toBe("latin");
  });

  test("three presses come back to where they started", () => {
    let mode = parseEnglish(null);
    const seen = [mode];
    for (let press = 0; press < 3; press += 1) {
      mode = nextEnglish(mode);
      seen.push(mode);
    }
    expect(seen).toEqual(["latin", "both", "english", "latin"]);
  });
});
