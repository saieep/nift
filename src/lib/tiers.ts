/**
 * BF.Tech at NIFT is 4 years / 8 semesters:
 *   semesters 1–2 → tier 1
 *   semesters 3–4 → tier 2
 *   semesters 5–6 → tier 3
 *   semesters 7–8 → tier 4
 */

export type Tier = 1 | 2 | 3 | 4;

export const MIN_SEMESTER = 1;
export const MAX_SEMESTER = 8;

export function semesterToTier(semester: number): Tier | null {
  if (!Number.isInteger(semester) || semester < MIN_SEMESTER || semester > MAX_SEMESTER) {
    return null;
  }
  return Math.ceil(semester / 2) as Tier;
}

export type MentorKindInput = "MENTOR" | "BUDDY";

export type RelationValidation =
  | { ok: true }
  | { ok: false; error: string; status: number };

/** Requester asks target to be their mentor/buddy. */
export function validateMentorBuddyRelation(opts: {
  kind: MentorKindInput;
  fromSemester: number;
  toSemester: number;
}): RelationValidation {
  const fromTier = semesterToTier(opts.fromSemester);
  const toTier = semesterToTier(opts.toSemester);

  if (fromTier === null || toTier === null) {
    return {
      ok: false,
      error: "Semester must be 1–8 to use mentor/buddy",
      status: 400,
    };
  }

  if (opts.kind === "MENTOR") {
    if (fromTier === 4) {
      return {
        ok: false,
        error: "Fourth-tier students cannot request a mentor",
        status: 400,
      };
    }
    if (toTier <= fromTier) {
      return {
        ok: false,
        error: "Mentor must be a higher tier (senior) than you",
        status: 400,
      };
    }
    return { ok: true };
  }

  // BUDDY: peer (same tier) or junior (lower tier)
  if (toTier > fromTier) {
    return {
      ok: false,
      error: "Buddy must be the same tier (peer) or a lower tier (junior)",
      status: 400,
    };
  }
  return { ok: true };
}
