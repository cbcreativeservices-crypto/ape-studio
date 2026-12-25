/**
 * completeCopy — what the Cable Install completion screen says about SAVING
 * (owner 2026-10-01: "fix Cable Install's finish screen to correctly inform
 * the user and offer them membership to save before it is lost").
 *
 * The screen told everyone "Everything you have done so far is saved". That
 * was false for a signed-out guest (the lab neither restores nor persists for
 * them — house guest rule, owner 2026-08-12) and for a non-member preview
 * (PREVIEW EARNS NOTHING, 2026-09-01: markLabUnit refuses every unit).
 *
 * What saving actually requires HERE: Cable Dressing & Installation is a
 * members-only lab (labCatalog `member: true`, wrapped by
 * withMembershipPreview). A free account opens it as a preview and banks
 * nothing, so a free account is NOT enough — membership is. A guest who
 * signs up or signs in cannot keep this run either. Since 2026-10-01 a
 * guest's lab work in one app session IS written to the account they sign in
 * to (features/lab/sessionCarry) — but a signed-out visit to this
 * members-only lab is always a PREVIEW (withMembershipPreview), and a preview
 * holds nothing (owner 2026-09-01). So the copy still offers to save the NEXT
 * run, never this one, and that stays true.
 *
 * Pure and React-free so test/cableInstallComplete.test.ts reads it directly.
 */
import { accountWhy, type AccountWording } from '../kit/labEnd.ts';

/** 'saved' = signed in with a save path (members, and anyone whose tier is
 *  not yet known — the lab's own rule: unknown ⇒ not a guest).
 *  'guest' = resolved and signed out. 'preview' = a signed-in non-member
 *  previewing this members-only lab. 'checking' / 'unconfirmed' (tier sweep
 *  2026-10-03) = WORDING for a 'guest' whom no read confirmed is signed out
 *  (a failed membership read): the run is still not kept, but the copy never
 *  says "not signed in" and never sells membership. See ciSaveWording. */
export type CiSaveState = 'saved' | 'guest' | 'preview' | AccountWording;

/**
 * `endGuest` = the shared lab rule, useLabEndGuest() (preview active, or
 * resolved && anonymous). `noAccount` = the lab's own noAccountRef reading
 * (resolved && anonymous). A member is always 'saved' — members never see an
 * offer.
 */
export function ciSaveState(o: { endGuest: boolean; noAccount: boolean; isMember: boolean }): CiSaveState {
  if (o.isMember || !o.endGuest) return 'saved';
  return o.noAccount ? 'guest' : 'preview';
}

/**
 * WORDING only (tier sweep 2026-10-03): `ciSaveState` (the lab's rule —
 * nothing is kept) is unchanged; a 'guest' that useGuestWording() does not
 * confirm (`account` set) is told the honest state instead of "You are not
 * signed in" + BECOME A MEMBER.
 *
 * …and a 'saved' with `account` set is the 'unknown' window before the first
 * tier read lands (hunt 7, 2026-10-03; final round C's guestWordingOf rule,
 * which fixed Sound Systems): `ciSaveState` reads "not a guest ⇒ saved" there,
 * so this screen still said "Everything you have done so far is saved" before
 * anyone knew. It reads 'checking' instead. A known free/member tier carries
 * no `account`, so 'saved' stays 'saved' for them.
 */
export function ciSaveWording(state: CiSaveState, account?: AccountWording): CiSaveState {
  return (state === 'guest' || state === 'saved') && account ? account : state;
}

/** The lead line when stages are still outstanding (the WHAT IS LEFT state).
 *  Counts what is LEFT, never "n of N" (owner D117; D41 2026-11-01). `total`
 *  stays in the signature for the caller but is not printed. */
export function ciLeftLead(state: CiSaveState, o: { unbanked: number; replayOnly: number; total: number }): string {
  const { unbanked, replayOnly } = o;
  if (state !== 'saved') {
    // Never "saved", never "credited" — nothing in this run is kept.
    const n = unbanked + replayOnly;
    return `${n} stage${n === 1 ? '' : 's'} still to go.`;
  }
  return unbanked > 0
    ? `${unbanked} stage${unbanked === 1 ? '' : 's'} still to finish before this lab counts toward your credit. Everything you have done so far is saved — pick up wherever you like.${replayOnly > 0 ? ` You already have credit for ${replayOnly} more stage${replayOnly === 1 ? '' : 's'} that you did not replay this run.` : ''}`
    : `${replayOnly} stage${replayOnly === 1 ? '' : 's'} not replayed this run. Your credit for every stage is already saved, so replaying is up to you. You will not lose anything.`;
}

export type CiSaveNotice = {
  title: string;
  body: string;
  /** Opens the membership screen (Paywall). Absent for an unconfirmed
   *  account — never an offer to someone who may already be a member. */
  join?: string;
  /** Guest only: an existing member signs in (Auth). */
  signIn?: string;
};

/** The "not saved" notice + offer. null for a signed-in learner who saves. */
export function ciSaveNotice(state: CiSaveState): CiSaveNotice | null {
  if (state === 'guest') {
    return {
      title: 'THIS RUN IS NOT SAVED',
      body:
        'You are not signed in, so nothing in this run is saved. Your place, your scores and the stages you finished will be lost when you leave the lab or close the app. Saving your progress and credit in this lab needs a membership. This run cannot be carried over — join now and your next run is saved.',
      join: 'BECOME A MEMBER',
      signIn: 'ALREADY A MEMBER? SIGN IN',
    };
  }
  if (state === 'preview') {
    return {
      title: 'THIS PREVIEW IS NOT SAVED',
      body:
        'This lab is part of membership, and a preview earns nothing: no stage you finish here is credited, and none of it counts toward the lab. Members keep their progress and their credit. This run cannot be carried over — join now and your next run is saved.',
      join: 'SEE MEMBERSHIP',
    };
  }
  if (state === 'checking' || state === 'unconfirmed') {
    // No offer: this may well be a member (no marketing to members).
    return {
      title: state === 'unconfirmed' ? 'MEMBERSHIP NOT CONFIRMED' : 'CHECKING YOUR ACCOUNT',
      body: `${accountWhy(state)} Until it is confirmed, this run is not saved — your place, your scores and the stages you finished are not kept when you leave the lab or close the app.`,
    };
  }
  return null;
}
