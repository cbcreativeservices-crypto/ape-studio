/**
 * The two server reads the glossary corpus needs, in one place.
 *
 * Extracted from GlossaryScreen (2026-09-22) so the background prefetch and the
 * screen cannot drift apart. They ran the same queries; a second copy would
 * have been the kind of duplication where one side later gains a filter and
 * nobody notices the other did not.
 *
 * ⛔ TERMS ONLY in the corpus select. `definition` is 3.8 MB of the 5.4 MB
 * across 31,858 rows, and `plain_english` is NULL for every one of them.
 * Pulling either for the whole corpus is what froze the app on open; see the
 * note in GlossaryScreen's loadAllEntries.
 */
import { supabase } from '../../lib/supabase';
import { softDeadline, withDeadline } from '../../lib/boundedCall';

/** A card's other names (`also_called`, 2026-10-29). Kept here, not imported
 *  from ./alsoCalled: this file loads at app start and the start graph is
 *  capped at 260 modules (perfStartTrim). Same rule as alsoCalledList. */
function alsoCalledList(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((s): s is string => typeof s === 'string' && s.trim() !== '').map((s) => s.trim());
}

export type CorpusTable = 'glossary' | 'glossary_browse_v';
/** `also_called`: the card's other names (2026-10-29) — names only, like
 *  `term`, and what search and cross-links match besides the term. */
export type CorpusTerm = { id: string; term: string; achievement_id: string | null; also_called: readonly string[] };

/**
 * ⛔ EVERY PAGE IS BOUNDED (full-app run 2, 2026-10-01). These reads REJECT on
 * failure so the callers can forget what they asked for and retry — but a
 * STALLED request (a socket that stops answering; Android's RN fetch has no
 * timeout of its own) neither resolved nor rejected, so none of those retry
 * paths ever ran: on-screen rows stayed blank for the rest of the visit (their
 * ids stuck in the "already requested" set), a stalled corpus page held the
 * session-cached load — and with it every later Glossary visit — on the
 * spinner, and SAVE ALL sat on "SAVING — TAP TO STOP" with STOP unable to end
 * it. `withDeadline` (reject, not fallback) because a rejection is exactly
 * what every caller already handles; a fallback would read as "no rows".
 */
const PAGE_DEADLINE_MS = 20000;

/** Hand the JS thread back for a turn — 32 pages is too many to hold it for. */
export function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Page the whole term list. Rejects on any failed page. */
export async function fetchCorpusTerms(table: CorpusTable): Promise<CorpusTerm[]> {
  const all: CorpusTerm[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await withDeadline(
      // `async () =>`: the Supabase builder is a thenable, not a Promise.
      async () =>
        await supabase
          .from(table)
          .select('id, term, achievement_id, also_called')
          .order('term')
          // A tie-breaker (toddler P1 2026-12-01): `term` alone is not unique, and
          // paging over a non-unique order lets Postgres put two same-named rows
          // in either order on each request — one can land on both pages and the
          // other on neither, so a card silently goes missing from the device copy.
          .order('id')
          .range(from, from + PAGE - 1),
      'glossary corpus page',
      PAGE_DEADLINE_MS,
    );
    if (error) throw error;
    for (const r of (data ?? []) as (Omit<CorpusTerm, 'also_called'> & { also_called?: unknown })[]) {
      all.push({ id: r.id, term: r.term, achievement_id: r.achievement_id, also_called: alsoCalledList(r.also_called) });
    }
    if (!data || data.length < PAGE) break;
    await yieldToUi();
  }
  return all;
}

/**
 * Definitions for a set of ids, in ONE request.
 *
 * Rejects on failure so the caller can forget the ids and retry — a swallowed
 * error would leave a row blank with nothing to trigger another attempt.
 */
export async function fetchDefinitionsFor(
  table: CorpusTable,
  ids: string[],
): Promise<{ id: string; definition: string | null }[]> {
  if (!ids.length) return [];
  const { data, error } = await withDeadline(
    async () => await supabase.from(table).select('id, definition').in('id', ids),
    'glossary definitions batch',
    PAGE_DEADLINE_MS,
  );
  if (error) throw error;
  return (data ?? []) as { id: string; definition: string | null }[];
}

/**
 * The device copy's content version (owner GO 2026-11-26, must-do D88). The
 * count check above cannot see a change that leaves the count alone — the
 * 2026-11-23 duplicate merge moved 2,125 names into kept cards' `also_called`,
 * and a phone holding an older copy would keep searching without them. A
 * stored copy whose version differs from this one is re-downloaded ONCE, then
 * the count check takes over again.
 *
 * Moved here from GlossaryScreen (toddler P2 2026-12-02): the background save
 * (offlinePrefetch) downloads the same term list, and without these marks the
 * screen took its copy for an old one and downloaded all ~1.5 MB again.
 *
 * ⛔ Raise this string whenever the server changes the corpus in a way that
 * keeps the term count (renamed headwords, alias-only edits, achievement moves).
 * Raising it also starts the saved-definitions recheck at once
 * (offlinePrefetch.ts), so rewritten definitions do not wait out the week.
 *
 * 2026-12-05 (Comp A, owner GO): 130 British names added to `also_called` on
 * 110 cards (count unchanged at 30,534; searchable total 35,230) and 11,262
 * body sentences rewritten (R5B wording).
 */
export const CORPUS_CONTENT_REV = '2026-12-05-british-names';
export const corpusRevKey = (table: string) => `corpus_rev:${table}`;

/**
 * The SHOWN total the device copy was last downloaded for (owner 2026-11-27: the
 * header "reflects current count and is not static"). `academy_stats.terms` counts
 * every searchable name, so it moves when "Also called" names are added or removed
 * even though the card count does not. When it moves, the copy is downloaded again
 * and the header, counted from that copy, follows. Remembering the total we last
 * downloaded FOR (not comparing it with our own count) means a phone re-downloads
 * at most once per change, even if its count and the server's ever disagree.
 */
export const corpusShownKey = (table: string) => `corpus_shown_total:${table}`;

/** academy_stats.terms, or null when it cannot be read (offline, RPC error).
 *  Bounded like every read in this file: a first download waits on it beside
 *  the term pages, and a stall reads as "not known" (no mark written). */
export async function readShownTotal(): Promise<number | null> {
  try {
    const { data, error } = await softDeadline<{ data: unknown; error: unknown }>(
      // The Supabase builder is a thenable; the async wrapper adopts it.
      async () => supabase.rpc('get_academy_stats'),
      { data: null, error: 'stalled' },
      'academy stats total',
      PAGE_DEADLINE_MS,
    );
    const row = (Array.isArray(data) ? data[0] : data) as { terms?: unknown } | null;
    const n = row?.terms;
    return !error && typeof n === 'number' && Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}
