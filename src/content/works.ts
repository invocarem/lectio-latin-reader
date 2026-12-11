import type { ReaderWork, WorkId } from "../types";
import { cantica } from "./cantica";
import { canticum } from "./canticum";
import { confessions } from "./confessions";
import { ecclesiastes } from "./ecclesiastes";
import { ephesians } from "./ephesians";
import { gradibus } from "./gradibus";
import { psalter } from "./psalter";
import { proverbs } from "./proverbs";
import { rule } from "./rule";

/** All registered works, in display order (first is the default). */
export const works: ReaderWork[] = [
  gradibus,
  canticum,
  ecclesiastes,
  ephesians,
  proverbs,
  cantica,
  psalter,
  rule,
  confessions,
];

const byId = new Map<WorkId, ReaderWork>(works.map((work) => [work.id, work]));

export function workById(id: WorkId): ReaderWork | undefined {
  return byId.get(id);
}
