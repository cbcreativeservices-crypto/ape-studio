/**
 * labEnd — the pure half of the shared lab END SCREEN (owner 2026-09-29).
 *
 * Owner hard rule: "Labs NEVER block navigation; every lab ends with a
 * 'what's left' screen." Owner rule added 2026-09-29: "always keep credit and
 * progress for users, but always allow them to review and redo labs for
 * practice (without losing any previous credit)."
 *
 * This file decides WHAT the end screen says; LabEndScreen.tsx only draws it.
 * Kept React-free so the rule is unit-tested without Metro (test/labEndScreen).
 *
 * Every lab hands in its units in lab order — modules, pages, sections, steps,
 * plus its understanding check / final where it has one — and the set of unit
 * ids it has already banked. Nothing here ever REMOVES a unit from that set:
 * a practice run is a fresh pass over the lab, never a credit wipe.
 */
import { MEMBERSHIP_NOT_CONFIRMED } from '../../../features/commercial/tier.ts';

/** useGuestWording()'s honest middle state (tier sweep 2026-10-03): the lab
 *  holds / blocks as for a guest, but no read confirmed the learner is signed
 *  out, so the wording never says "not signed in". */
export type AccountWording = 'checking' | 'unconfirmed';

/** The one sentence for that state — the end screen's `account` line, reused
 *  by the labs' own in-lab save wording (test/labGuestWording_20261003). */
export function accountWhy(account: AccountWording): string {
  return account === 'unconfirmed' ? MEMBERSHIP_NOT_CONFIRMED : 'Still checking your account.';
}

/**
 * THE ONE LINE a lab hub shows where progress / credit would be when the
 * learner's saved progress could NOT BE READ (owner 2026-10-03, "do 2"; house
 * rule D51: loading / UNREADABLE / truly empty are three faces). The house
 * wording of the Enrollment / Room Design / Cymatics unreadable lines. A
 * failed read is never shown as "not started" or 0 of N; the lab stays open
 * (labs never block navigation) and every module can still be practised.
 * Drawn by kit/ProgressUnreadableNote; test/labHubUnreadable_20261003.
 */
export const PROGRESS_UNREADABLE =
  'Your saved progress could not be read from this device just now — it is not lost, and nothing is written over it. Leave this lab and come back to try again.';

/** PROGRESS_UNREADABLE's sibling for a CREDENTIAL's lab list (LabRequirementsSheet,
 *  deep-dive A 2026-10-03): there is no lab to leave there, so it names the
 *  screen instead. A failed read is never "0 of N labs complete" (D51). */
export const CREDENTIAL_LAB_PROGRESS_UNREADABLE =
  'Your lab progress could not be read from this device just now — it is not lost. Come back to this screen to try again.';

/** The quiet line while the saved progress is still being read, for a hub
 *  that would otherwise flash "0 of N" before the read lands. */
export const PROGRESS_LOADING = 'Reading your saved progress…';

/** The credit line under MARK AS REVIEWED / ✓ REVIEWED (LabReviewButton,
 *  final round C 2026-10-03), in the end screen's words. null = the plain
 *  member line ("counts toward your Audio Fundamentals credit") is true. A
 *  guest's mark is held for this session and carried into the account they
 *  sign in to before closing the app (owner ruling 2026-10-01). */
export function reviewCreditLine(opts: { guest: boolean; preview?: boolean; carry?: boolean; account?: AccountWording }): string | null {
  const { guest, preview, carry = true, account } = opts;
  if (preview) return 'This is a members-only preview, so nothing here is saved or credited.';
  if (guest && !carry) return 'You are not signed in, so nothing here is saved.';
  if (guest) return 'You are not signed in, so this is kept for this session only — sign in before you close the app to count it toward your Audio Fundamentals credit.';
  if (account) return accountWhy(account);
  return null;
}

