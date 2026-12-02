/**
 * Audio Community Directory — the whole client/server contract in one place.
 *
 * EVERY call here is an RPC. Not one of these tables is reachable by a direct
 * PostgREST select or update: the visibility model (published → discoverable →
 * contact), the selection caps, the age gate, the block symmetry and the rate
 * limits all live in the database, so a client that skips a screen still cannot
 * skip a rule. The functions are SECURITY DEFINER; the tables grant nothing to
 * `authenticated` except the member's own profile rows.
 *
 * NO EMAIL ADDRESS crosses this boundary in either direction. Members are
 * addressed by `publicToken` — the community profile's own share token, which
 * is deliberately NOT users.qr_token: deleting a community profile must not
 * disturb a credential QR someone already printed (spec §4.4).
 */
import { supabase } from '../../lib/supabase';
import { withDeadline } from '../../lib/boundedCall';
import { LIMITS, readableError, reportDetail } from './rules';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { sessionKindOf } from '../forum/rules.ts';
import { registerLocalStoreReset } from '../storage/localStoreRegistry';
import { contactKindOf, type ContactKind } from '../employer/verifierKind.ts';
import { sampleForumOn } from '../forum/sampleSwitch.ts';
import { employerPageToken } from '../employer/publicPage.ts';
import { cardOf } from './kinds.ts';
import {
  sampleAllowance,
  sampleBlock,
  sampleBlockMember,
  sampleContactRequest,
  sampleDeleteProfile,
  sampleDirectoryOn,
  sampleMessages,
  sampleMyProfile,
  samplePublish,
  sampleReport,
  sampleRespond,
  sampleSaveProfile,
  sampleSend,
  sampleSetFeatured,
  sampleSetSwitch,
  sampleThreads,
} from './sampleThreads.ts';

/**
 * The fallback when an ACTION (accept, decline, block, report) threw. Nothing
 * was typed for these, so "Your changes are still on this screen" was untrue
 * (bug pass 2026-11-08, CODE-1-24).
 */
export const ACTION_FAILED = 'Something went wrong, so that didn’t go through. Try again.';

export { LIMITS, readableError };

/** What an UNKNOWN session reads instead of "Sign in" — readableError's own
 *  offline words, so no new copy. */
export const ACCOUNT_UNREACHED = 'No connection. Try again.';

/**
 * A server answer that says "Sign in" is believed only when the phone KNOWS
 * nobody is signed in (toddler pass 2, 2026-12-02; the forum's failChecked
 * rule). readableError turns "permission denied for function" and "sign in
 * first" into sign-in words, and the screens then draw SIGN IN — but a member
 * whose token refresh failed on a flaky network reaches the server on the
 * anonymous key and gets exactly that refusal. A stalled session read, or a
 * real session, is UNKNOWN: it reads as "No connection" with RETRY. A known
 * no-session (or the app's anonymous meter session) keeps the sign-in words.
 * Every directory read and write maps its error through this.
 */
export async function signInChecked(text: string): Promise<string> {
  if (!/\bSign in\b/.test(text)) return text;
  let session: 'none' | 'present' | 'unknown' = 'unknown';
  try {
    const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'directory');
    session = sessionKindOf(result?.data?.session, timedOut);
  } catch {
    session = 'unknown';
  }
  return session === 'none' ? text : ACCOUNT_UNREACHED;
}

/* ── Taxonomy ─────────────────────────────────────────────────────────── */

export type TaxonomyItem = { slug: string; label: string; sortOrder: number };
export type Specialty = TaxonomyItem & { areas: string[] };

export type Taxonomy = {
  areas: TaxonomyItem[];
  specialties: Specialty[];
  roles: TaxonomyItem[];
  openTo: TaxonomyItem[];
};

/** Reference data, fetched once per launch. Labels may change; slugs may not. */
let taxonomyCache: Taxonomy | null = null;

/**
 * The whole chip vocabulary. Returns NULL when the fetch failed — NOT an empty
 * taxonomy (network audit 2026-09-11): every caller renders the taxonomy as chip
 * rows, so handing back EMPTY_TAXONOMY on a dropped connection drew a profile
 * editor and a filter panel with every section silently blank, which reads as
 * "there is nothing to choose here" rather than "this didn't load". A failure is
 * never cached, so the next call genuinely refetches.
 */
