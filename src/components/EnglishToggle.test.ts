/// <reference types="vitest/globals" />
import { ENGLISH_KEY } from "../english";
import { EnglishToggle, storeEnglish } from "./EnglishToggle";

describe("storeEnglish", () => {
  test("saves the mode under the English key", () => {
    const written: Array<[string, string]> = [];
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => written.push([key, value]),
    });
    try {
      storeEnglish("english");
    } finally {
      vi.unstubAllGlobals();
    }
    expect(written).toEqual([[ENGLISH_KEY, "english"]]);
  });

  test("storage that refuses the write does not throw", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("denied");
      },
    });
    try {
      expect(() => storeEnglish("both")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("EnglishToggle", () => {
  const steps = [
    ["latin", "both", "Show English translation"],
    ["both", "english", "Show English only"],
    ["english", "latin", "Show Latin only"],
  ] as const;

  for (const [mode, next, label] of steps) {
    test(`${mode} presses on to ${next}`, () => {
      const onChange = vi.fn();
      const button = EnglishToggle({ mode, onChange });
      button.props.onClick();
      expect(onChange).toHaveBeenCalledWith(next);
    });

    test(`${mode} names the next press and marks its state`, () => {
      const button = EnglishToggle({ mode, onChange: () => {} });
      expect(button.props["aria-label"]).toBe(label);
      expect(button.props.title).toBe(label);
      expect(button.props["data-english"]).toBe(mode);
      // A cycle has three states, so a binary pressed state would lie.
      expect(button.props["aria-pressed"]).toBeUndefined();
    });
  }
});
