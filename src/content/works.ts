import type { ReaderWork, WorkId } from "../types";
import { cantica } from "./cantica";
import { canticum } from "./canticum";
import { confessions } from "./confessions";
import { corinthians1 } from "./corinthians1";
import { ecclesiastes } from "./ecclesiastes";
import { ephesians } from "./ephesians";
import { peters1 } from "./peters1";
import { peters2 } from "./peters2";
import { gradibus } from "./gradibus";
import { john } from "./john";
import { luke } from "./luke";
import { mark } from "./mark";
import { matthew } from "./matthew";
import { psalter } from "./psalter";
import { proverbs } from "./proverbs";
import { romans } from "./romans";
import { rule } from "./rule";

/** All registered works, in display order (first is the default). */
export const works: ReaderWork[] = [
  gradibus,
  canticum,
  ecclesiastes,
  matthew,
  mark,
  luke,
  john,
  romans,
  corinthians1,
  ephesians,
  peters1,
  peters2,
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
