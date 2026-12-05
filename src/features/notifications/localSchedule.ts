/**
 * LOCAL notification scheduling — the 7 commercial reminder toggles (S11).
 * These are device-scheduled (expo-notifications calendar/date triggers), no
 * server involvement: the frozen notification_preferences table has no columns
 * for them, and none of them need one. The weekly-concept PUSH pipeline lives
 * in push.ts / the on-weekly-concept edge function and is separate.
 *
 * Entry points:
 *  - requestLocalNotifSync(settings)  — debounced; store.ts calls it on every
 *    saveLocalSettings so ANY toggle/day/time edit reschedules (change-gated).
 *  - syncLocalNotificationsFromStorage() — App.tsx calls it at boot and on
 *    foreground: re-arms the "continue where you left off" idle one-shot,
 *    tops up the daily term/definition queue, and runs the new-terms check.
 *
 * Everything routes through push.ts's guarded getNotifications() — on web, or
 * on a dev client built before the native module, every call here no-ops.
 *
 * Expo SDK 57 API: https://docs.expo.dev/versions/v57.0.0/sdk/notifications/
 * (typed triggers via SchedulableTriggerInputTypes; custom `identifier`;
 * WEEKLY weekday is 1 = Sunday … 7 = Saturday.)
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';
import { getNotifications } from './push';
import { dayNameToDow } from './weeklyConcept';
import { curatedEntryForDate, misunderstoodTerms, oddTerms, type CuratedTermEntry } from './curatedTermLists';
import { memberStanding } from '../commercial/memberStanding';
import { registerLocalStoreReset } from '../storage/localStoreRegistry';
import { createLocalStore } from '../storage/localStore';
import { DEFAULT_QUIET, normalizeHHMM, releaseClock, releaseDate, releaseWeekly, type QuietWindow } from './quietHours';
// TYPE-ONLY — store.ts imports this module at runtime (the save funnel), so a
// value import back would be a require cycle. App.tsx loads the settings and
// hands them in.
import type { LocalSettings } from '../settings/store';

/** All identifiers this engine owns start with this — the sync sweep cancels
 *  ONLY these, never a notification scheduled by anything else. */
const ID_PREFIX = 'ape.notif.';
const CHANNEL_ID = 'reminders';

/* ------------------------------------------------------------ quiet hours */

/**
 * This device's copy of the account's QUIET HOURS (owner 2026-10-04; the
 * server row, community_notify_prefs, is the truth). The server holds member
 * alerts and the weekly concept inside the window but cannot reach these
 * LOCAL reminders, and this scheduler must decide without a network
 * round-trip — so every successful read or save of the server row is
 * mirrored here (communityPush.ts → rememberQuietWindow) and each rebuild
 * moves a reminder that would fire inside the window to its end.
 *
 * Nothing mirrored yet (an account that never opened Settings, or before the
 * first read lands) = the server's own default, ON 22:00–07:00. Unreadable =
 * the default too: the scheduler still has to book something, and the
 * default is what the server holds for anyone who never chose.
 *
 * Kept in THIS module (not a store file of its own): this module is on the
 * app-start path, and the start graph has a module budget
 * (perfStartTrim_20261004).
 */
const quietStore = createLocalStore<QuietWindow | null>({
  key: 'ape:notif:quietHours',
  empty: () => null,
  parse: (p) => {
    const r = (p && typeof p === 'object' ? p : null) as Record<string, unknown> | null;
    const start = normalizeHHMM(r?.start);
    const end = normalizeHHMM(r?.end);
    if (!r || typeof r.enabled !== 'boolean' || !start || !end) throw new Error('quiet hours: damaged');
    return { enabled: r.enabled, start, end };
  },
  serialize: (v) => (v ? JSON.stringify(v) : null),
});

/** The window a rebuild applies (see above for the fallbacks). */
export async function readQuietWindow(): Promise<QuietWindow> {
  await quietStore.hydrate();
  if (quietStore.isUnreadable()) return DEFAULT_QUIET;
  return quietStore.get() ?? DEFAULT_QUIET;
}

