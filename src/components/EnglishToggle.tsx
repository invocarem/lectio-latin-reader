import { useCallback, useState } from "react";
import { ENGLISH_KEY, nextEnglish, parseEnglish, type EnglishMode } from "../english";
import { EnglishIcon } from "./icons";

function storedEnglish(): EnglishMode {
  if (typeof localStorage === "undefined") return "latin";
  try {
    return parseEnglish(localStorage.getItem(ENGLISH_KEY));
  } catch {
    // Private mode can refuse storage; the default holds.
    return "latin";
  }
}

/** Save the choice. Private mode can refuse storage; the view keeps it anyway. */
export function storeEnglish(next: EnglishMode): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(ENGLISH_KEY, next);
  } catch {
    // Private mode can refuse storage.
  }
}

/** Latin alone, Latin with English, or English alone. */
export function useEnglish(): [EnglishMode, (next: EnglishMode) => void] {
  const [mode, setMode] = useState<EnglishMode>(storedEnglish);

  const choose = useCallback((next: EnglishMode) => {
    setMode(next);
    storeEnglish(next);
  }, []);

  return [mode, choose];
}

/** What the next press does, which is what the label names. */
const LABEL: Record<EnglishMode, string> = {
  latin: "Show English translation",
  both: "Show English only",
  english: "Show Latin only",
};

/** The one top-bar switch: Latin alone, Latin beside English, or English alone. */
export function EnglishToggle({
  mode,
  onChange,
}: {
  mode: EnglishMode;
  onChange: (next: EnglishMode) => void;
}) {
  const label = LABEL[mode];
  return (
    <button
      type="button"
      className="tool-icon"
      data-english={mode}
      aria-label={label}
      title={label}
      onClick={() => onChange(nextEnglish(mode))}
    >
      <EnglishIcon />
    </button>
  );
}