export async function fetchTaxonomy(): Promise<Taxonomy | null> {
  if (taxonomyCache) return taxonomyCache;
  try {
    const [areas, specs, maps, roles, openTo] = await Promise.all([
      supabase.from('directory_areas').select('slug,label,sort_order').order('sort_order'),
      supabase.from('directory_specialties').select('slug,label,sort_order').order('sort_order'),
      supabase.from('directory_specialty_areas').select('specialty_slug,area_slug'),
      supabase.from('directory_roles').select('slug,label,sort_order').order('sort_order'),
      supabase.from('directory_open_to').select('slug,label,sort_order').order('sort_order'),
    ]);
    if (areas.error || specs.error || maps.error || roles.error || openTo.error) return null;

    const byArea = new Map<string, string[]>();
    for (const m of (maps.data ?? []) as { specialty_slug: string; area_slug: string }[]) {
      const list = byArea.get(m.specialty_slug) ?? [];
      list.push(m.area_slug);
      byArea.set(m.specialty_slug, list);
    }
    const row = (r: { slug: string; label: string; sort_order: number }): TaxonomyItem => ({
      slug: r.slug,
      label: r.label,
      sortOrder: r.sort_order,
    });
    taxonomyCache = {
      areas: (areas.data ?? []).map(row),
      specialties: (specs.data ?? []).map((s) => ({ ...row(s), areas: byArea.get(s.slug) ?? [] })),
      roles: (roles.data ?? []).map(row),
      openTo: (openTo.data ?? []).map(row),
    };
    return taxonomyCache;
  } catch {
    return null;
  }
}

/** Account switch — the taxonomy is global, but drop it so a stale fetch from a
 *  signed-out session cannot linger with partial data. */
export function resetTaxonomyCache(): void {
  taxonomyCache = null;
}
// Registered with the account wipe when this module is first evaluated (perf
// start trim 2026-10-04) — the wipe no longer imports the directory API at app
// start; a session that never opened the directory has no cache to drop.
registerLocalStoreReset(resetTaxonomyCache);

/* ── My community profile ─────────────────────────────────────────────── */

export type WorkPref = 'remote' | 'local' | 'either';

export type CommunityProfile = {
  displayName: string;
  about: string;
  countryCode: string;
  region: string;
  workPref: WorkPref | null;
  published: boolean;
  discoverable: boolean;
  contactEnabled: boolean;
  adultConfirmed: boolean;
  needsIdentityReview: boolean;
  publicToken: string | null;
  primaryArea: string | null;
  areas: string[];
  specialties: string[];
  roles: string[];
  openTo: string[];
  languages: string[];
  featuredCredentialIds: string[];
};

export const EMPTY_COMMUNITY_PROFILE: CommunityProfile = {
  displayName: '',
  about: '',
  countryCode: '',
  region: '',
  workPref: null,
  published: false,
  discoverable: false,
  contactEnabled: false,
  adultConfirmed: false,
  needsIdentityReview: false,
  publicToken: null,
  primaryArea: null,
  areas: [],
  specialties: [],
  roles: [],
  openTo: [],
  languages: [],
  featuredCredentialIds: [],
};

/**
 * The three outcomes must stay apart (network audit 2026-09-11). The old
 * `CommunityProfile | null` collapsed "you have no community profile yet" into
 * "the request failed", and the editor treated both as "start a blank one" — so
 * a published member on a bad connection was shown an EMPTY, unpublished profile
 * and the first thing they typed was saved over their real server-side one. A
 * failed load must never become an editable blank draft.
 */
export type MyProfileLoad =
  | { status: 'ok'; profile: CommunityProfile }
  | { status: 'none' }
  | { status: 'error'; error: string };