/** One thing a lab asks the learner to do, in lab order. */
export type LabEndUnit = {
  /** Stable id — the lab's own unit id (module id, `p3`, section key…). */
  id: string;
  /** What the learner reads: the module / page / section name. */
  label: string;
  /** Optional second line (e.g. "Every answer correct — retry until you are"). */
  detail?: string;
  /** An assessment rather than a page: listed last, worded as a check. */
  kind?: 'unit' | 'check';
  /** ADDITIVE (2026-10-18, DJ Systems Lab): an OPTIONAL path (an equipment
   *  path a learner may skip). Listed under its own heading when not done,
   *  never counted in what is left, and never keeps the lab from LAB COMPLETE. */
  optional?: boolean;
};

export type LabEndRow = LabEndUnit & {
  /** 1-based position in the lab, for "MODULE 3" / "PAGE 12" labels. */
  num: number;
  /** Banked (credit mode) or done (progress mode). */
  credited: boolean;
};

export type WhatsLeft = {
  /** Units still to do, in lab order — the WHAT'S LEFT list. */
  left: LabEndRow[];
  /** Units already banked, in lab order — shown collapsed/dimmed. */
  credited: LabEndRow[];
  total: number;
  /** True only when there is at least one unit and none is left. */
  complete: boolean;
  /** ADDITIVE: OPTIONAL units not done yet (never in `left`, `total` or the
   *  complete test). Empty for every lab without optional units. */
  optionalLeft: LabEndRow[];
};

/**
 * The what's-left list: which of a lab's units are still to do, and which are
 * already banked. Unit ids repeated in `units` count once (first wins); ids in
 * `cleared` that the lab does not list are ignored (a retired unit never makes
 * a lab read complete, and never makes it read unfinished either).
 */
export function whatsLeft(units: readonly LabEndUnit[], cleared: ReadonlySet<string>): WhatsLeft {
  const seen = new Set<string>();
  const left: LabEndRow[] = [];
  const credited: LabEndRow[] = [];
  const optionalLeft: LabEndRow[] = [];
  let num = 0;
  let required = 0;
  for (const u of units) {
    if (seen.has(u.id)) continue;
    seen.add(u.id);
    num += 1;
    const row: LabEndRow = { ...u, num, credited: cleared.has(u.id) };
    if (!u.optional) required += 1;
    if (row.credited) credited.push(row);
    else (u.optional ? optionalLeft : left).push(row);
  }
  return { left, credited, total: required, complete: required > 0 && left.length === 0, optionalLeft };
}

/** The big title: LAB COMPLETE only when everything is banked. */
export function endTitle(w: WhatsLeft): "LAB COMPLETE" | "WHAT'S LEFT" {
  return w.complete ? 'LAB COMPLETE' : "WHAT'S LEFT";
}

/**
 * The lead line under the title. `mode` says whether this lab banks CREDIT
 * (a certificate-bearing lab) or only records PROGRESS on this device; a
 * `guest` is never told anything is saved (house guest rule, owner
 * 2026-08-12: guests neither restore nor persist) — but IS told the truth
 * that signing in before the app is closed keeps this session's work (owner
 * ruling 2026-10-01; features/lab/sessionCarry). A members-only `preview`
 * earns nothing (owner 2026-09-01) and is never offered that.
 */
