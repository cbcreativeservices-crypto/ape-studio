/**
 * Earned-credential list for the Profile screen (runbook item 3, 2026-08-29).
 *
 * RLS-scoped reads only — no new access was needed for this:
 *   · credential_awards — SELECT for `authenticated`, row-gated by
 *     `own_credential_awards` to the caller's own user_id.
 *   · certificates / programs — public reference tables, SELECT already granted.
 *
 * Two round trips, not N+1: one read of the caller's award rows, then one read
 * per credential TYPE to resolve names. A student can hold dozens of
 * certificates, so per-row name lookups would be a real cost on this screen.
 */
import { supabase } from '../../lib/supabase';

import { myUserRowOrThrow } from '../account/myUserRow';
export type EarnedCredentialRow = {
  /** credential_awards.credential_id — the certificate/program uuid. */
  id: string;
  type: 'certificate' | 'program';
  name: string;
  /** certificates.slug / programs.slug — stable key for looking up bundled
   *  trophy art (see features/credentials/credentialArt). null if unresolved. */
  slug: string | null;
  /** certificates.level or programs.tier — whichever applies. */
  levelOrTier: string | null;
  track: string | null;
  /** issued_at when present, else earned_at. */
  awardedAt: string | null;
};

/**
 * Every non-revoked credential the signed-in user holds, newest first.
 * Returns [] for a guest or an unlinked account; a read that FAILED throws
 * (the identity read included), so a failure is never shown as "earned
 * nothing".
 */
export async function fetchMyCredentials(): Promise<EarnedCredentialRow[]> {
  try {
    // STRICT identity read (evening hunt 2026-10-02). The lenient myUserId()
    // answers null for a users-row read that FAILED (offline, a stalled
    // getUser) exactly as for a guest, so a dropped read came back as "earned
    // nothing" — and useCredentialCelebration's first run then recorded that
    // empty list as the baseline and later congratulated every credential
    // already held as new. null now means genuinely no account / no row; a
    // failed read throws to the caller's catch.
    const row = await myUserRowOrThrow<{ id: string }>('id');
    const userId = row?.id ?? null;
    if (!userId) return [];

    const { data: awards, error } = await supabase
      .from('credential_awards')
      .select('credential_type, credential_id, earned_at, issued_at')
      .eq('user_id', userId)
      .is('revoked_at', null);
    // A FAILED READ IS NOT AN EMPTY TROPHY CASE (2026-09-17, bug-hunt pass 2).
    //
    // `error || !awards?.length` collapsed both into `[]`, so a dropped
    // connection or an RLS denial told a member they had earned nothing — the
    // exact failure this repo already fixed once on the v3 catalog reads, where
    // a `catch → []` hid an RLS denial for weeks and showed an empty catalog as
    // fact. CredentialWall even has an error card for it, which could never
    // appear because nothing ever rejected.
    if (error) throw new Error(`credential awards read failed: ${error.message}`);
    if (!awards?.length) return [];

    const rows = awards as {
      credential_type: string;
      credential_id: string;
      earned_at: string | null;
      issued_at: string | null;
    }[];

    const certIds = rows.filter((r) => r.credential_type === 'certificate').map((r) => r.credential_id);
    const progIds = rows.filter((r) => r.credential_type === 'program').map((r) => r.credential_id);

    const [certRes, progRes] = await Promise.all([
      certIds.length
        ? supabase.from('certificates').select('id, name, level, track, slug').in('id', certIds)
        : Promise.resolve({ data: [] as unknown[], error: null }),
      progIds.length
        ? supabase.from('programs').select('id, name, tier, track, slug').in('id', progIds)
        : Promise.resolve({ data: [] as unknown[], error: null }),
    ]);
    // A FAILED NAME READ IS A FAILED READ (toddler P1, 2026-12-01). These
    // resolve `{ error }` too, and ignoring it gave every held credential the
    // stand-in name "Certificate" / "Program" with no slug: listed that way,
    // printed that way on a PDF, and shared that way in a link message. The
    // stand-in below stays for a row the read genuinely did not return.
    if (certRes.error || progRes.error) throw new Error('credential names read failed');

    const meta = new Map<string, { name: string; levelOrTier: string | null; track: string | null; slug: string | null }>();
    for (const c of (certRes.data ?? []) as { id: string; name: string; level: string | null; track: string | null; slug: string | null }[]) {
      meta.set(c.id, { name: c.name ?? 'Certificate', levelOrTier: c.level ?? null, track: c.track ?? null, slug: c.slug ?? null });
    }
    for (const p of (progRes.data ?? []) as { id: string; name: string; tier: string | null; track: string | null; slug: string | null }[]) {
      meta.set(p.id, { name: p.name ?? 'Program', levelOrTier: p.tier ?? null, track: p.track ?? null, slug: p.slug ?? null });
    }

    const out: EarnedCredentialRow[] = rows.map((r) => {
      const m = meta.get(r.credential_id);
      return {
        id: r.credential_id,
        type: r.credential_type === 'program' ? 'program' : 'certificate',
        // A name that failed to resolve is labelled honestly rather than blank —
        // a deactivated or renamed award should still show as held.
        name: m?.name ?? (r.credential_type === 'program' ? 'Program' : 'Certificate'),
        slug: m?.slug ?? null,
        levelOrTier: m?.levelOrTier ?? null,
        track: m?.track ?? null,
        awardedAt: r.issued_at ?? r.earned_at ?? null,
      };
    });

    // Newest first; undated rows sort last rather than to the top.
    out.sort((a, b) => {
      const ta = a.awardedAt ? Date.parse(a.awardedAt) : -Infinity;
      const tb = b.awardedAt ? Date.parse(b.awardedAt) : -Infinity;
      return tb - ta;
    });
    return out;
  } catch (e) {
    // Rethrown, not swallowed. Every caller already handles a rejection —
    // CredentialWall shows its error card, Profile and MyProfileView fall back
    // — and "we could not read this" is a different thing to say than "you have
    // none", which is the whole point.
    throw e instanceof Error ? e : new Error('credential read failed');
  }
}