export async function fetchMyCommunityProfile(): Promise<MyProfileLoad> {
  if (sampleDirectoryOn()) return sampleMyProfile(); // dev preview only
  try {
    const { data, error } = await supabase.rpc('community_profile_mine');
    if (error) return { status: 'error', error: await signInChecked(readableError(error.message)) };
    const r = (data as Record<string, unknown>[] | null)?.[0];
    if (!r) return { status: 'none' };
    const arr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
    const profile: CommunityProfile = {
      displayName: (r.display_name as string) ?? '',
      about: (r.about as string) ?? '',
      countryCode: (r.country_code as string) ?? '',
      region: (r.region as string) ?? '',
      workPref: (r.work_pref as WorkPref) ?? null,
      published: !!r.published,
      discoverable: !!r.discoverable,
      contactEnabled: !!r.contact_enabled,
      adultConfirmed: !!r.adult_confirmed,
      needsIdentityReview: !!r.needs_identity_review,
      publicToken: (r.public_token as string) ?? null,
      primaryArea: (r.primary_area as string) ?? null,
      areas: arr(r.areas),
      specialties: arr(r.specialties),
      roles: arr(r.roles),
      openTo: arr(r.open_to),
      languages: arr(r.languages),
      featuredCredentialIds: arr(r.featured_credential_ids),
    };
    return { status: 'ok', profile };
  } catch {
    return {
      status: 'error',
      error: 'Couldn’t load your community profile. Check your connection and try again.',
    };
  }
}

export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveCommunityProfile(p: CommunityProfile): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleSaveProfile(p); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_save', {
      p_display_name: p.displayName,
      p_about: p.about,
      p_country: p.countryCode,
      p_region: p.region,
      p_work_pref: p.workPref,
      p_primary_area: p.primaryArea,
      p_areas: p.areas,
      p_specialties: p.specialties,
      p_roles: p.roles,
      p_open_to: p.openTo,
      p_languages: p.languages,
    });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    return { ok: false, error: 'No connection. Your changes are still here. Try again.' };
  }
}

export async function setFeaturedCredentials(ids: string[]): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleSetFeatured(ids); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_set_credentials', { p_ids: ids });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

/** §9 attestation version — bump when the wording or the published field set changes. */
export const DIRECTORY_POLICY_VERSION = '2026-08-31.1';

export async function publishCommunityProfile(on: boolean, adult = false): Promise<SaveResult> {
  if (sampleDirectoryOn()) return samplePublish(on, adult); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_publish', {
      p_on: on,
      p_adult: adult,
      p_policy_version: DIRECTORY_POLICY_VERSION,
    });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

export async function setDiscoverable(on: boolean): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleSetSwitch('discoverable', on); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_set_discoverable', { p_on: on });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

export async function setContactEnabled(on: boolean): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleSetSwitch('contactEnabled', on); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_set_contact', { p_on: on });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

