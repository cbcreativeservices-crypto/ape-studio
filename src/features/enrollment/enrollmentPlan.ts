/**
 * enrollmentPlan — pure set math for bundle enrol / remove (bug hunt
 * 2026-09-29). No React, no storage: importable by node tests.
 *
 * Topics are SHARED between bundles (a cert and a program can both contain the
 * same topic), so a bundle action must only touch the topics it OWNS:
 *   - enrolling a bundle adds its NEW topics unloaded, and must NOT unload a
 *     topic that was already enrolled (and maybe loaded) for another bundle;
 *   - removing a bundle must NOT remove a topic another enrolled bundle still
 *     contains.
 */

/** The topics in `gsList` not already enrolled — the only ones an "add bundle"
 *  may set unloaded. Order kept, duplicates dropped. */
export function freshGs(enrolledGs: Iterable<number>, gsList: readonly number[]): number[] {
  const have = new Set(enrolledGs);
  const out: number[] = [];
  for (const gs of gsList) {
    if (have.has(gs)) continue;
    have.add(gs);
    out.push(gs);
  }
  return out;
}

/**
 * What a "study THIS topic" request (STUDY NOW's `focusGs`) must do to the
 * enrollment list so the topic reaches the Dashboard deck, which carries only
 * ACTIVE enrolled topics (student report 2026-09-30: Explore → Post-Production
 * Audio → STUDY NOW landed on Pro Audio Safety).
 *   'none'     — already enrolled and active;
 *   'activate' — enrolled but switched off (the 09-27 fix);
 *   'enroll'   — NOT ENROLLED AT ALL. The credential's bundle can outlive its
 *                topics (Clear enrollment list kept bundles until 2026-09-30,
 *                and a topic can be removed on its own), so the popup still
 *                says ENROLLED and offers STUDY NOW for a topic the deck can
 *                never receive. The armed focus waited forever on topic 0.
 */
export function studyFocusAction(
  enrolled: readonly { gs: number; active: boolean }[],
  gs: number,
): 'none' | 'activate' | 'enroll' {
  const e = enrolled.find((x) => x.gs === gs);
  if (!e) return 'enroll';
  return e.active ? 'none' : 'activate';
}

/** The topics of a bundle being removed that may leave the enrollment list:
 *  not kept by `keep` (the mandatory free topics) and not contained in any
 *  OTHER still-enrolled bundle. */
export function removableOnBundleDrop(
  topics: readonly number[],
  otherBundleTopics: readonly (readonly number[])[],
  keep: (gs: number) => boolean = () => false,
): number[] {
  const shared = new Set<number>();
  for (const t of otherBundleTopics) for (const gs of t) shared.add(gs);
  return topics.filter((gs) => !keep(gs) && !shared.has(gs));
}

/** One enrolled topic as stored and as synced. */
export type SyncTopic = { gs: number; favorite: boolean; active: boolean };

/**
 * Three-way merge of the enrollment list (Comp A design, must-do D24,
 * 2026-10-28). `sync_my_enrollments` REPLACES the whole server list, so before
 * this the phone that synced last silently undid the other phone's changes.
 *
 *   base   — the list this device last saw confirmed on the server (null: never)
 *   mine   — this device's list now
 *   theirs — the server's list now (only rows actually read; the caller never
 *            merges a denied or empty read)
 *
 * Per topic: if this device changed it since `base` (added, removed, or a flag
 * flipped) this device wins; otherwise the server wins. Order: this device's
 * order, then server-only topics in server order.
 *
 * No `base` (a reinstall, a second phone, the first sync after this shipped)
 * counts as "this device changed nothing": the server list in its own order,
 * then any topic only this device holds (the free-topic seed).
 */
export function mergeEnrollment(
  base: readonly SyncTopic[] | null,
  mine: readonly SyncTopic[],
  theirs: readonly SyncTopic[],
): SyncTopic[] {
  const theirMap = new Map(theirs.map((e) => [e.gs, e]));
  if (base == null) {
    const out = theirs.map((e) => ({ ...e }));
    for (const e of mine) if (!theirMap.has(e.gs)) out.push({ ...e });
    return out;
  }
  const baseMap = new Map(base.map((e) => [e.gs, e]));
  const mineMap = new Map(mine.map((e) => [e.gs, e]));
  const changedHere = (gs: number): boolean => {
    const b = baseMap.get(gs);
    const m = mineMap.get(gs);
    if (!b || !m) return !b !== !m;
    return b.favorite !== m.favorite || b.active !== m.active;
  };
  const pick = (gs: number): SyncTopic | undefined => (changedHere(gs) ? mineMap.get(gs) : theirMap.get(gs));
  const out: SyncTopic[] = [];
  const placed = new Set<number>();
  for (const e of [...mine, ...theirs]) {
    if (placed.has(e.gs)) continue;
    placed.add(e.gs);
    const p = pick(e.gs);
    if (p) out.push({ gs: p.gs, favorite: p.favorite, active: p.active });
  }
  return out;
}

