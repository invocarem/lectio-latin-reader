/**
 * Which pass a Lectio page offers.
 *
 * A lectio work keeps its own pass (`session: true`). The psalter has no pass
 * of its own: its pass is the Cursus, so its Lectio page opens the same cursus
 * session the Cursus page keeps. A work with neither flag has no pass and gets
 * no session switch.
 */
export type LectioPass = "lectio" | "cursus" | null;

export function passFor(work: {
  session?: boolean;
  officeEnabled?: boolean;
}): LectioPass {
  if (work.session === true) return "lectio";
  if (work.officeEnabled === true) return "cursus";
  return null;
}