export async function deleteCommunityProfile(): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleDeleteProfile(); // dev preview only
  try {
    const { error } = await supabase.rpc('community_profile_delete');
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

/* ── Explore ──────────────────────────────────────────────────────────── */

export type DirectoryFilters = {
  q?: string;
  areas?: string[];
  specialties?: string[];
  roles?: string[];
  openTo?: string[];
  country?: string;
  workPref?: WorkPref;
};

export type DirectoryCard = {
  publicToken: string;
  displayName: string;
  primaryArea: string | null;
  specialties: string[];
  roles: string[];
  countryCode: string | null;
  workPref: WorkPref | null;
  credentialCount: number;
  contactEnabled: boolean;
};

export type SearchOutcome =
  | { status: 'ok'; results: DirectoryCard[]; total: number }
  | { status: 'error'; error: string };

/** `directory_search`'s arguments for these filters and this page. Shared by
 *  the kind chips (kinds.ts), which add `p_kind` once the server has it. */
export function directorySearchArgs(f: DirectoryFilters, page = 0, pageSize = 30): Record<string, unknown> {
  const none = <T,>(a: T[] | undefined) => (a && a.length ? a : null);
  return {
    p_q: f.q?.trim() || null,
    p_areas: none(f.areas),
    p_specialties: none(f.specialties),
    p_roles: none(f.roles),
    p_open_to: none(f.openTo),
    p_country: f.country || null,
    p_work_pref: f.workPref ?? null,
    p_limit: pageSize,
    p_offset: page * pageSize,
  };
}

export async function searchDirectory(
  f: DirectoryFilters,
  page = 0,
  pageSize = 30,
): Promise<SearchOutcome> {
  if (sampleForumOn()) return (require('../forum/sampleData') as typeof import('../forum/sampleData')).sampleMembers(f);
  try {
    /**
     * ⛔ BOUNDED (2026-09-23 overnight hunt). ExploreView does
     * `setBusy(true) … setBusy(false)` with no `finally`, and its error state is
     * only reachable from a RESOLVED `{status:'error'}`. So a stalled search
     * showed a spinner with no message and no retry, while the debounce kept
     * firing further unbounded searches behind it.
     *
     * A search is a foreground action the reader is waiting on, so the deadline
     * is short. Timing out returns the same `{status:'error'}` the screen
     * already renders — with copy that says what actually happened.
     */
    const { data, error } = await withDeadline(
      // `async () =>`: the Supabase builder is a thenable, not a Promise.
      async () => await supabase.rpc('directory_search', directorySearchArgs(f, page, pageSize) as never),
      'directory_search',
      10000,
    );
    if (error) return { status: 'error', error: await signInChecked(readableError(error.message)) };
    const rows = (data ?? []) as Record<string, unknown>[];
    return {
      status: 'ok',
      total: rows.length ? Number(rows[0].total_count ?? rows.length) : 0,
      results: rows.map(cardOf),
    };
  } catch (e) {
    // The 10-second deadline above REJECTS ("directory_search timeout after
    // 10000ms") — a stalled connection, the offline case (hunt 10, 2026-10-03).
    // It landed here and told the member something went wrong and to email
    // support; readableError already names it "No connection" (hunt 9).
    const msg = e instanceof Error ? e.message : '';
    if (/timeout after/i.test(msg)) return { status: 'error', error: readableError(msg) };
    // See the note on the save arms: a dropped connection RESOLVES with
    // `{ error }` and is handled by readableError, so reaching this
    // catch means a thrown exception, not the member's router.
    return { status: 'error', error: 'Something went wrong loading this. Try again, and email info@proaudiotrainingacademy.com if it continues.' };
  }
}

/* ── A member's public profile (also what the preview renders) ─────────── */

export type PublicProfile = {
  displayName: string;
  about: string | null;
  countryCode: string | null;
  region: string | null;
  workPref: WorkPref | null;
  primaryArea: string | null;
  areas: string[];
  specialties: string[];
  roles: string[];
  openTo: string[];
  languages: string[];
  contactEnabled: boolean;
};

export type PublicCredential = {
  credentialType: string;
  credentialName: string;
  levelOrTier: string | null;
  earnedAt: string | null;
  verifyToken: string | null;
};

/**
 * Why the credentials come back as a THREE-state value (2026-09-18).
 *
 * `c.error` used to be dropped on the floor: a failed credentials RPC left
 * `c.data` null, `?? []` turned that into an empty array, and the screen —
 * which gates the VERIFIED CREDENTIALS block on `credentials.length` — simply
 * omitted the section.
 *
 * So a member who shares their directory link was presented to a prospective
 * employer as holding NO CREDENTIALS AT ALL. Stated as fact, with no error, no
 * retry, and no way for either party to tell it was a failure. On the one
 * screen whose entire purpose is to vouch for what somebody has earned.
 *
 * And the likely trigger is not a blip. It is the failure this project has
 * already been bitten by once: a public-catalog RPC with an RLS policy but no
 * GRANT returns zero rows rather than an error, so EVERY profile would show
 * zero credentials, permanently, and the credentials directory would quietly
 * stop being one.
 *
 * 'unavailable' is therefore not the same as an empty list, and the screen must
 * not render one as the other.
 */
export type PublicCredentialsResult =
  | { state: 'ok'; items: PublicCredential[] }
  | { state: 'unavailable' };

export async function fetchPublicProfile(
  token: string,
): Promise<{ profile: PublicProfile; credentials: PublicCredential[]; credentialsState: 'ok' | 'unavailable' } | null> {
  if (sampleForumOn()) return (require('../forum/sampleData') as typeof import('../forum/sampleData')).sampleProfile(token);
  try {
    const [p, c] = await Promise.all([
      supabase.rpc('community_profile_public', { p_token: token }),
      supabase.rpc('community_profile_public_credentials', { p_token: token }),
    ]);
    if (p.error) return null;
    const r = (p.data as Record<string, unknown>[] | null)?.[0];
    if (!r) return null;
    const arr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
    return {
      profile: {
        displayName: (r.display_name as string) ?? 'Member',
        about: (r.about as string) ?? null,
        countryCode: (r.country_code as string) ?? null,
        region: (r.region as string) ?? null,
        workPref: (r.work_pref as WorkPref) ?? null,
        primaryArea: (r.primary_area as string) ?? null,
        areas: arr(r.areas),
        specialties: arr(r.specialties),
        roles: arr(r.roles),
        openTo: arr(r.open_to),
        languages: arr(r.languages),
        contactEnabled: !!r.contact_enabled,
      },
      // An empty list means "this member has earned nothing yet". A failed read
      // means "we do not know". Only the first may be shown as a fact.
      credentialsState: c.error ? 'unavailable' : 'ok',
      credentials: ((c.data ?? []) as Record<string, unknown>[]).map((x) => ({
        credentialType: (x.credential_type as string) ?? 'certificate',
        credentialName: (x.credential_name as string) ?? 'Credential',
        levelOrTier: (x.level_or_tier as string) ?? null,
        earnedAt: (x.earned_at as string) ?? null,
        verifyToken: (x.verify_token as string) ?? null,
      })),
    };
  } catch {
    return null;
  }
}

/**
 * PRESS-IN PREFETCH for the member sheet (perf hunt 2026-10-03).
 *
 * The sheet used to start `fetchPublicProfile` only after it mounted — i.e.
 * after the finger lifted and the slide-up began — so "Loading profile…" sat
 * for the full round trip on every open. Explore now calls
 * `prefetchPublicProfile` on press-IN, and the sheet TAKES that promise.
 *
 * ONE-SHOT and short-lived, so nothing stale is ever served: `take` removes
 * the entry, which means a RETRY (or a second open of the same member) always
 * reads fresh, and an entry older than PREFETCH_MS is ignored. A failed
 * prefetch resolves null exactly as a direct read would, and the sheet shows
 * its own error + Retry for it.
 */
type PublicProfileRead = Awaited<ReturnType<typeof fetchPublicProfile>>;
const PROFILE_PREFETCH_MS = 15_000;
const profilePrefetch = new Map<string, { at: number; p: Promise<PublicProfileRead> }>();

export function prefetchPublicProfile(token: string): void {
  if (!token) return;
  const now = Date.now();
  // Bounded: a press-in that turned into a scroll leaves an entry nobody
  // takes, so expired ones are dropped here.
  for (const [k, v] of profilePrefetch) if (now - v.at >= PROFILE_PREFETCH_MS) profilePrefetch.delete(k);
  if (profilePrefetch.has(token)) return; // already in flight / fresh
  profilePrefetch.set(token, { at: now, p: fetchPublicProfile(token) });
}

/** The prefetched read for `token`, or null (none, or too old). One-shot. */
export function takePrefetchedPublicProfile(token: string): Promise<PublicProfileRead> | null {
  const hit = profilePrefetch.get(token);
  profilePrefetch.delete(token);
  if (!hit || Date.now() - hit.at >= PROFILE_PREFETCH_MS) return null;
  return hit.p;
}

/** Account wipe (hunt 11, 2026-10-04): the prefetch is keyed by the MEMBER's
 *  token only, but the answer depends on WHO asked — the block model hides
 *  blocked members from each other server-side. A press-in that became a
 *  scroll left an untaken read for up to 15 s, and a sign-out + sign-in in
 *  that window handed the departing account's read to the next one. */
export function resetProfilePrefetch(): void {
  profilePrefetch.clear();
}
registerLocalStoreReset(resetProfilePrefetch);

/* ── Contact ──────────────────────────────────────────────────────────── */

export type ContactThread = {
  id: string;
  direction: 'incoming' | 'outgoing';
  otherDisplayName: string;
  otherToken: string | null;
  purposeLabel: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'blocked';
  createdAt: string;
  respondedAt: string | null;
  messageCount: number;
  /**
   * Who is on the other end — a fellow MEMBER, or a verified EMPLOYER
   * (2026-09-18, employer accounts).
   *
   * This matters more than it looks. An employer has no community profile by
   * design, so before these fields existed `contact_threads` fell through to a
   * generic "Member" with a null token: a stranger asking a graduate about
   * work, rendered exactly like a peer, with the app implicitly vouching for
   * them. Someone deciding whether to accept has to know which they are
   * talking to.
   */
  otherKind: ContactKind;
  /** A human approved this organisation or instructor. Only ever true for an
   *  employer or an instructor/school (R1, 2026-10-27). */
  otherVerified: boolean;
  /** The employer's own site, so the claim is checkable by the person being
   *  asked rather than only by us. */
  otherWebsite: string | null;
  /**
   * The verified employer's or instructor's PUBLIC PAGE token (must-do H5,
   * 2026-10-29): employer_profiles.public_token, for the website's /e/<token>.
   * NOT `otherToken`, which is the community-profile token (null for an
   * employer). Read from `other_page_token`, a column written for Comp A to
   * add to contact_threads; until it is live it is absent, so this is null and
   * no "view their page" link is drawn. Only ever set for a verified
   * employer/instructor.
   */
  otherPageToken: string | null;
};

/** A list fetch that can FAIL loudly. Swallowing the error and returning []
 *  made a dead network look exactly like "you have no requests" (app-nav audit
 *  finding 2026-09-07 [75]); callers must be able to tell the two apart. */
export type ListResult<T> = { ok: true; rows: T[] } | { ok: false; error: string };

export async function fetchContactThreads(): Promise<ListResult<ContactThread>> {
  if (sampleDirectoryOn()) return sampleThreads(); // dev preview only
  try {
    const { data, error } = await supabase.rpc('contact_threads');
    if (error) return { ok: false, error: await signInChecked(readableError(error.message)) };
    const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      direction: (r.direction as 'incoming' | 'outgoing') ?? 'incoming',
      otherDisplayName: (r.other_display_name as string) ?? 'Member',
      otherToken: (r.other_token as string) ?? null,
      purposeLabel: (r.purpose_label as string) ?? '',
      message: (r.message as string) ?? '',
      status: (r.status as ContactThread['status']) ?? 'pending',
      createdAt: r.created_at as string,
      respondedAt: (r.responded_at as string) ?? null,
      messageCount: Number(r.unread_hint ?? 0),
      // The server's kind, carried through (R1, 2026-10-27): 'employer',
      // 'instructor' (a verified instructor or school) or 'member'. Until R1
      // every non-'employer' kind was flattened to 'member', so a verified
      // instructor wrote to members with no badge. Anything unrecognised is
      // still 'member': an older server must not silently badge anyone.
      otherKind: contactKindOf(r.other_kind),
      otherVerified: r.other_verified === true,
      otherWebsite: (r.other_website as string) ?? null,
      otherPageToken:
        contactKindOf(r.other_kind) !== 'member' && r.other_verified === true
          ? employerPageToken(r.other_page_token)
          : null,
    }));
    return { ok: true, rows };
  } catch {
    return { ok: false, error: 'Couldn’t load your requests. Check your connection and try again.' };
  }
}

