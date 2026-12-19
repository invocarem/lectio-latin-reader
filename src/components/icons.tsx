import type { ReactNode } from "react";

/**
 * Top-bar marks. Same stroke as the lectio arrows: 18×18 in a 24 view box,
 * currentColor, round caps, no emoji baseline.
 */

type MarkProps = {
  children: ReactNode;
};

function Mark({ children }: MarkProps) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** Three equal rules: open or close the session list. */
export function SessionIcon() {
  return (
    <Mark>
      <path d="M5 7h14M5 12h14M5 17h14" />
    </Mark>
  );
}

/** A short heading rule over two lines: the chapter list. */
export function CapitaIcon() {
  return (
    <Mark>
      <path d="M5 7h8M5 12h14M5 17h14" />
    </Mark>
  );
}

/**
 * The app icon itself, at top-bar size: the window with its cracks.
 * Same paths, same parchment, cinnabar and ink as assets/app-icon.svg; the
 * field is rounded the way iOS masks the icon. Below about 22px the crack
 * stops resolving, which is why the mark is 24px.
 */
export function AppIconMark() {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 1024 1024"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="1024" height="1024" rx="230" fill="#f3ead8" />
      <path
        fill="#e2d3b4"
        d="M 512 248 A 184 184 0 0 1 696 432 L 696 756 L 328 756 L 328 432 A 184 184 0 0 1 512 248 Z"
      />
      <path
        fill="#8a2f24"
        fillRule="evenodd"
        d="M 512 192 A 240 240 0 0 1 752 432 L 752 812 L 272 812 L 272 432 A 240 240 0 0 1 512 192 Z M 512 248 A 184 184 0 0 1 696 432 L 696 756 L 328 756 L 328 432 A 184 184 0 0 1 512 248 Z"
      />
      <rect x="248" y="800" width="528" height="44" rx="8" fill="#8a2f24" />
      <rect x="492" y="248" width="40" height="508" fill="#8a2f24" />
      <rect x="328" y="412" width="368" height="40" fill="#8a2f24" />
      <path
        fill="#2a2218"
        d="M 622 292 L 636 298 L 608 362 L 658 430 L 646 438 L 586 516 L 630 604 L 618 612 L 548 698 L 572 748 L 556 748 L 530 694 L 600 608 L 556 520 L 632 436 L 582 366 Z"
      />
      <path fill="#2a2218" d="M 586 516 L 598 528 L 542 560 L 534 548 Z" />
    </svg>
  );
}

/** A capital A: the English. */
export function EnglishIcon() {
  return (
    <Mark>
      <path d="M6.5 19 12 5l5.5 14M8.7 14h6.6" />
    </Mark>
  );
}

/** A framed plate: show or hide the facsimile. */
export function PlateIcon() {
  return (
    <Mark>
      <rect x="4.5" y="5" width="15" height="14" rx="1.5" />
      <circle cx="9" cy="9.5" r="1.15" />
      <path d="M4.5 16.2 9 12.4l3 2.6 3.2-2.8 4.3 4" />
    </Mark>
  );
}

/** Circle and four rays: the light theme. */
export function SunIcon() {
  return (
    <Mark>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20" />
    </Mark>
  );
}

/** A small filled mark: this sync backend is the one in use. */
export function ActiveIcon() {
  return (
    <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden="true">
      <circle cx="4" cy="4" r="3.25" fill="currentColor" />
    </svg>
  );
}

/** A crescent: the dark theme. */
export function MoonIcon() {
  return (
    <Mark>
      <path d="M15.5 4.8a8 8 0 0 1 0 14.4" />
    </Mark>
  );
}

/** A triangle: start auto-flip. */
export function PlayIcon() {
  return (
    <Mark>
      <path d="M8 5.5 19 12 8 18.5Z" />
    </Mark>
  );
}

/** Two rules: pause auto-flip. */
export function PauseIcon() {
  return (
    <Mark>
      <path d="M9 5v14M15 5v14" />
    </Mark>
  );
}