/** A cheap synchronous key for the change-gate. */
export function quietWindowKey(): string {
  const w = quietStore.get();
  return w ? `${w.enabled ? 1 : 0}${w.start}${w.end}` : 'default';
}

/**
 * Adopt what the SERVER now holds. True when the stored copy changed (the
 * caller then re-books the reminders: resyncLocalNotifications); false when
 * it was already the same, or the device refused the write (the shared
 * notice tells the user).
 */
export async function rememberQuietWindow(w: QuietWindow): Promise<boolean> {
  await quietStore.hydrate();
  const cur = quietStore.get();
  if (!quietStore.isUnreadable() && cur && cur.enabled === w.enabled && cur.start === w.start && cur.end === w.end) return false;
  return quietStore.set({ enabled: w.enabled, start: w.start, end: w.end });
}

/**
 * Device mirror of the server's `push_enabled` (owner-approved 2026-08-30).
 *
 * The 7 reminders are LOCAL notifications, so they never consulted
 * push_enabled — a user could switch "Push notifications" off, believe they
 * had silenced the app, and keep getting all seven. The row now means what it
 * says: it is the master switch for everything this device sends. Mirrored
 * locally because the scheduler must decide without a network round-trip.
 * Defaults ON so a device that has never toggled it behaves as before.
 */
const K_PHONE_MASTER = 'ape:notif:phoneEnabled';

export async function phoneNotificationsEnabled(): Promise<boolean> {
  return (await readPhoneMaster()) ?? true;
}

/** The master switch, or null when the READ failed (wave 2, 2026-10-02): the
 *  scheduler must not mistake "could not read" for "on" and re-book reminders
 *  the user silenced. */
async function readPhoneMaster(): Promise<boolean | null> {
  try {
    return (await AsyncStorage.getItem(K_PHONE_MASTER)) !== '0';
  } catch {
    return null;
  }
}

/**
 * The settings record could not be read (store.ts sets this; wave 2,
 * 2026-10-02). The settings the scheduler would be handed are then a stand-in
 * (the defaults, all reminders off), and a rebuild from them cancels every
 * reminder the user switched on. While it is set, a sync leaves the device
 * schedule exactly as it is.
 */
let settingsUnreadable = false;
export function setLocalSettingsUnreadable(v: boolean): void {
  settingsUnreadable = v;
}

/**
 * Called by Settings whenever the master switch is read or changed.
 *
 * Takes the settings as an ARGUMENT rather than importing the store: this
 * module is imported BY the store (the save funnel), so reaching back for it —
 * even via a dynamic import — puts a cycle in the boot path for no benefit.
 * The caller already holds the settings.
 */
export async function setPhoneNotificationsEnabled(on: boolean, s?: LocalSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(K_PHONE_MASTER, on ? '1' : '0');
  } catch {
    /* best effort */
  }
  // Re-run the scheduler so the change takes effect immediately: off cancels
  // everything, on re-books whatever the user has switched on.
  if (s) {
    lastSlice = ''; // force through the change-gate
    await syncLocalNotifications(s).catch(() => {}); // Settings calls this with `void`
  }
}

/** The next 1st-of-the-month at the given local time — today IS eligible if
 *  it is the 1st and the time has not passed yet (owner 2026-09-01: the
 *  new-terms tally goes out monthly, on the 1st). */
function nextFirstOfMonth(hour: number, minute: number): Date {
  const now = new Date();
  const cand = new Date(now.getFullYear(), now.getMonth(), 1, hour, minute, 0, 0);
  if (cand.getTime() > Date.now()) return cand;
  return new Date(now.getFullYear(), now.getMonth() + 1, 1, hour, minute, 0, 0);
}

const K_TERM_COUNT = 'ape:notif:lastTermCount';
const K_TERM_BATCH = 'ape:notif:termBatch';
const K_PENDING_NEW_TERMS = 'ape:notif:pendingNewTerms';

const TERM_BATCH_TTL_MS = 12 * 60 * 60 * 1000;
/** ⛔ Equal to CORPUS_CONTENT_REV (glossary/corpusFetch.ts; a test keeps them
 *  equal). A saved batch from another revision is fetched again, so a server
 *  rewrite of definitions (Comp A 2026-12-05, R5B) never waits out the 12 h.
 *  Kept as a copy so this module does not pull the glossary fetcher in. */