export type ThreadMessage = { id: string; mine: boolean; body: string; createdAt: string };

export async function fetchThreadMessages(requestId: string): Promise<ListResult<ThreadMessage>> {
  if (sampleDirectoryOn()) return sampleMessages(requestId);
  try {
    const { data, error } = await supabase.rpc('contact_thread_messages', { p_request_id: requestId });
    if (error) return { ok: false, error: await signInChecked(readableError(error.message)) };
    const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      mine: !!r.mine,
      body: (r.body as string) ?? '',
      createdAt: r.created_at as string,
    }));
    return { ok: true, rows };
  } catch {
    return { ok: false, error: 'Couldn’t load this conversation. Check your connection and try again.' };
  }
}

export async function sendContactRequest(
  toToken: string,
  purpose: string,
  message: string,
): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleContactRequest(toToken, purpose, message); // dev preview only
  try {
    const { error } = await supabase.rpc('contact_request_send', {
      p_to_token: toToken,
      p_purpose: purpose,
      p_message: message,
    });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

export async function respondToRequest(
  id: string,
  action: 'accept' | 'decline' | 'withdraw',
): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleRespond(id, action);
  try {
    const { error } = await supabase.rpc('contact_request_respond', { p_id: id, p_action: action });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: ACTION_FAILED };
  }
}