export function endLead(
  w: WhatsLeft,
  opts: {
    mode: 'credit' | 'progress';
    noun: string;
    guest?: boolean;
    preview?: boolean;
    carry?: boolean;
    /** Tier sweep 2026-10-03: a signed-in learner whose membership read has
     *  not produced a tier ('checking') or gave up ('unconfirmed'). Neither
     *  "you are not signed in" (false) nor "everything is saved" (unknown):
     *  the honest state. Ignored when `guest` is set. */
    account?: AccountWording;
  },
): string {
  // `carry` (full run 2, 2026-10-01): false when signing in now would carry
  // nothing (after a sign-out, before Guest Mode starts a fresh guest
  // session — sessionCarryOpen). The guest is then told the plain truth.
  const { mode, noun, guest, preview, carry = true, account } = opts;
  const plural = (n: number) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  // A check row (final exam / understanding check) is not a module or page —
  // count it separately so "8 modules + the check" never reads "9 modules".
  // NO TOTAL (owner rule D117, 2026-10-29; D41 K1 2026-11-01): progress says
  // what is left, never "n of N" — the rows below name each one.
  const unitsLeft = w.left.filter((r) => r.kind !== 'check').length;
  // More than one check row (Amp: the final assessment AND the understanding
  // check, D41 2026-11-01) is counted, never read as "the check".
  const checksLeft = w.left.filter((r) => r.kind === 'check').length;
  const what = `${plural(unitsLeft)}${checksLeft === 1 ? ' plus the check' : checksLeft > 1 ? ` plus ${checksLeft} checks` : ''}`;
  const onlyCheck = unitsLeft === 0 && checksLeft > 0;
  const onlyWhat = checksLeft > 1 ? 'Only the checks are left' : 'Only the check is left';
  // A members-only PREVIEW records nothing for ANYONE (owner 2026-09-01) — a
  // signed-in non-member too, whose `guest` is false (D41, 2026-11-01): it
  // used to fall through to "saved on this device". No upsell here.
  if (preview) {
    return w.complete
      ? `You have been through every ${noun}. This is a members-only preview, so none of this is saved or credited.`
      : `${onlyCheck ? onlyWhat : `${what} still to go`}. This is a members-only preview, so nothing here is saved or credited.`;
  }
  if (guest && !carry) {
    return w.complete
      ? `You have been through every ${noun}. You are not signed in, so nothing here is saved.`
      : `${onlyCheck ? onlyWhat : `${what} still to go`}. You are not signed in, so nothing here is saved.`;
  }
  if (guest) {
    return w.complete
      ? `You have been through every ${noun}. You are not signed in, so none of this is saved yet — sign in before you close the app to keep it.`
      : `${onlyCheck ? onlyWhat : `${what} still to go`}. You are not signed in, so nothing here is saved yet — sign in before you close the app to keep your progress.`;
  }
  if (account) {
    const why = accountWhy(account);
    return w.complete
      ? `You have been through every ${noun}. ${why}`
      : `${onlyCheck ? onlyWhat : `${what} still to go`}. ${why}`;
  }
  if (w.complete) {
    return mode === 'credit'
      ? `Every ${noun} is credited. Review any of them, or practice the whole lab again. Practicing never removes credit you have earned.`
      : `Every ${noun} is done. Review any of them, or practice the whole lab again. PRACTICE AGAIN does not clear anything you have done.`;
  }
  return mode === 'credit'
    ? `${onlyCheck ? onlyWhat : `${what} still to finish`} before this lab counts toward your credit. Everything you have done is saved. Tap any row below to go straight to it.`
    : `${onlyCheck ? onlyWhat : `${what} not done yet`}. Everything you have done is saved on this device. Tap any row below to go straight to it.`;
}

/**
 * The closing line under the buttons (D41 K2, 2026-11-01). PRACTICE AGAIN and
 * reviewing really clear nothing. START OVER (PRACTICE), where a lab's
 * CONTENTS has it: in a progress lab it clears the ticks (said, never hidden
 * behind "practicing never clears"); in a credit lab a credited page keeps
 * its ✓ (PagedLab's endCleared reads the banked unit). Credit never goes.
 */
export function endNote(mode: 'credit' | 'progress', startOver: boolean, noun = 'page'): string {
  if (mode === 'credit') {
    return startOver
      ? `Practicing again or reviewing never removes credit you have already earned. START OVER (PRACTICE) starts a fresh run; credited ${noun}s keep their ✓.`
      : 'Practicing again or reviewing never removes credit you have already earned.';
  }
  return startOver
    ? 'PRACTICE AGAIN and reviewing do not clear anything. START OVER (PRACTICE) clears the check marks for a fresh run.'
    : 'Practicing again or reviewing never clears what you have already done.';
}

// ── Lab fix round 2026-11-14 (S2; report section 3 row 5, quick win 17,
// pattern 12). Owner approval: "Begin fixing all bugs found and do obvious
// ... fixes as you suggested in the report", then the suggested order, item
// 6 "The end screen recap". All ADDITIVE: a host that supplies none of the
// new inputs draws exactly what it drew before, plus WHERE TO START.

/** The recap's heading. "What you learned" is only true once the lab is
 *  done; before that the same lines say what the lab covers. */