/**
 * REMOVE A WHOLE CERTIFICATE / PROGRAM / SUBJECT — what really leaves the list
 * and what stays (owner 2026-12-02: the confirm said "all N of its topics",
 * but the always-kept topics, topics another bundle still uses and unfinished
 * required topics stay). The SAME rules the remove itself runs, so the confirm
 * can say exactly what will happen.
 *
 * `removeOwn` / `removeCoreq` are what the remove calls removeTopic on (as
 * before, not filtered by enrollment); the counts are enrolled topics only.
 */
export type WholeRemovalPlan = {
  removeOwn: number[];
  removeCoreq: number[];
  /** Enrolled topics of this bundle that leave. */
  goingCount: number;
  /** Enrolled required topics outside the bundle that leave with it. */
  coreqGoingCount: number;
  keptAlways: number;
  keptShared: number;
  keptRequired: number;
};
export function planWholeRemoval(args: {
  key: string;
  topics: readonly number[];
  bundles: readonly { key: string; kind: string; topics: readonly number[] }[];
  enrolled: ReadonlySet<number>;
  isAlwaysKept: (gs: number) => boolean;
  coreLockedNow: (gs: number) => boolean;
  coreqGs: readonly number[];
}): WholeRemovalPlan {
  const { key, topics, bundles, enrolled, isAlwaysKept, coreLockedNow, coreqGs } = args;
  const others = bundles.filter((b) => b.key !== key).map((b) => b.topics);
  const stillCredentialed = bundles.some((b) => b.key !== key && (b.kind === 'cert' || b.kind === 'program'));
  const keepRequired = (gs: number) => stillCredentialed && coreLockedNow(gs);
  const removeOwn = removableOnBundleDrop(topics, others, (gs) => isAlwaysKept(gs) || keepRequired(gs));
  const removeCoreq = stillCredentialed ? [] : removableOnBundleDrop(coreqGs, others, isAlwaysKept);
  const shared = new Set<number>();
  for (const t of others) for (const gs of t) shared.add(gs);
  const own = [...new Set(topics)].filter((gs) => enrolled.has(gs));
  const going = new Set(removeOwn);
  let keptAlways = 0;
  let keptShared = 0;
  let keptRequired = 0;
  for (const gs of own) {
    if (going.has(gs)) continue;
    if (isAlwaysKept(gs)) keptAlways++;
    else if (shared.has(gs)) keptShared++;
    else keptRequired++;
  }
  const ownSet = new Set(topics);
  return {
    removeOwn,
    removeCoreq,
    goingCount: own.filter((gs) => going.has(gs)).length,
    coreqGoingCount: [...new Set(removeCoreq)].filter((gs) => enrolled.has(gs) && !ownSet.has(gs)).length,
    keptAlways,
    keptShared,
    keptRequired,
  };
}

/** The remove-whole confirm, in plain words, from the plan above. */
export function wholeRemovalBody(word: string, plan: WholeRemovalPlan): string {
  const n = plan.goingCount;
  const first =
    n > 0
      ? `This removes the ${word} and ${n} of its topics from your enrollment list.`
      : `This removes the ${word} from your enrollment list.`;
  const c = plan.coreqGoingCount;
  const coreq =
    c > 0
      ? ` The ${c === 1 ? 'required topic' : `${c} required topics`} added with it ${c === 1 ? 'goes' : 'go'} too, because nothing left in your list needs ${c === 1 ? 'it' : 'them'}.`
      : '';
  const k = plan.keptAlways + plan.keptShared + plan.keptRequired;
  // One kept topic reads in the singular ("1 topic stays in your list: a topic
  // that is always part of your list"), not "…: topics that are…".
  const reasons: string[] = [];
  if (plan.keptAlways > 0) reasons.push(k === 1 ? 'a topic that is always part of your list' : 'topics that are always part of your list');
  if (plan.keptShared > 0) reasons.push(k === 1 ? 'a topic a certificate, program or subject still in your list uses' : 'topics a certificate, program or subject still in your list uses');
  if (plan.keptRequired > 0) reasons.push(k === 1 ? 'a required topic you haven’t completed' : 'required topics you haven’t completed');
  const list = reasons.length > 1 ? `${reasons.slice(0, -1).join(', ')} and ${reasons[reasons.length - 1]}` : reasons[0];
  const kept = k > 0 ? ` ${k === 1 ? '1 topic stays' : `${k} topics stay`} in your list: ${list}.` : '';
  return first + coreq + kept;
}