/**
 * What the member has LEFT, not what the limits are.
 *
 * Every cap in this system used to be discovered by hitting it and reading an
 * error — `contact_limits()` has been callable since it was written and was
 * called by nothing. With the caps tightened (owner 2026-09-19) that goes from
 * mildly rude to confusing, so the UI now shows the remaining allowance and
 * disables SEND at zero. The DATABASE is still the enforcement; this only
 * moves the news earlier.
 *
 * Returns null on any failure — the caller must treat "unknown" as "allowed"
 * and let the server refuse, never as "blocked". Guessing blocked on a dropped
 * connection would lock someone out of their own conversation.
 */
export type ContactAllowance = {
  requestsLeftThisWeek: number;
  messagesLeftToday: number;
  messagesLeftThisWeek: number;
  messagesLeftHereToday: number;
  messageMaxChars: number;
  awaitingReply: boolean;
};

export async function fetchContactAllowance(requestId?: string): Promise<ContactAllowance | null> {
  if (sampleDirectoryOn()) return sampleAllowance();
  try {
    const { data, error } = await supabase.rpc('contact_allowance', {
      p_request_id: requestId ?? null,
    });
    const r = (data as Record<string, unknown>[] | null)?.[0];
    if (error || !r) return null;
    return {
      requestsLeftThisWeek: Number(r.requests_left_this_week ?? 0),
      messagesLeftToday: Number(r.messages_left_today ?? 0),
      messagesLeftThisWeek: Number(r.messages_left_this_week ?? 0),
      messagesLeftHereToday: Number(r.messages_left_here_today ?? 0),
      messageMaxChars: Number(r.message_max_chars ?? 1000),
      awaitingReply: r.awaiting_reply === true,
    };
  } catch {
    return null;
  }
}

