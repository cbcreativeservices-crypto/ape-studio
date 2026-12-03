/**
 * requiredLabsCore — which lab-menu tiles a learner's ENROLLMENTS require and
 * have not finished yet (owner 2026-11-29: "Yes, start the build"; spec
 * Downloads/2026-11-29_REQUIRED_LABS_HIGHLIGHT_PROPOSAL.md, all 5 HOLDs
 * accepted as written).
 *
 * Pure and React-free: node tests drive it directly. The hook that feeds it
 * the live stores is requiredLabs.ts.
 *
 * ONE SOURCE with the Enrollments screen's Lab Requirements sheet: the leaf
 * lookups below (leavesOf, fundamentalsLeaves, leafByKey, leafForRequirement)
 * moved here from labRequirementList.ts, which now imports them, so the menu
 * highlight and the sheet can never resolve a requirement differently.
 *
 * The rules:
 *   · Fundamentals: every Audio Fundamentals lab (af_ key) is required for
 *     every credential (owner 2026-09-20), so for a learner with at least one
 *     certificate or program enrolled, every one of those tiles is required.
 *   · Credential extras: labRequirementsFor(slug) for each enrolled
 *     certificate / program. A subject requires no labs.
 *   · A whole lab (af_ / tr_) clears when its key is done. A lesson key
 *     (mk_ / mxb_ / mxa_ / ear_) sits on a many-lesson tile: the tile stays
 *     marked while ANY required lesson on it is not done, and reads REQUIRED
 *     LESSONS (HOLD 3).
 *   · Tiles are identified by leafPathId (learningPath.ts), the id the
 *     LEARNING PATH view keys its tiles by, so both views agree.
 *   · A failed or unfinished read is never "nothing required": loading,
 *     unreadable, or any certificate / program without its slug (HOLD 4) is
 *     'unknown'.
 *   · The same holds for the DONE record (owner ruling 2026-12-02, toddler
 *     HOLD H3): while the device's lab record could not be read, or the
 *     server's lab record has not come back, a lab finished earlier (on this
 *     phone, or on another) would wrongly read REQUIRED — see withDoneRecord.
 */
import { LAB_CATEGORIES, type LabCategory, type LabLeaf } from '../../screens/lab/labCatalog';
import { leafPathId } from '../../screens/lab/learningPath';
import { describeLabKey } from '../../data/labKeyCatalog';
import { labRequirementsFor } from '../../data/labRequirements';

/** Every leaf a category holds, whatever shape it is. A HUB category has no
 *  leaves of its own — it opens a lab that owns its own drill-down. */
export function leavesOf(cat: LabCategory): LabLeaf[] {
  const own = cat.kind === 'list' ? [...(cat.labs ?? []), ...(cat.families ?? []).flatMap((f) => f.labs)] : [];
  return [...own, ...(cat.extraLabs ?? [])];
}

/** Every leaf in the Audio Fundamentals section that carries a lab key. */
export function fundamentalsLeaves(): LabLeaf[] {
  const out: LabLeaf[] = [];
  for (const cat of LAB_CATEGORIES) {
    if (cat.section !== 'fundamentals') continue;
    for (const leaf of leavesOf(cat)) if (leaf.key) out.push(leaf);
  }
  return out;
}

/**
 * Find a lab leaf by its key OR its route.
 *
 * ⛔ THE ROUTE FALLBACK IS NOT A CONVENIENCE — IT IS THE ONLY WAY MEMBER LABS
 * RESOLVE. Exactly 15 leaves in the whole catalog carry a `key`, and all 15 are
 * the `af_*` fundamentals. Every training lab is identified by its route, which
 * is what `labRequirements.ts` uses. Matching on `key` alone silently returned
 * nothing for every member requirement, and because unresolved keys are dropped
 * by design the failure showed as an empty list rather than an error.
 */
export function leafByKey(key: string): LabLeaf | null {
  for (const cat of LAB_CATEGORIES) {
    for (const leaf of leavesOf(cat)) if (leaf.key === key || leaf.route === key) return leaf;
  }
  return null;
}

/**
 * Resolve a requirement's SERVER KEY (tr_ / mk_ / mxb_ / mxa_ / ear_, see
 * src/data/labKeyCatalog.ts) to the catalog leaf that opens it, plus the row
 * name. A whole lab keeps its catalog name; a lesson / page / module is named
 * for itself ("Miking: Kick Drum") but opens its lab's tile — a Miking lesson
 * the family tile whose `params.lab` is the lesson's lab. Anything else falls
 * back to `leafByKey` (an `af_*` key or a route).
 */
export function leafForRequirement(key: string): { leaf: LabLeaf; name: string } | null {
  const info = describeLabKey(key);
  if (!info) {
    const leaf = leafByKey(key);
    return leaf ? { leaf, name: leaf.name } : null;
  }
  for (const cat of LAB_CATEGORIES) {
    for (const leaf of leavesOf(cat)) {
      if (leaf.route !== info.route) continue;
      if (info.params && (leaf.params as { lab?: string } | undefined)?.lab !== info.params.lab) continue;
      return { leaf, name: info.area === 'training' ? leaf.name : info.name };
    }
  }
  return null;
}

/** A lesson / page / module key: one part of a many-lesson tile (Miking
 *  family, Beginning / Advanced Mixing, Ear Training). */
