/**
 * Put the glossary on the phone in the background, so it is already there.
 *
 * Owner 2026-09-22: "4MB seems small for a phone to carry and really matter…
 * can we not just have it loaded in the background while the user is doing
 * things after logging in? not start and wait until the user 'opens the
 * glossary'?" — correct. The whole corpus is 5.4 MB (1.5 terms + 3.8
 * definitions) across 31,858 rows. That is one photo. Making a member find a
 * button for it was the wrong default.
 *
 * MEMBERS ONLY, matching the ruling that saving the whole glossary is a
 * membership feature. A free reader still keeps whatever they actually read.
 *
 * ⚠️ IT CANNOT TELL WI-FI FROM CELLULAR. Neither expo-network nor netinfo is
 * installed, and adding one is a native dependency — a new build, not an
 * update. So this spends up to 5.4 MB of whatever connection is to hand. That
 * is cheap on wi-fi and not cheap on a ship's satellite link, which is the
 * exact reader this feature is for. Hence the off switch, which is honoured
 * here and offered in Settings. `expo-network` is on the next-build checklist;
 * once it lands, gate this on wi-fi and the caveat disappears.
 *
 * Deliberately unhurried: it waits for the app to settle after launch, works in
 * small pages, and yields between them. Nothing here should ever be the reason
 * a screen stutters.
 */
import {
  OFFLINE_AVAILABLE,
  alignDefinitionTier,
  corpusStats,
  getMeta,
  idsMissingDefinitions,
  idsWithDefinitionsAfter,
  saveDefinitions,
  setMeta,
  saveTerms,
  writesSettled,
} from './offlineCorpus';
import {
  CORPUS_CONTENT_REV,
  corpusRevKey,
  corpusShownKey,
  fetchCorpusTerms,
  fetchDefinitionsFor,
  readShownTotal,
  yieldToUi,
  type CorpusTable,
} from './corpusFetch';
import { autoOfflineEnabled } from './autoOfflinePref';

/** Small enough that a cancelled run has wasted almost nothing. */
const PAGE = 300;
/** 32,000 terms / 300 with headroom; a bound, never the expected count. */
const MAX_PASSES = 140;
/**
 * THE WEEKLY RECHECK (owner 2026-11-10, "Yes, fix it"). A saved definition was
 * only ever filled when missing, never re-read, so a term the academy corrected
 * after a phone saved it kept the old text there for good. There is no
 * "changed at" on the server to ask about, so once a week the saved text is
 * read again, page by page, and replaced. Same pages, same pace, same off
 * switch as the first save; a cancelled run resumes from its cursor.
 */
export const RECHECK_MS = 7 * 24 * 60 * 60 * 1000;
const checkedKey = (table: string) => `defs_checked:${table}`;
const cursorKey = (table: string) => `defs_check_cursor:${table}`;
/** The CORPUS_CONTENT_REV the saved definitions were last rechecked for
 *  (2026-12-05, Comp A's R5B rewrite of 11,262 sentences): a new revision
 *  rechecks at once instead of waiting out RECHECK_MS. `pending:<rev>` = that
 *  recheck has started; a resumed run keeps its cursor. */
const defsRevKey = (table: string) => `defs_rev:${table}`;
/** Let the launch finish before competing with it for the network. */
const SETTLE_MS = 8000;

/**
 * ⛔ A RUN TOKEN, NOT A `running` + `cancelled` PAIR (bug hunt 2026-09-30,
 * pass 2). With the pair, a cancel followed by a restart inside the 8 s settle
 * — the Settings switch flicked off and on, an account switch from one member
 * to another — found `running` still true and returned, and then the old run
 * woke, saw `cancelled` and quit: no save at all for the rest of the session.
 * And `running` was only set AFTER the awaited preference read, so two calls in
 * the same moment both started a download.
 *
 * Every start and every cancel bumps `runId`; a run is live only while its own
 * id is still current, and a new start supersedes a cancelled one at once.
 */
let runId = 0;
let liveRun = 0;

/** Stop the current run (sign-out, the switch going off, the screen taking over). */
export function cancelGlossaryPrefetch(): void {
  runId += 1;
}

export function glossaryPrefetchRunning(): boolean {
  return liveRun !== 0 && liveRun === runId;
}

/**
 * Fill in whatever the device is missing. Safe to call repeatedly — it returns
 * immediately when a run is already in flight, and does nothing once complete.
 */
