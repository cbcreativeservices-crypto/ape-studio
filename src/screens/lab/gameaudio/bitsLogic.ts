/**
 * bitsLogic — the PURE half of the Game Audio lab's well furniture (bits.tsx
 * draws what this decides): how one line of the activity log is worded, how
 * its time is printed, and what an empty log says. No React, so each rule is
 * proven in test/gameAudioScene.test.ts.
 */
import { GA_LOG_KIND_WORD, type GaLogKind } from './model/gaModel.ts';

/** The word in a log line's first column: what KIND of line it is (the
 *  model's own table, so the log, the trays and the strips agree). */
export const GA_KIND_WORD = GA_LOG_KIND_WORD;

const UNHEARD = '(not heard: sound is off)';
const esc = (w: string): string => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One log line as it is shown: the kind as ONE clean label, and the text
 *  with that same word taken out, whichever side it came from (audit 2,
 *  L-02 / W1 F16: rows read "START  START Door…", "STATE  STATE mood…",
 *  "MUSIC  music: STOP", "REFUSED  Crate impact REFUSED: …").
 *
 *   - the text opens with the kind word ("START …", "music: …") → dropped
 *   - the kind word stands before a colon inside the text ("… REFUSED: …")
 *     → dropped; the colon stays
 *   - "(not heard: sound is off)" moves to the END of a START line, so the
 *     line opens with what started
 *
 *  Nothing else is touched: "TRIGGER foot contact" keeps its word under GAME
 *  (TRIGGER is the lab's own term, not the column's word). */
export function gaLogRow(kind: GaLogKind, text: string): { word: string; text: string } {
  const word = GA_KIND_WORD[kind];
  let t = text.trim();
  const w = esc(word);
  const lead = new RegExp(`^${w}(?::\\s*|\\s+|$)`, 'i');
  if (lead.test(t)) t = t.replace(lead, '');
  else t = t.replace(new RegExp(`\\s+${w}(?=:)`), '');
  if (t.startsWith(UNHEARD)) t = `${t.slice(UNHEARD.length).trim()} ${UNHEARD}`;
  // a line that was ONLY its kind word ("music: STOP" under STOP…) keeps it
  return { word, text: t.length ? t : text.trim() };
}

/** What a screen reader says for one line. */
export function gaLogSpoken(kind: GaLogKind, text: string): string {
  const r = gaLogRow(kind, text);
  return `${r.word}: ${r.text}`;
}

/** The time column: scene seconds, always ONE line in its cell. Up to
 *  9999.9 s it shows a tenth of a second; beyond that, whole seconds
 *  (audit 2, W1 F06: "1000.0s" wrapped in a 40 pt cell). At most 7
 *  characters, which is what the cell is sized for. */
export function gaLogTime(t: number): string {
  const s = Number.isFinite(t) && t > 0 ? t : 0;
  return s < 9999.95 ? `${s.toFixed(1)}s` : `${Math.round(s)}s`;
}

