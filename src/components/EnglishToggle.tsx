import { useCallback, useState } from "react";
import { ENGLISH_KEY, parseEnglish } from "../english";
import { EnglishIcon } from "./icons";

function storedEnglish(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    return parseEnglish(localStorage.getItem(ENGLISH_KEY));
  } catch {
    // Private mode can refuse storage; the default holds.
    return true;
  }
}

/** English shown or hidden. Latin is always shown, so this is the only choice. */
export function useEnglish(): [boolean, (next: boolean) => void] {
  const [shown, setShown] = useState<boolean>(storedEnglish);

  const choose = useCallback((next: boolean) => {
    setShown(next);
    try {
      localStorage.setItem(ENGLISH_KEY, next ? "on" : "off");
    } catch {
      // Private mode can refuse storage; the choice still holds for this view.
    }
  }, []);

  return [shown, choose];
}

/** The one top-bar switch: the English beside the Latin, or the Latin alone. */
export function EnglishToggle({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="tool-icon"
      aria-pressed={on}
      aria-label={on ? "Hide English translation" : "Show English translation"}
      title={on ? "Hide English translation" : "Show English translation"}
      onClick={() => onChange(!on)}
    >
      <EnglishIcon />
    </button>
  );
}
