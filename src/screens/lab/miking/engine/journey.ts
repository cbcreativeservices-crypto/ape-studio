/**
 * THE LESSON JOURNEY — the rules every Miking lesson follows
 * (docs/labs/miking/LESSON_JOURNEY.md). Pure; tested in node.
 *
 * Owner restructure 2026-10-06: "The labs need to be about miking … how to
 * mic it well and how to approach miking." The journey is now:
 *
 *   STAGES        six teaching stages over the eight pages, in order:
 *                 MEET IT (where the sound comes from) → STARTING SETUPS (real
 *                 mic setups drawn on the instrument) → microphones → the
 *                 Placement Studio → advanced → practice. "Where it sits" is
 *                 gone; its mic decisions live in STARTING SETUPS.
 *   FOUNDATIONS   MEET IT + STARTING SETUPS: what the instrument is, where its
 *                 sound leaves, and the setups to start from — seen before a
 *                 mic is operated.
 *   pageGate      always 'open' (owner 2026-11-08 removed the lock). Navigation
 *                 was never gated (owner 2026-09-20); now no activity is either.
 *   gradeQuickCheck  the experienced path's honest check: ≥ 5 of 6 on the first
 *                 pick AND every critical (safety) item right. Passing it banks
 *                 NOTHING — credit comes only from each page's own requirement.
 */
import type { DiagnosticItem, PageId, SourcePageId } from './model/types.ts';
import { PAGE_IDS } from './model/types.ts';

export type StageId = 'meet' | 'setups' | 'mics' | 'placement' | 'advanced' | 'practice';
export type Stage = { id: StageId; title: string; line: string; pages: readonly PageId[] };

export const STAGES: readonly Stage[] = [
  { id: 'meet', title: 'Meet it — where the sound comes from', line: 'What you are miking, in brief, and where the sound leaves.', pages: ['meet'] },
  { id: 'setups', title: 'Mic it — where the mics go', line: 'Real mic setups with every mic drawn in its place: one mic, two mics, close and farther back.', pages: ['setups'] },
  { id: 'mics', title: 'Microphones', line: 'Choose a mic by its pattern, power, size and mount, and see it in place.', pages: ['microphone'] },
  { id: 'placement', title: 'Placement Studio', line: 'Start from a setup, then move the mic and see what changes.', pages: ['placement'] },
  { id: 'advanced', title: 'Advanced', line: 'Studio or live, two microphones, troubleshooting. Fine to skim on a first pass.', pages: ['context', 'twoMic', 'troubleshoot'] },
  { id: 'practice', title: 'Practice', line: 'Put the setup steps in order, choose a setup and say why, then do a mixed review.', pages: ['practice'] },
];

export const FOUNDATION_PAGES: readonly PageId[] = ['meet', 'setups'];

/**
 * The module numbers a stage covers, as the journey map prints them: "1",
 * "5–7" (beginner waves 2026-11-15, MK-02; owner: "build waves 1 thru 3").
 * The map used to read "THE JOURNEY · 6 STAGES" beside a strip that counts
 * eight modules; it now numbers each row by its modules. Pure.
 */