export function isLessonKey(key: string): boolean {
  return /^(mk|mxb|mxa|ear)_/.test(key);
}

/** What the core needs from a saved enrollment. */
export type RequiredBundle = { kind: 'cert' | 'program' | 'subject'; slug?: string };
export type BundlesRead = 'loading' | 'unreadable' | 'read';

/**
 * The answer, in three faces:
 *   'none'    — no certificate or program enrolled: nothing changes on the menu;
 *   'unknown' — the enrollments could not be checked (still loading, unreadable,
 *               or a certificate / program still missing its slug). Never shown
 *               as "none required";
 *   'set'     — the tiles that are REQUIRED and NOT done (by leafPathId), and
 *               which of those read REQUIRED LESSONS.
 */
export type RequiredMarks =
  | { kind: 'none' }
  | { kind: 'unknown'; reason: 'loading' | 'unreadable' | 'noSlug' }
  | { kind: 'set'; required: ReadonlySet<string>; lessons: ReadonlySet<string> };

const credentialBundles = (bundles: readonly RequiredBundle[]) => bundles.filter((b) => b.kind === 'cert' || b.kind === 'program');

/**
 * Every requirement key behind the marks, de-duplicated: the af_ Fundamentals
 * keys, then each enrolled credential's extras. [] when no certificate or
 * program is enrolled. The hook reads the done state of exactly these. Pure.
 */
export function requiredKeysFor(bundles: readonly RequiredBundle[]): string[] {
  const creds = credentialBundles(bundles);
  if (creds.length === 0) return [];
  const keys = new Set<string>();
  for (const leaf of fundamentalsLeaves()) if (leaf.key) keys.add(leaf.key);
  for (const b of creds) {
    if (!b.slug) continue;
    for (const r of labRequirementsFor(b.slug)) keys.add(r.key);
  }
  return [...keys];
}

/** The marks for these enrollments. `isDone(key)` is the device's credit
 *  record (labCompletion.isLabDone, or its reactive set). Pure. */
export function requiredLabMarks(input: {
  readState: BundlesRead;
  bundles: readonly RequiredBundle[];
  isDone: (key: string) => boolean;
}): RequiredMarks {
  const { readState, bundles, isDone } = input;
  if (readState !== 'read') return { kind: 'unknown', reason: readState };
  const creds = credentialBundles(bundles);
  if (creds.length === 0) return { kind: 'none' };
  // HOLD 4: until an old enrollment has its slug, its requirements are
  // unknown — a partial set would be a wrong answer, so none is given.
  if (creds.some((b) => !b.slug)) return { kind: 'unknown', reason: 'noSlug' };

  const whole = new Set<string>();
  const lesson = new Set<string>();
  const mark = (leaf: LabLeaf, key: string) => {
    if (leaf.status === 'development' || isDone(key)) return;
    (isLessonKey(key) ? lesson : whole).add(leafPathId(leaf));
  };
  for (const leaf of fundamentalsLeaves()) if (leaf.key) mark(leaf, leaf.key);
  const seen = new Set<string>();
  for (const b of creds) {
    for (const r of labRequirementsFor(b.slug as string)) {
      if (seen.has(r.key)) continue;
      seen.add(r.key);
      const hit = leafForRequirement(r.key);
      if (hit) mark(hit.leaf, r.key);
    }
  }
  const required = new Set<string>([...whole, ...lesson]);
  // A tile with an unfinished WHOLE-lab requirement reads REQUIRED; only a
  // tile whose open requirements are all lessons reads REQUIRED LESSONS.
  const lessons = new Set<string>([...lesson].filter((id) => !whole.has(id)));
  return { kind: 'set', required, lessons };
}

/** How far the learner's DONE record can be trusted right now: whether the
 *  device's stored lab record could not be read (labCompletion
 *  isLabCompletionUnreadable), and how the read of the server's lab record
 *  went (labCompletion labServerCreditRead: 'none' = a known guest, no server
 *  record; 'pending' = not answered yet; 'read'; 'failed'). */
export type DoneRecordState = {
  deviceUnreadable: boolean;
  serverRead: 'none' | 'pending' | 'read' | 'failed';
};

/**
 * A FAILED READ IS NEVER SHOWN AS "NOT DONE" (owner ruling 2026-12-02, toddler
 * HOLD H3: show the "couldn't check" line). A REQUIRED mark says a lab is not
 * done; the done record can only GROW when the missing read lands (the device
 * copy, or the server's credit from another phone or before a reinstall), so
 * a lab already done here is certainly done, and only a tile that would be
 * marked is in doubt. While any tile would be marked:
 *   · the device record unreadable, or the server read failed → 'unknown'
 *     ('unreadable'): no tile is marked and the menu shows its "Couldn't
 *     check" line;
 *   · the server read still out → 'unknown' ('loading'): no tile is marked
 *     and nothing is said, like the enrollments still loading.
 * A set with nothing marked, 'none' and 'unknown' pass through. Pure.
 */
export function withDoneRecord(marks: RequiredMarks, rec: DoneRecordState): RequiredMarks {
  if (marks.kind !== 'set' || marks.required.size === 0) return marks;
  if (rec.deviceUnreadable || rec.serverRead === 'failed') return { kind: 'unknown', reason: 'unreadable' };
  if (rec.serverRead === 'pending') return { kind: 'unknown', reason: 'loading' };
  return marks;
}