const orList = (words: string[]): string => (words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`);

/** What an EMPTY log says. A page may show only some kinds of line; then
 *  "nothing has happened" would be false while sounds are playing (audit 2,
 *  W2-22), so the log says which kinds it shows and that none of those has
 *  happened yet.
 *    only   the kinds this log shows (undefined = every kind)
 *    total  how many lines of ANY kind the scene's log holds */
export function gaLogEmpty(only: readonly GaLogKind[] | undefined, total: number): string {
  if (!only || !only.length) return 'Nothing has happened yet. Use the controls at the bottom.';
  const kinds = orList(only.map((k) => GA_KIND_WORD[k]));
  if (total > 0) return `No ${kinds} line yet. This log shows only ${only.length === 1 ? 'that kind' : 'those kinds'} of line; other things have happened.`;
  return `Nothing has happened yet. This log shows only ${kinds} lines.`;
}

/** ONE ACTION A LINE (beginner waves 2026-11-15, GA-04; owner 2026-11-15:
 *  "build waves 1 thru 3"). A step that asked for three or four actions in
 *  one sentence lost the beginner after the first ("Move SPEED 2 only. In
 *  GENERATORS, switch … Then choose … Last, start the fault …"). Such a
 *  step is now a short list, one action per part, lettered a, b, c in the
 *  order they are done. The letter is the part's mark; the words are the
 *  page's own. */
export const gaPartLetter = (i: number): string => String.fromCharCode(97 + Math.max(0, Math.min(25, Math.floor(i))));
/** What a screen reader says for a lettered list of parts. */
export const gaPartsSpoken = (parts: readonly string[]): string => parts.map((t, i) => `${gaPartLetter(i)}: ${t}`).join(' ');

/** ONE LOG, WITH A FILTER (GA-17, the capstone). A page that needs two views
 *  of the same log shows ONE log with a choice of view at its head, not two
 *  log boxes. `only` undefined = every kind of line. */
export type GaLogView = { id: string; label: string; only?: readonly GaLogKind[] };
/** The view in force: the chosen one when it exists, else the first. */
export const gaLogViewOf = (views: readonly GaLogView[], id: string | null | undefined): GaLogView | undefined => views.find((v) => v.id === id) ?? views[0];

/** The hints a TROUBLESHOOT card may give NOW (bug test 2026-11-13,
 *  B-S1-03: SHOW A HINT gave the cause while the fault was still unnamed).
 *  Before the learner has met the symptom (`seen` false) the only hint is
 *  "first make the problem happen", in the page's own words when it gives
 *  them (`before`); the page's cause hints come only after the symptom.
 *  `shownBefore` / `shownAfter` are how many of each list have been asked
 *  for: a hint asked for before the symptom never reveals a cause hint later. */
export const GA_FAULT_FIRST_HINT = 'First make the problem happen: do what the report above says, then watch the readouts and the newest lines of the log.';
export function gaFaultHints(hints: readonly string[], seen: boolean, before: string | undefined, shownBefore: number, shownAfter: number): { shown: string[]; more: boolean } {
  const list = seen ? hints : [before ?? GA_FAULT_FIRST_HINT];
  const n = seen ? shownAfter : shownBefore;
  return { shown: list.slice(0, n), more: n < list.length };
}

/* ── phase 2 of the lab fix round (2026-11-14): the shared frame, filled in ─ */

/** The frame's "Sound off?" line (rack/silentPath), in this lab's words. It
 *  is true of every page: goals are judged from what the scene did, and the
 *  log prints "(not heard: sound is off)" on each START. */
export const GA_SOUND_OFF_LINE = 'Sound off? You can still do every step. The activity log and the rings show what you would hear.';

/** First-visit captions for the readouts under the scene (rack `BezelItem.
 *  caption`): one to three plain words for what the cell MEANS, by the
 *  cell's own key. The frame allows 14 characters; this lab keeps to 12,
 *  because its row has FIVE cells and at 390 wide "things playing" (14) was
 *  cut to "things play…" (seen). A key that is already a plain
 *  word (DOOR, SPEED, LEVEL, SCENE, SOUND, MUSIC, ALARM, FIXED) has none.
 *  The beginner audit (G5) named these: "VOICES 0/16" on page 1 with no word
 *  on what a voice is, PLAYING 1 beside VOICES 2, GEN PAN, DUCK, BEDS. */
export const GA_READOUT_CAPTION: Readonly<Record<string, string>> = {
  // six letters: on pages 5 and 6 a wide page cell leaves PLAYING about 50 points ("sounds now" was cut, seen)
  PLAYING: 'sounds',
  // "0/16" = used/max; on page 8 the cell is 62 points wide and "used / limit" (48 points of text) did not fit
  VOICES: 'used/max',
  CARD: 'platform',
  LISTEN: 'heard on',
  LISTENER: 'whose ears',
  'GEN PAN': 'left / right',
  PAN: 'left / right',
  SOLO: 'heard alone',
  'IN PROJECT': 'door file',
  'IN BUILD': 'door file',
  'GEN 1': 'generator 1',
  'GEN 2': 'generator 2',
  VARIATION: 'takes change',
  'LAST TAKE': 'version',
  ZONE: 'your place',
  BEDS: 'loops on',
  OUTPUT: 'format',
  PENDING: 'waiting',
  PRIORITY: 'higher wins',
  DUCK: 'others dip',
  STOLEN: 'voices taken',
  REFUSED: 'not started',
  'ID CHECK': 'drops copies',
  'LAST ID': 'last action',
  FAULTS: 'still open',
  SURFACE: 'your floor',
};
/** This lab's own cap (the frame's is 14). */
export const GA_CAPTION_MAX = 12;
/** A readout with its caption, when its key has one and the page gave none. */
export const gaWithCaption = <T extends { k: string; caption?: string }>(it: T): T => (it.caption == null && GA_READOUT_CAPTION[it.k] ? { ...it, caption: GA_READOUT_CAPTION[it.k] } : it);

/** A readout under the scene: the frame's cell, plus what it becomes on a
 *  NARROW phone (window under GA_NARROW_W wide). At 320 wide five even cells
 *  cut "PLAYING" to "PLAYI…" and "YOUR FLOOR" to "YOUR FL…" (bug test
 *  2026-11-13, B-S2-06). House rule (decision 4): a label may SHORTEN, a
 *  number never. On a narrow phone each cell's share is what its words need
 *  (its key or its value, whichever is wider, in the frame's own type), so
 *  a short value gives its room to a long key; a value still too wide drops
 *  its key and shrinks, never under 9 pt (rack/BezelReadouts).
 *    kNarrow     the shorter key on a narrow phone */
export type GaReadout = { k: string; v: string; flex?: number; kNarrow?: string };
export const GA_NARROW_W = 360;
/** The frame's type, measured: a key letter (Oswald 12, spaced) and a value
 *  letter (mono 13.5), and a cell's padding and rule, in points. */
export const GA_KEY_CH = 6.7;
export const GA_VAL_CH = 8.1;
export const GA_CELL_PAD = 17;
/** The width a cell needs to show its whole key and its whole value. */
export const gaReadoutNeed = (k: string, v: string): number => Math.max(k.length * GA_KEY_CH, v.length * GA_VAL_CH) + GA_CELL_PAD;
export function gaFitReadouts<T extends GaReadout>(items: readonly T[], winW: number): T[] {
  const narrow = Number.isFinite(winW) && winW > 0 && winW < GA_NARROW_W;
  return items.map((it) => {
    // wider than GA_NARROW_W the short key goes on to the frame, which uses
    // it when the whole key does not fit its cell: the frame now DROPS a key
    // that does not fit, so without it p9's VARIATION and LAST TAKE vanished
    // at 375 (round 2, after the shared-frame fix)
    if (!narrow) return it;
    const { kNarrow, ...rest } = it;
    const k = kNarrow ?? it.k;
    return { ...rest, k, flex: Math.round(gaReadoutNeed(k, it.v)) / 50 } as T;
  });
}

/** "1 instance", "2 instances": a count with the right word. */
export const gaCount = (n: number, one: string, many: string = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** The line under a page's goal chips: when the page counts. `all` = every
 *  goal is ✓ on this visit; `doneBefore` = the page was already counted
 *  when the visit began (the chips then carry their own "that is kept"
 *  line, so nothing is added until this visit's goals are all met too).
 *  No number in it: the lab shows no "N of total" (owner rule D117). */
export const GA_GOALS_PENDING = 'This page counts once every goal here is ✓ in one visit. If you move on before then, the page does not count, and these marks start empty when you come back.';
export const GA_GOALS_COUNTED = '✓ Every goal here is done, so this page is counted.';
export function gaGoalsNote(all: boolean, doneBefore: boolean): string | null {
  if (all) return GA_GOALS_COUNTED;
  return doneBefore ? null : GA_GOALS_PENDING;
}

/** A PLANTED FAULT NEVER NAMES OR MARKS ITSELF (owner's rule; round-2 bug
 *  test 2026-11-13, R2-GA1-01). The pure half of chbBits `usePlantedFault`:
 *  `plant` is what START THE FAULT recorded (the symptom's count then, the
 *  setting's value then, and whether the learner has since chosen a value
 *  for it), `count` the symptom's count now, `real` the setting now. Until
 *  the symptom happens once more the setting is SHOWN as it was before the
 *  start (no "?", no lock): `unnamed`. */
export type GaPlant<T> = { at: number; shown: T; touched: boolean };
export function gaPlantedView<T>(plant: GaPlant<T> | null, count: number, real: T): { unnamed: boolean; shown: T } {
  const unnamed = plant !== null && !plant.touched && count <= plant.at && real !== plant.shown;
  return { unnamed, shown: unnamed && plant ? plant.shown : real };
}
/** A choice the learner makes for that setting while it is shown as before:
 *  the value it shows changes nothing (`apply` false); the other one is the
 *  learner's own change, and from then on the real value shows (`touch`). */
export function gaPlantedPick<T>(plant: GaPlant<T> | null, unnamed: boolean, v: T): { apply: boolean; touch: boolean } {
  if (!unnamed || !plant) return { apply: true, touch: false };
  if (v === plant.shown) return { apply: false, touch: false };
  return { apply: true, touch: true };
}

/** WHERE A CONCEALED VALUE IS TRUE (the checker's C-4: "never a lie on
 *  screen"). While a planted fault hides, the setting shows what the
 *  PROJECT says; the build does something else, as in real game-audio work
 *  when a build is out of step with its project. So the place is named:
 *  'project' while the fault hides and until a symptom has happened on this
 *  visit (before START the two agree, so the word is true then too), 'build'
 *  once a symptom has shown what the build does. The word changes at START
 *  only on a second round, when the learner already knows the fault. */
export type GaWhere = 'project' | 'build';
export const gaPlantedWhere = (unnamed: boolean, symptomSeen: boolean): GaWhere => (unnamed || !symptomSeen ? 'project' : 'build');

/** A PROOF IS FRESH (the checker's C-1). FIXED needs the repair proved AFTER
 *  THE NEWEST SYMPTOM: a second round of the same fault on one visit needs
 *  its own proof. One step of the rule: the symptom count rising clears the
 *  proof; the proof count rising while the repair is in (`ok`) sets it. */
export type GaProof = { symptom: number; proof: number; proved: boolean };
export function gaProofStep(prev: GaProof | null, symptom: number, proof: number, ok: boolean): GaProof {
  if (!prev) return { symptom, proof, proved: false };
  let proved = prev.proved;
  if (symptom > prev.symptom) proved = false;
  else if (proof > prev.proof && ok) proved = true;
  return { symptom, proof, proved };
}