/** Send one composed message. `clientMsgId` (the pending send's id, reused on
 *  every retry of the same text) goes to the 3-argument RPC — Comp A #11,
 *  live 2026-10-23: a repeat id saves nothing and answers the first message's
 *  id, so a retry after a lost reply can never double-send. A server without
 *  it (PGRST202 / 42883) gets the original 2-argument call, unchanged. */
export async function sendThreadMessage(requestId: string, body: string, clientMsgId?: string): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleSend(requestId, body);
  try {
    let error: { code?: string; message: string } | null = null;
    if (clientMsgId) {
      ({ error } = await supabase.rpc('contact_message_send', {
        p_request_id: requestId,
        p_body: body,
        p_client_msg_id: clientMsgId,
      }));
    }
    if (!clientMsgId || (error && (error.code === 'PGRST202' || error.code === '42883'))) {
      ({ error } = await supabase.rpc('contact_message_send', {
        p_request_id: requestId,
        p_body: body,
      }));
    }
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: 'Something went wrong and that wasn’t saved. Your changes are still on this screen. Try again.' };
  }
}

/**
 * Block whoever is on the other end of a THREAD.
 *
 * `blockMember` below resolves its target from a community_profiles token,
 * and an EMPLOYER has no community profile — so `contact_threads` returns a
 * null token and the old call sent '' straight into a uuid cast. The member
 * saw `invalid input syntax for type uuid: ""` and the block never happened.
 * "Block an abusive user" was untrue for the one counterparty who can message
 * you without publishing anything about themselves.
 *
 * A request id identifies both parties for every kind of thread, so this
 * works for members and employers alike.
 */
export async function blockThread(requestId: string, on = true): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleBlock(requestId);
  try {
    const { error } = await supabase.rpc('contact_block_thread', {
      p_request_id: requestId,
      p_on: on,
    });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: ACTION_FAILED };
  }
}

/** Token-scoped block. Still used where a token is genuinely in hand (the
 *  member sheet in the directory); prefer `blockThread` from a conversation. */
export async function blockMember(token: string, on = true): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleBlockMember(token, on); // dev preview only
  try {
    const { error } = await supabase.rpc('contact_block', { p_token: token, p_on: on });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: ACTION_FAILED };
  }
}

export type ReportReason = 'spam' | 'harassment' | 'solicitation' | 'impersonation' | 'other';

export async function reportMember(input: {
  token?: string | null;
  requestId?: string | null;
  reason: ReportReason;
  detail?: string;
}): Promise<SaveResult> {
  if (sampleDirectoryOn()) return sampleReport(input);
  try {
    const { error } = await supabase.rpc('contact_report', {
      p_token: input.token ?? null,
      p_request_id: input.requestId ?? null,
      p_reason: input.reason,
      // Trimmed, and nothing at all for spaces only (bug pass 2026-11-08,
      // CODE-1-28): both report sheets sent the box exactly as typed.
      p_detail: reportDetail(input.detail),
    });
    return error ? { ok: false, error: await signInChecked(readableError(error.message)) } : { ok: true };
  } catch {
    // supabase-js RESOLVES with `{ error }` on a network failure — that path
    // goes through readableError above. Only a genuine thrown exception
    // reaches here, so blaming the connection was wrong every time.
    return { ok: false, error: ACTION_FAILED };
  }
}