export const TERM_BATCH_REV = '2026-12-05-british-names';
/** Foreground re-syncs this close together are skipped (the only thing that
 *  would change is the idle one-shot, whose threshold is measured in days). */
const FOREGROUND_THROTTLE_MS = 5 * 60 * 1000;

type TermRow = { term: string; definition: string; plain_english: string | null };

/* ------------------------------------------------------------------ utils */

function hhmm(raw: string | undefined, fallback: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw ?? '') ?? /^(\d{1,2}):(\d{2})$/.exec(fallback)!;
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

/** Next future Date matching day-of-week (0=Sunday) at hour:minute local. */
function nextOccurrence(dow: number, hour: number, minute: number, from = new Date()): Date {
  const d = new Date(from);
  d.setHours(hour, minute, 0, 0);
  while (d.getDay() !== dow || d.getTime() <= from.getTime()) {
    d.setDate(d.getDate() + 1);
    d.setHours(hour, minute, 0, 0);
  }
  return d;
}

function truncate(s: string, max = 178): string {
  const clean = (s ?? '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------- daily term/definition content */

/** Random slice of the glossary (server-backed, 3,300+ rows) cached 12 h so a
 *  foreground sync doesn't hit the network every time. Fails soft to null —
 *  callers fall back to generic copy (signed-out users, offline, RLS). */
async function getTermBatch(): Promise<TermRow[] | null> {
  try {
    const raw = await AsyncStorage.getItem(K_TERM_BATCH);
    if (raw) {
      const cached = JSON.parse(raw) as { at: number; rev?: string; items: TermRow[] };
      if (cached.rev === TERM_BATCH_REV && Date.now() - cached.at < TERM_BATCH_TTL_MS && cached.items?.length >= 14) {
        return cached.items;
      }
    }
  } catch {
    /* fall through to refetch */
  }
  try {
    const { data: cnt } = await supabase.rpc('get_glossary_term_count');
    const total = Number(cnt);
    if (!Number.isFinite(total) || total < 1) return null;
    const off = Math.max(0, Math.floor(Math.random() * Math.max(1, total - 40)));
    // ⚠️ `glossary_study_v`, not `glossary` (2026-09-13). The glossary gateway
    // revokes the client's SELECT on the base table; this view keeps the same
    // columns for signed-in callers. Its inner join repeats a term once per
    // topic, which is harmless for a random sample — the shuffle below picks 14
    // out of 40 and duplicates just make a repeat marginally more likely.
    const { data, error } = await supabase
      .from('glossary_study_v')
      .select('term, definition, plain_english')
      .range(off, off + 39);
    if (error || !data?.length) return null;
    const items = shuffle(data as TermRow[]).slice(0, 14);
    await AsyncStorage.setItem(K_TERM_BATCH, JSON.stringify({ at: Date.now(), rev: TERM_BATCH_REV, items }));
    return items;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------- sync */

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSlice = '';
let lastFullSyncAt = 0;
let syncing = false;
/**
 * Settings handed to a sync that arrived while another was running (evening
 * hunt 1, 2026-10-02). They used to be DROPPED by the `syncing` early return:
 * opening Settings starts a forced full sync (it reads the term count and the
 * glossary batch over the network), and a reminder switched OFF while that ran
 * was never cancelled — it kept firing until a foreground sync at least five
 * minutes later. The newest wins; it runs as soon as the current sync ends.
 */
let rerunWith: LocalSettings | null = null;

/** The settings that affect scheduling — used to skip no-op resyncs. */
function notifSlice(s: LocalSettings): string {
  return JSON.stringify([
    memberStanding(),
    s.notifyDailyStudy,
    s.notifyContinue,
    s.continueDays,
    s.notifyNewTerms,
    s.dailyTerms,
    s.notifyDailyDefinition,
    s.notifyWeeklySummary,
    s.notifyCertProgress,
    s.notifyMisunderstood,
    s.notifyOddTerm,
    s.notifyFreq,
    s.notifyTime,
    quietWindowKey(),
  ]);
}

/**
 * The newest settings this engine was handed, so a QUIET HOURS change (made
 * in Settings → MESSAGES & REQUESTS, saved on the server, mirrored in
 * quietStore above) can re-book the reminders without the caller holding the
 * settings. Dropped on the account wipe: the next account hands its own.
 */
let lastHanded: LocalSettings | null = null;
export function forgetHandedSettings(): void {
  lastHanded = null;
}
registerLocalStoreReset(forgetHandedSettings);

/** Re-book every reminder with the newest settings (the quiet-hours window
 *  changed). Nothing to do before any settings were handed in. */
export function resyncLocalNotifications(): void {
  if (!lastHanded) return;
  lastSlice = ''; // a rebuild, through the change-gate
  requestLocalNotifSync(lastHanded);
}

/** Debounced, change-gated — safe to call on EVERY settings save. */
export function requestLocalNotifSync(s: LocalSettings): void {
  lastHanded = s;
  const slice = notifSlice(s);
  if (slice === lastSlice) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    // Every reminder is booked before the one write that can still refuse
    // (the new-terms record); its refusal is not an unhandled rejection.
    void syncLocalNotifications(s).catch(() => {});
  }, 1200);
}

/** Boot / foreground entry: caller supplies the loaded settings; throttled. */
export async function syncLocalNotificationsThrottled(s: LocalSettings): Promise<void> {
  if (Date.now() - lastFullSyncAt < FOREGROUND_THROTTLE_MS) return;
  await syncLocalNotifications(s);
}

export async function syncLocalNotifications(s: LocalSettings): Promise<void> {
  lastHanded = s;
  const N = getNotifications();
  if (!N) return;
  if (syncing) {
    // A sync is a full rebuild — overlapping runs double-book. Run this one
    // after it instead of losing it (see rerunWith).
    rerunWith = s;
    return;
  }
  // Read failed upstream: the settings are a stand-in — touch nothing.
  if (settingsUnreadable) return;
  syncing = true;
  try {
    // The master switch gates EVERYTHING this device schedules. Off => the
    // sweep below cancels what exists and nothing is re-booked. A READ that
    // failed is neither: leave the schedule as it is and try again next sync.
    const phoneOn = await readPhoneMaster();
    if (phoneOn == null) return;
    // QUIET HOURS (owner 2026-10-04): the server holds member alerts and the
    // weekly concept inside the member's window; these LOCAL reminders it
    // cannot reach, so every one that would fire inside the window is moved
    // to the window's end here (quietHours.ts). Read before the slice so the
    // change-gate records the window this rebuild used.
    const quiet = await readQuietWindow();
    lastSlice = notifSlice(s);
    lastFullSyncAt = Date.now();
    // MEMBERS ONLY (owner 2026-09-01): a definite non-member books nothing —
    // the sweep above the gate cancels whatever exists. 'unknown' (cold boot
    // racing the entitlement fetch) leaves a member's books alone; the
    // provider re-syncs the moment standing resolves.
    const memberOk = memberStanding() !== 'nonmember';
    const anyOn =
      phoneOn &&
      memberOk &&
      (s.notifyDailyStudy ||
        s.notifyContinue ||
        s.notifyNewTerms ||
        s.dailyTerms ||
        s.notifyDailyDefinition ||
        s.notifyWeeklySummary ||
        s.notifyCertProgress ||
        s.notifyMisunderstood ||
        s.notifyOddTerm);

    // Sweep our own identifiers first — sync is a full idempotent rebuild.
    const existing = await N.getAllScheduledNotificationsAsync();
    await Promise.all(
      existing
        .filter((r) => r.identifier?.startsWith(ID_PREFIX))
        .map((r) => N.cancelScheduledNotificationAsync(r.identifier)),
    );
    if (!anyOn) return;

    // Android 8+: every notification needs a channel. Android 13+ also gates
    // LOCAL notifications behind the runtime permission, so ask on both OSes.
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Study reminders',
        importance: N.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#ffc64d',
      });
    }
    const perm = await N.getPermissionsAsync();
    let status = perm.status;
    if (status !== 'granted') {
      status = (await N.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') {
      console.warn('[notif] permission not granted — local reminders stay off');
      return;
    }

    const T = N.SchedulableTriggerInputTypes;
    /** The new-terms bookkeeping write, run once everything is booked. */
    let afterBooking: (() => Promise<void>) | null = null;
    const jobs: Promise<string>[] = [];
    const scheduled: string[] = [];
    const add = (id: string, content: Parameters<typeof N.scheduleNotificationAsync>[0]['content'], trigger: Parameters<typeof N.scheduleNotificationAsync>[0]['trigger']) => {
      scheduled.push(id.slice(ID_PREFIX.length));
      jobs.push(
        N.scheduleNotificationAsync({ identifier: id, content, trigger }).catch((e) => {
          console.warn(`[notif] schedule failed for ${id}:`, e);
          return '';
        }),
      );
    };

    // 1 · Daily study reminder — repeating daily at the chosen time.
    if (s.notifyDailyStudy) {
      const at = hhmm(s.notifyTime.notifyDailyStudy, '08:00');
      const { hour, minute } = releaseClock(at.hour, at.minute, quiet);
      add(
        `${ID_PREFIX}dailyStudy`,
        {
          title: 'Study time',
          body: 'Your daily study session is waiting.',
          data: { type: 'local' },
        },
        { type: T.DAILY, hour, minute, channelId: CHANNEL_ID },
      );
    }

    // 2 · Continue where you left off — a one-shot N days out, re-armed on
    // every boot/foreground sync, so it only ever fires after true idleness.
    if (s.notifyContinue) {
      const days = Math.max(1, Math.round(s.continueDays || 3));
      // N days from now lands at this moment's clock time; inside quiet hours
      // it is booked for the window's end instead.
      const due = new Date(Date.now() + days * 86400 * 1000);
      const held = releaseDate(due, quiet);
      add(
        `${ID_PREFIX}continue`,
        {
          title: 'Pick up where you left off',
          body: `It has been ${days} day${days === 1 ? '' : 's'} — your progress is saved right where you stopped.`,
          data: { type: 'local' },
        },
        held === due
          ? { type: T.TIME_INTERVAL, seconds: days * 86400, repeats: false, channelId: CHANNEL_ID }
          : { type: T.DATE, date: held, channelId: CHANNEL_ID },
      );
    }

    // 3 · New term additions — detection happens HERE (at sync, while the app
    // is open): compare the server term count to the last seen count; a rise
    // schedules a one-shot for the 1ST OF THE MONTH at the user's chosen time
    // (owner 2026-09-01 — monthly cadence, was a chosen day of week). Rises
    // detected across the month ACCUMULATE into the same 1st-of-month shot.
    // The pending one-shot is persisted so the sweep above can re-book it
    // until it fires.
    if (s.notifyNewTerms) {
      const { hour, minute } = hhmm(s.notifyTime.notifyNewTerms, '09:00');
      let pending: { n: number; fireAt: number } | null = null;
      // A READ that failed is not "nothing pending" (wave 2, 2026-10-02): it
      // used to fall through to the removeItem below and delete the pending
      // shot, or rewrite it with only this sync's rise. Unreadable = leave the
      // record and the stored count alone; the next sync counts the rise.
      let pendingReadFailed = false;
      let pendingRaw: string | null = null;
      try {
        pendingRaw = await AsyncStorage.getItem(K_PENDING_NEW_TERMS);
      } catch {
        pendingReadFailed = true;
      }
      try {
        if (pendingRaw) pending = JSON.parse(pendingRaw);
        if (pending && pending.fireAt <= Date.now()) pending = null; // already fired
      } catch {
        pending = null; // garbled: nothing usable to keep
      }
      // The seen-count is advanced only AFTER the pending record is persisted
      // (final round D, 2026-10-03). Advanced here, a refused pending write
      // below lost the rise for good: the count already said "seen".
      let seenCount: number | null = null;
      let countReadFailed = false;
      if (!pendingReadFailed) try {
        const { data: cnt } = await supabase.rpc('get_glossary_term_count');
        const count = Number(cnt);
        if (Number.isFinite(count) && count > 0) {
          const stored = Number(await AsyncStorage.getItem(K_TERM_COUNT));
          if (Number.isFinite(stored) && stored > 0 && count > stored) {
            const n = (pending?.n ?? 0) + (count - stored);
            pending = { n, fireAt: releaseDate(nextFirstOfMonth(hour, minute), quiet).getTime() };
          }
          seenCount = count;
        }
      } catch {
        /* offline — keep any pending as-is, and the stored count with it */
        countReadFailed = true;
      }
      // The record is written AFTER every reminder is booked (hunt 6,
      // 2026-10-03): written here, a refused write threw out of the run with
      // the sweep above already done — term of the day, the curated terms and
      // both weekly reminders were cancelled and never re-booked, and the
      // change-gate then skipped every retry with the same settings.
      // A refused count write stays a cache miss, as before: the next sync
      // counts the rise again.
      const advanceSeenCount = async () => {
        if (seenCount === null || countReadFailed) return;
        try {
          await AsyncStorage.setItem(K_TERM_COUNT, String(seenCount));
        } catch {
          /* cache only — recounted next sync */
        }
      };
      if (pendingReadFailed) {
        // see above — nothing written, nothing deleted
      } else if (pending) {
        const record = JSON.stringify(pending);
        afterBooking = async () => {
          await AsyncStorage.setItem(K_PENDING_NEW_TERMS, record);
          await advanceSeenCount();
        };
        add(
          `${ID_PREFIX}newTerms`,
          {
            title: 'New glossary terms',
            body: `${pending.n} new term${pending.n === 1 ? ' was' : 's were'} added to the glossary.`,
            data: { type: 'local', dest: 'glossary' },
          },
          { type: T.DATE, date: releaseDate(new Date(pending.fireAt), quiet), channelId: CHANNEL_ID },
        );
      } else {
        afterBooking = async () => {
          await AsyncStorage.removeItem(K_PENDING_NEW_TERMS);
          await advanceSeenCount();
        };
      }
    }

    // 4+5 · Daily audio terms / definitions — the next 7 days are booked as
    // individual DATE triggers, each carrying a different real glossary entry
    // (content must be fixed at schedule time; the queue is topped up on every
    // boot/foreground sync). Falls back to generic copy with no server reach.
    if (s.dailyTerms || s.notifyDailyDefinition) {
      const batch = await getTermBatch();
      const termDays = (key: 'dailyTerms' | 'notifyDailyDefinition', offset: number) => {
        const { hour, minute } = hhmm(s.notifyTime[key], '08:00');
        const first = new Date();
        first.setHours(hour, minute, 0, 0);
        if (first.getTime() <= Date.now()) first.setDate(first.getDate() + 1);
        return Array.from({ length: 7 }, (_, i) => {
          const d = new Date(first);
          d.setDate(d.getDate() + i);
          return { d: releaseDate(d, quiet), row: batch ? batch[(i + offset) % batch.length] : null };
        });
      };
      if (s.dailyTerms) {
        for (const [i, { d, row }] of termDays('dailyTerms', 0).entries()) {
          add(
            `${ID_PREFIX}dailyTerm.${i}`,
            row
              ? {
                  title: `Term of the day: ${row.term}`,
                  body: truncate(row.plain_english || row.definition),
                  data: { type: 'local', dest: 'glossary' },
                }
              : {
                  title: 'Term of the day',
                  body: 'Today’s audio term is waiting in the glossary.',
                  data: { type: 'local', dest: 'glossary' },
                },
            { type: T.DATE, date: d, channelId: CHANNEL_ID },
          );
        }
      }
      if (s.notifyDailyDefinition) {
        // offset 7 → a DIFFERENT slice of the batch than the term-of-the-day,
        // so the definition never spoils that morning's term (or vice versa).
        for (const [i, { d, row }] of termDays('notifyDailyDefinition', 7).entries()) {
          add(
            `${ID_PREFIX}dailyDef.${i}`,
            row
              ? {
                  title: 'Guess the term',
                  body: truncate(row.definition),
                  data: { type: 'local', dest: 'glossary', answer: row.term },
                }
              : {
                  title: 'Guess the term',
                  body: 'Today’s definition is waiting — can you name the term?',
                  data: { type: 'local', dest: 'glossary' },
                },
            { type: T.DATE, date: d, channelId: CHANNEL_ID },
          );
        }
      }
    }

    // 8+9 · Curated daily buckets (owner 2026-09-01): misunderstood + odd
    // terms. Content is BUNDLED (curatedTermLists.ts) so this is fully offline
    // and deterministic — the entry for a date is date-keyed (localDayIndex %
    // list length), identical on every device and across reinstalls, ~3 years
    // before a repeat at the target list size. Booked 7 days ahead as DATE
    // triggers like the term/definition pair; a still-empty list books nothing
    // (the Settings row is hidden then too).
    const bookCurated = (
      on: boolean,
      key: 'notifyMisunderstood' | 'notifyOddTerm',
      // A loader, not the list: the ~225 KB bucket is read only when it is ON
      // (perf decision B, 2026-10-04 — curatedTermLists.ts).
      loadList: () => readonly CuratedTermEntry[],
      idPart: string,
      title: (e: CuratedTermEntry) => string,
    ) => {
      if (!on) return;
      const list = loadList();
      if (list.length === 0) return;
      const { hour, minute } = hhmm(s.notifyTime[key], key === 'notifyMisunderstood' ? '12:00' : '17:00');
      const first = new Date();
      first.setHours(hour, minute, 0, 0);
      if (first.getTime() <= Date.now()) first.setDate(first.getDate() + 1);
      for (let i = 0; i < 7; i++) {
        const d = new Date(first);
        d.setDate(d.getDate() + i);
        const e = curatedEntryForDate(list, d);
        if (!e) break;
        add(
          `${ID_PREFIX}${idPart}.${i}`,
          { title: title(e), body: e.body, data: { type: 'local', dest: 'glossary', term: e.term } },
          { type: T.DATE, date: releaseDate(d, quiet), channelId: CHANNEL_ID },
        );
      }
    };
    // NEW COPY (owner review): the two title shapes.
    bookCurated(s.notifyMisunderstood, 'notifyMisunderstood', misunderstoodTerms, 'misTerm', (e) => `Often misunderstood: ${e.term}`);
    bookCurated(s.notifyOddTerm, 'notifyOddTerm', oddTerms, 'oddTerm', (e) => `Odd term: ${e.term}`);

    // 6 · Weekly learning summary — repeating weekly (weekday 1 = Sunday).
    if (s.notifyWeeklySummary) {
      const at = hhmm(s.notifyTime.notifyWeeklySummary, '09:00');
      const { weekday, hour, minute } = releaseWeekly(dayNameToDow(s.notifyFreq.notifyWeeklySummary ?? 'Monday') + 1, at.hour, at.minute, quiet);
      add(
        `${ID_PREFIX}weeklySummary`,
        {
          title: 'Your weekly recap',
          body: 'See what you covered this week and where to pick up next.',
          data: { type: 'local' },
        },
        {
          type: T.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      );
    }

    // 7 · Weekly certificate progress — repeating weekly.
    if (s.notifyCertProgress) {
      const at = hhmm(s.notifyTime.notifyCertProgress, '09:00');
      const { weekday, hour, minute } = releaseWeekly(dayNameToDow(s.notifyFreq.notifyCertProgress ?? 'Monday') + 1, at.hour, at.minute, quiet);
      add(
        `${ID_PREFIX}certProgress`,
        {
          title: 'Certificate check-in',
          body: 'What you finished, what is next, and how far you have to go.',
          data: { type: 'local', dest: 'awards' },
        },
        {
          type: T.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      );
    }

    await Promise.all(jobs);
    console.log(`[notif] scheduled: ${scheduled.join(', ') || '(none)'}`);
    if (afterBooking) await afterBooking();
  } finally {
    syncing = false;
    const next = rerunWith;
    rerunWith = null;
    if (next) {
      lastSlice = ''; // a rebuild, through the change-gate
      void syncLocalNotifications(next).catch(() => {});
    }
  }
}
