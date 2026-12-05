/**
 * "Sound goes on on purpose" — the ONE-TIME teaching popup shown the first
 * time ever a person reaches the "Enable audio output" hold (owner
 * 2026-12-05, on the Pixel, Compression lab: "the first time the user ever
 * see this turning on audio prompt, i want there to be a 1st x only (1x only)
 * pop up that talks about how professionals take audio seriously … have the
 * user read, then acknowledge with an 'I understand' button").
 *
 * It sits in AudioOutputGate between the per-session steps: … → PROCEED →
 * THIS (first time ever only) → I UNDERSTAND → the 5-second hold. It is a
 * teaching card, not a consent record: the Sound Safety Warning (soundSafetyAck)
 * stays the record and is untouched.
 *
 * KEY `ape:intro:audioOnPurpose`, in the `ape:intro:*` family on purpose, so it
 * is a device-level "seen" flag like every other first-open intro:
 *   • it SURVIVES both wipes — an account switch and the guest wipe
 *     (isOnboardingFlag in clearLocalAccountData.ts keeps `ape:intro:*`; owner
 *     ruling 2026-10-04, intro flags "are not work"). Nothing is added to
 *     GUEST_KEEP: the intro family is already kept by name;
 *   • Settings → "Reset onboarding hints" (resetScreenIntros) removes it and,
 *     through onScreenIntrosReset, drops this store's memory, so it shows once
 *     more after a reset.
 *
 * A FAILED READ NEVER BLOCKS SOUND AND NEVER LOOPS (createLocalStore, D47):
 * if the flag cannot be read (UNREADABLE) or the read has not landed within
 * READ_WAIT_MS, the popup is skipped for this request and the hold shows as
 * before; nothing is written over the stored copy. A person whose phone cannot
 * read the flag may miss the card; nobody is ever stuck behind it. Only
 * I UNDERSTAND writes. If that write is refused the shared save notice says so
 * (createLocalStore's default) and the card shows again next time.
 */
import { createLocalStore, type LocalReadState } from '../storage/localStore';
import { onScreenIntrosReset } from '../intro/screenIntros';

export const AUDIO_ON_PURPOSE_KEY = 'ape:intro:audioOnPurpose';

/** How long a request waits for the flag before it skips the card. This
 *  module is loaded on the first PROCEED only (AudioOutputGate: the app-start
 *  graph is capped), so the read starts then; a device read takes
 *  milliseconds, and this wait is the ceiling for a stalled one. */
export const READ_WAIT_MS = 1500;

/** The words on the card (draft 2026-12-05; the owner may reword it). */
export const AUDIO_ON_PURPOSE_TITLE = 'Professionals take sound seriously';
export const AUDIO_ON_PURPOSE_PARAGRAPHS: readonly string[] = [
  'Audio professionals treat sound with care. They turn sound on only when they are sure everything is safe and set: the right level, the right speakers or headphones, and the right moment.',
  'At a live show or a recording session, one sound at the wrong time can ruin the performance or the take, and that mistake can cost a lot of money.',
  // Last sentence in the OWNER'S WORDS (2026-12-05, locked): change nothing in it.
  'This app is designed to teach and repeat that practice. Sound always starts off, and you turn it on yourself purposefully every time.',
];
export const AUDIO_ON_PURPOSE_BUTTON = 'I UNDERSTAND';

/** The whole card as one string (report, tests). */
export function audioOnPurposeFullText(): string {
  return [AUDIO_ON_PURPOSE_TITLE, ...AUDIO_ON_PURPOSE_PARAGRAPHS, AUDIO_ON_PURPOSE_BUTTON].join('\n\n');
}

/** Stored as `true` once acknowledged. Anything else is set aside as damaged. */
export function parseAudioOnPurposeSeen(parsed: unknown): boolean {
  if (typeof parsed !== 'boolean') throw new Error('audioOnPurpose: not a boolean');
  return parsed;
}

const store = createLocalStore<boolean>({
  key: AUDIO_ON_PURPOSE_KEY,
  empty: () => false,
  parse: parseAudioOnPurposeSeen,
  // Nothing seen = nothing stored.
  serialize: (v) => (v ? 'true' : null),
});

onScreenIntrosReset(() => store.reset());

/** Pure: is the card owed, from the store's read state and value? Only a
 *  flag READ as "not seen" shows it; loading or unreadable skip it. */
export function audioOnPurposeOwedOf(state: LocalReadState, seen: boolean): boolean {
  return state === 'read' && !seen;
}

/** Start the read ahead of a request (tests, the dev index). */
export function loadAudioOnPurposeSeen(): Promise<void> {
  return store.hydrate();
}

/** Should this request show the card first? Waits up to `waitMs` for the
 *  read; a stalled or failed read answers false (see the file note). */
export async function isAudioOnPurposeOwed(waitMs: number = READ_WAIT_MS): Promise<boolean> {
  if (!store.isHydrated()) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    await Promise.race([
      store.hydrate(),
      new Promise<void>((res) => {
        timer = setTimeout(res, waitMs);
      }),
    ]);
    if (timer) clearTimeout(timer);
  }
  const state: LocalReadState = store.isHydrated() ? 'read' : store.isUnreadable() ? 'unreadable' : 'loading';
  return audioOnPurposeOwedOf(state, store.get());
}

/** I UNDERSTAND: never shown again on this device. True only when written. */
export function markAudioOnPurposeSeen(): Promise<boolean> {
  return store.set(true);
}