export function stageModules(stage: Stage): string {
  const nums = stage.pages.map((p) => PAGE_IDS.indexOf(p) + 1).filter((n) => n > 0);
  if (!nums.length) return '';
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

/** The ADVANCED modules (5 to 7): every one open, and fine to skim on a first
 *  pass (beginner waves 2026-11-15, MK-10; owner: "build waves 1 thru 3"). */
export const ADVANCED_PAGES: readonly PageId[] = STAGES.find((s) => s.id === 'advanced')?.pages ?? [];
export const isAdvanced = (page: PageId): boolean => ADVANCED_PAGES.includes(page);
/** Said on an advanced module's goal line. */
export const ADVANCED_GOAL_TAG = 'advanced: read it, skim the numbers, come back later';
/** Added to an advanced module's name in CONTENTS. */
export const ADVANCED_CONTENTS_TAG = ' · advanced';

/**
 * The lesson's size and where a beginner may stop, said once on START HERE
 * (beginner waves 2026-11-15, MK-05; owner: "build waves 1 thru 3"). No "it":
 * a lesson about a person never calls them "it" (Lab 7b review 2026-10-08).
 */
export const JOURNEY_LENGTH_LINE = 'Eight modules: 1 and 2 are the foundation, and 3 to 8 go deeper. Stopping after module 2 and coming back later is fine.';

/**
 * PAGE 2's title, per lesson group (owner 2026-11-08: "Starting setups" did
 * not fit every lab; each title matches page 1, "Meet it — where the sound
 * comes from", and fits two lines of the header at phone width). The step
 * itself keeps its internal name `SETUPS_STEP_NAME` (the screen guide's key).
 */
export const SETUPS_STEP_NAME = 'Starting setups';
const COVER = new Set(['B08', 'B12', 'B13', 'B14', 'B15', 'B16', 'B17']);
const MEASURE: Readonly<Record<string, string>> = {
  F11: 'Measure it — where the mic goes',
  F12: 'Measure it — where the meter goes',
  F13: 'Measure it — where the mic goes',
  F14: 'Measure it — where the mic goes',
  F15: 'Measure it — where the mics go',
  F16: 'Set it up — where the sensors go',
};
export const MIC_IT_TITLE = 'Mic it — where the mics go';
export const COVER_IT_TITLE = 'Cover it — where the mics go';
export function setupsTitle(lessonId: string): string {
  return MEASURE[lessonId] ?? (COVER.has(lessonId) ? COVER_IT_TITLE : MIC_IT_TITLE);
}
/** Every page-2 title (the screen guide maps each back to its one note). */
export const SETUPS_TITLES: readonly string[] = [...new Set([MIC_IT_TITLE, COVER_IT_TITLE, ...Object.values(MEASURE)])];

/**
 * The journey page a piece of lesson data belongs to: the three source pages
 * the 2026-10-04/05 lessons were written in map to the page built from them
 * (instrument + sound → MEET IT; setting → STARTING SETUPS). Pure.
 */
export function journeyPageOf(p: SourcePageId): PageId {
  if (p === 'instrument' || p === 'sound') return 'meet';
  if (p === 'setting') return 'setups';
  return p;
}

/** The standard line (owner 2026-10-06), word for word in every lesson, on
 *  MEET IT, STARTING SETUPS and the Placement Studio. */
export const STANDARD_LINE = 'These are suggested starting points, not rules. Put the mic up, listen, move it, and adjust — your ears and the room decide.';

/**
 * The START step's opening paragraph, the same for every lesson (owner
 * restructure 2026-10-06): it names the journey as it now is — where the
 * sound leaves, the starting setups drawn on the instrument, the microphones,
 * the Placement Studio — and never the old "how it makes its sound, and where
 * it sits". `thing`: the lesson's word for the instrument ("drum", "guitar
 * and its amp"); `plural`: a lesson about several (the hand-drum pairs).
 */
/** "a" or "an" by the SOUND of the word (fix round 2026-11-14, F9 item 4:
 *  the vowel-letter rule printed "an euphonium" and "an ukulele"). A "you" or
 *  "w" sound takes "a" (euphonium, ukulele, unit, one); a silent h takes "an". */
export function articleFor(word: string): 'a' | 'an' {
  const w = word.trim().toLowerCase();
  if (/^(eu|uk|uni(?!n)|use|usu|usa|ure|uri|uti|ute|ubiq|one\b|once\b)/.test(w)) return 'a';
  if (/^(hour|honest|honor|heir)/.test(w)) return 'an';
  return /^[aeiou]/.test(w) ? 'an' : 'a';
}

export function journeyIntro(noun: { one: string; many: string; person?: boolean; about?: string }, thing?: string, plural = false): string {
  const a = articleFor(noun.one);
  if (noun.person) {
    // A person is never "it" (Lab 7b review 2026-10-08): their voice, them.
    const who = `the ${thing ?? noun.one}`;
    // MK-05 (2026-11-15): the journey sentence (the map below lists it) gives
    // way to the lesson's size and where a beginner may stop.
    return `This lesson is about ${noun.about ?? `putting a microphone on ${a} ${noun.one}`}. First, you briefly meet ${who} and see where their voice leaves — the places a mic can hear them best. ${JOURNEY_LENGTH_LINE} Nothing here makes a sound: the lab is silent and shows the physics instead.`;
  }
  const what = plural ? `microphones on ${noun.many}` : `a microphone on ${a} ${noun.one}`;
  const itself = plural ? `the ${thing ?? noun.many} themselves` : `the ${thing ?? noun.one}`;
  const its = plural ? 'their' : 'its';
  const it = plural ? 'them' : 'it';
  if (noun.about) return `This lesson is about ${noun.about}. ${JOURNEY_LENGTH_LINE} Nothing here makes a sound: the lab is silent and shows the physics instead.`;
  return `This lesson is about putting ${what}. First, you briefly meet ${itself} and see where ${its} sound leaves — the places a mic can hear ${it} best. ${JOURNEY_LENGTH_LINE} Nothing here makes a sound: the lab is silent and shows the physics instead.`;
}

/** Pages that print the standard line under their goal. */
export const STANDARD_LINE_PAGES: readonly PageId[] = ['meet', 'setups', 'placement'];

export type LearnerPath = 'new' | 'experienced';
/** The quick check's result for one practice run. */
export type QuickCheckResult = { right: number; total: number; pass: boolean; misses: PageId[] };

export const QUICK_CHECK_SIZE = 6;
export const QUICK_CHECK_PASS = 5;

export function stageOf(page: PageId): Stage {
  return STAGES.find((s) => s.pages.includes(page)) ?? STAGES[STAGES.length - 1];
}

export const isFoundation = (page: PageId): boolean => FOUNDATION_PAGES.includes(page);

/** Foundations are met when each foundation page has met its requirement
 *  (stored credit, or met on screen this session) — or the quick check was
 *  passed in this practice run. */
export function foundationsMet(met: ReadonlySet<PageId>, quickCheckPassed: boolean): boolean {
  return quickCheckPassed || FOUNDATION_PAGES.every((p) => met.has(p));
}

/** The foundation pages still to meet (empty when met). */
export function foundationsLeft(met: ReadonlySet<PageId>): PageId[] {
  return FOUNDATION_PAGES.filter((p) => !met.has(p));
}

/**
 * Is a page's ACTIVITY open? Always, since the owner removed the lock
 * (2026-11-08: "Remove the lock"). Modules 3–8 had shown only the Foundations
 * card until MEET IT and STARTING SETUPS were met, and STARTING SETUPS also
 * needed every setup scrolled through; the owner found the later modules
 * "nothing". The first two pages stay first in the order, as a suggestion.
 * Credit is unchanged: each page still banks on its own requirement.
 */
export function pageGate(_page: PageId, _met: ReadonlySet<PageId>, _quickCheckPassed: boolean): 'open' | 'foundations' {
  return 'open';
}

/** Grade the quick check from the FIRST pick per item. `misses` are journey
 *  pages (an item written for a source page counts for the page built from it). */
export function gradeQuickCheck(items: readonly DiagnosticItem[], picks: Readonly<Record<string, string>>): QuickCheckResult {
  let right = 0;
  let criticalOk = true;
  const misses: PageId[] = [];
  for (const it of items) {
    const ok = picks[it.id] === it.correct;
    if (ok) right += 1;
    else {
      if (it.critical) criticalOk = false;
      const page = journeyPageOf(it.covers);
      if (!misses.includes(page)) misses.push(page);
    }
  }
  const answered = items.every((it) => it.id in picks);
  return { right, total: items.length, pass: answered && criticalOk && right >= Math.min(QUICK_CHECK_PASS, items.length), misses: PAGE_IDS.filter((p) => misses.includes(p)) };
}

/** Problems with a lesson's quick check (validated with the lesson, on the
 *  check the learner meets: engine/restructure.quickCheckOf). */
export function validateQuickCheck(items: readonly DiagnosticItem[]): string[] {
  const out: string[] = [];
  if (items.length !== QUICK_CHECK_SIZE) out.push(`quick check has ${items.length} items, not ${QUICK_CHECK_SIZE}`);
  if (!items.some((i) => i.critical)) out.push('quick check has no critical (safety) item');
  const ids = new Set<string>();
  for (const it of items) {
    if (ids.has(it.id)) out.push(`quick check: duplicate id ${it.id}`);
    ids.add(it.id);
    if (!isFoundation(journeyPageOf(it.covers))) out.push(`quick check ${it.id}: covers ${it.covers}, not a foundation page`);
    if (!it.options.includes(it.correct)) out.push(`quick check ${it.id}: correct is not an option`);
    for (const o of it.options) if (o !== it.correct && !it.why[o]) out.push(`quick check ${it.id}: no explanation for "${o}"`);
  }
  for (const f of FOUNDATION_PAGES) if (!items.some((i) => journeyPageOf(i.covers) === f)) out.push(`quick check: nothing covers ${f}`);
  return out;
}