export function recapHeading(w: WhatsLeft): 'WHAT YOU LEARNED' | 'WHAT THIS LAB COVERS' {
  return w.complete ? 'WHAT YOU LEARNED' : 'WHAT THIS LAB COVERS';
}

/** The next-lab card's heading. */
export function nextHeading(w: WhatsLeft): 'UP NEXT' | 'AFTER THIS LAB' {
  return w.complete ? 'UP NEXT' : 'AFTER THIS LAB';
}

/** The heading over the ONE shared "how a unit counts" sentence (quick win
 *  17: Beginning Mixing printed its rule under all 13 rows). */
export function howItCountsHeading(noun: string): string {
  return `HOW A ${noun.toUpperCase()} COUNTS`;
}

/** PagedLab's rule for a reading page (a function of the lab's noun since 2026-11-14) (useLabNav's beforeAdvance marks the
 *  page NEXT / FINISH leaves; a CONTENTS jump marks nothing). G7: Envelope
 *  and Speech read "not done" after pages were opened from CONTENTS, with no
 *  line saying why. */
export function pageReadRule(noun = 'module'): string {
  // In the lab's own unit noun (owner decision 3, 2026-11-14). For a page
  // declared `reading: true`, or not yet declared (PagedLab, decision 1).
  return `A reading ${noun} counts once you press NEXT (or FINISH) at the bottom. Opening it from CONTENTS is not enough.`;
}

/** PagedLab's rule for a self-marking (hands-on) page, said once above the
 *  list when the lab gives no `handsOnDetail` of its own. A row names its
 *  own missing piece only through the lab's `pageDetail` line — never one
 *  shared sentence repeated under every row (quick win 17; seen on screen
 *  2026-11-14: even a short shared line read 16 times on Beginning Mixing). */
export function pageTaskRule(noun = 'module'): string {
  // Owner decision 1, 2026-11-14: "done = work done" — a unit with a goal or
  // check counts when that goal or check is MET, never on opening or NEXT.
  return `A ${noun} with its own goal or check counts once you meet the goal or pass the check. NEXT moves on without counting it.`;
}

export type WhereToStart = {
  kind: 'start' | 'resume' | 'check' | 'done';
  text: string;
  /** The row the card opens (absent for 'done'). */
  jumpId?: string;
};

/**
 * A STATE-AWARE "where to start" (report section 3 row 5; G5c: a fixed
 * "tap the first page still listed" was shown with nothing listed; G6: EQ
 * Lab said "open the first module" when only the check was left). Null when
 * the progress could not be read: the screen never claims what is done then.
 */
export function whereToStart(w: WhatsLeft, opts: { noun: string; unreadable?: boolean; hasNext?: boolean }): WhereToStart | null {
  if (opts.unreadable) return null;
  if (w.complete) {
    return {
      kind: 'done',
      text: `Everything here is done. Tap REVIEW below to look back at any part${opts.hasNext ? ', or try the lab UP NEXT' : ', or practice the whole lab again'}.`,
    };
  }
  const first = w.left[0];
  if (!first) return null;
  if (first.kind === 'check' && w.left.every((r) => r.kind === 'check')) {
    return { kind: 'check', text: w.credited.length > 0 ? 'The check is next. Tap here to go to it.' : 'Start with the check. Tap here to go to it.', jumpId: first.id };
  }
  return w.credited.length === 0
    ? { kind: 'start', text: `Start with the first ${opts.noun}: ${first.label}. Tap here to open it.`, jumpId: first.id }
    : { kind: 'resume', text: `Pick up at ${first.label}, the first one you have not finished. Tap here to open it.`, jumpId: first.id };
}

/** The one unit of a MARK AS REVIEWED lab (owner ruling 2026-10-14, #21:
 *  Amplitude, Sound Playground, Signal Chain get the small what's-left end
 *  screen — kit/ReviewLabEnd). Cleared once the lab is reviewed. */
export const REVIEW_UNIT_ID = 'review';
export function reviewLabUnits(label = 'Work through the lab, then mark it reviewed', detail = 'MARK AS REVIEWED is at the bottom of the lab, and also on this screen.'): LabEndUnit[] {
  return [{ id: REVIEW_UNIT_ID, label, detail }];
}