export async function prefetchGlossary(table: CorpusTable = 'glossary_browse_v'): Promise<void> {
  if (!OFFLINE_AVAILABLE || glossaryPrefetchRunning()) return;
  runId += 1;
  const mine = runId;
  liveRun = mine;
  const cancelled = () => runId !== mine;

  try {
    if (!(await autoOfflineEnabled())) return;
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    if (cancelled()) return;
    // Members only run this, so any teasers a free reader left behind go first
    // — otherwise they count as "saved" and are never replaced.
    await alignDefinitionTier(table, 'member');
    // A cancel during that (sign-out, the switch going off — the align now
    // waits its turn behind any term save) must not go on to page the whole
    // term list (pass 1, 2026-10-01).
    if (cancelled()) return;

    // The term list first — it is what makes the glossary OPEN offline at all.
    // ⛔ "Some terms" is not "the term list" (bug hunt 2026-09-30, pass 3). A
    // term save killed midway (backgrounded and reclaimed, a crash) leaves
    // rows but no completeness marker — loadTerms then reads the store as
    // EMPTY, so the glossary does not open offline at all — and `!stats.terms`
    // skipped the re-save for good. The marker must match the rows.
    // After any term save already running (the screen's download/revalidate):
    // mid-save the marker is gone and this would re-page the list (pass 2).
    await writesSettled();
    if (cancelled()) return;
    const stats = await corpusStats(table);
    const complete = Number(await getMeta(`terms_complete:${table}`));
    if (!stats.terms || complete !== stats.terms) {
      const [terms, shown] = await Promise.all([fetchCorpusTerms(table), readShownTotal()]);
      if (cancelled()) return;
      await saveTerms(table, terms);
      // The same marks the screen writes on a fresh download (toddler P2
      // 2026-12-02): this copy is current by definition. Without them the next
      // Glossary open read it as an old copy and downloaded the list again.
      await setMeta(corpusRevKey(table), CORPUS_CONTENT_REV);
      if (shown != null) await setMeta(corpusShownKey(table), String(shown));
    }

    let downloaded = false;
    for (let pass = 0; pass < MAX_PASSES; pass += 1) {
      if (cancelled()) return;
      const ids = await idsMissingDefinitions(table, PAGE);
      if (!ids.length) break; // complete
      const rows = await fetchDefinitionsFor(table, ids);
      if (cancelled()) return;
      await saveDefinitions(table, rows);
      downloaded = true;
      // A page where nothing was storable means those ids are NULL upstream and
      // will come back every pass — stop rather than spin.
      if (!rows.some((r) => r.definition)) return;
      await yieldToUi();
      await new Promise((r) => setTimeout(r, 250)); // stay out of the way
    }

    // The weekly recheck. A store this run filled from nothing is fresh, so
    // its clock starts now; a store saved before this shipped has no clock and
    // is rechecked at once.
    if (cancelled()) return;
    const last = Number(await getMeta(checkedKey(table))) || 0;
    const defsRev = await getMeta(defsRevKey(table));
    if (downloaded && !last) {
      await setMeta(checkedKey(table), String(Date.now()));
      await setMeta(defsRevKey(table), CORPUS_CONTENT_REV);
      return;
    }
    const revMoved = defsRev !== CORPUS_CONTENT_REV;
    if (!revMoved && Date.now() - last < RECHECK_MS) return;
    // A new content revision rechecks every saved definition from the top,
    // once: a weekly recheck already part-way through started before the
    // server's rewrite, so its cursor is dropped.
    if (revMoved && defsRev !== `pending:${CORPUS_CONTENT_REV}`) {
      await setMeta(cursorKey(table), '');
      await setMeta(defsRevKey(table), `pending:${CORPUS_CONTENT_REV}`);
    }
    let cursor = (await getMeta(cursorKey(table))) ?? '';
    for (let pass = 0; pass < MAX_PASSES; pass += 1) {
      if (cancelled()) return;
      const ids = await idsWithDefinitionsAfter(table, cursor, PAGE);
      if (!ids.length) {
        await setMeta(checkedKey(table), String(Date.now()));
        await setMeta(cursorKey(table), '');
        await setMeta(defsRevKey(table), CORPUS_CONTENT_REV);
        return;
      }
      const rows = await fetchDefinitionsFor(table, ids);
      if (cancelled()) return;
      // Replaces each saved text with the server's current one.
      await saveDefinitions(table, rows);
      cursor = ids[ids.length - 1];
      await setMeta(cursorKey(table), cursor);
      await yieldToUi();
      await new Promise((r) => setTimeout(r, 250)); // stay out of the way
    }
  } catch {
    // Offline, rate-limited, signed out mid-run: keep whatever landed and try
    // again next launch. There is nothing here worth telling the reader about.
  } finally {
    if (liveRun === mine) liveRun = 0;
  }
}
