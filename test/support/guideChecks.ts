/**
 * The checks every finished lab guide passes (Grounding & Electrical, Pro
 * Audio Safety; 2026-12-14). One list of plain-word problems per guide, so a
 * failing run names every line to fix at once.
 *
 * The rules are the Compression / Gate guide's (test/walkthroughGate_20261129
 * section 8; docs/walkthrough/CALLOUT_RULEBOOK.md):
 *   • the opening card calms: ≤ 90 characters, one sentence + one line on what
 *     happens next, no control names, no symbols, no "your" (rule 2);
 *   • every card inside its size budget (types.ts WALK_BUDGET);
 *   • every step that counts when done says what the student did: "You …",
 *     ≤ 60 characters (segue.ts DONE_LINE_MAX);
 *   • the first card that uses a short form writes it out (rule 27);
 *   • a DO that says tap / pick / open / drag / switch lists what to tap;
 *   • a kept setting is asked for with "First, …";
 *   • no arrows or symbols in the words (rule 33), no "recommend", no "safe"
 *     as a verdict;
 *   • the ending: GUIDE COMPLETE names where to go next; the QUICK CHECKS card
 *     is not in the Tour (the end card sends the student there);
 *   • the finish names only ids the lesson has.
 */
import { DONE_LINE_MAX } from '../../src/features/lab/walkthrough/segue.ts';
import { TAP_WORDS } from '../../src/features/lab/walkthrough/tapTargets.ts';
import { WALK_BUDGET, type Walk } from '../../src/features/lab/walkthrough/types.ts';
import { GUIDE_VERSION, unknownFinishIds, type GuideFinish } from '../../src/screens/lab/kit/guideFinish.ts';

export type GuideText = { id: string; text: string };

/** Every card's words, in the order a student meets them. */
export function inOrder(walk: Walk): GuideText[] {
  return [
    { id: 'opening', text: `${walk.walkIntro?.learn ?? ''} ${walk.walkIntro?.next ?? ''}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: walk.freePlay },
    { id: 'end', text: walk.endNext ?? '' },
  ];
}

/** Lines that can show at any time (a restore line). */
export function anyTime(walk: Walk): GuideText[] {
  return [
    ...walk.tour.flatMap((c) => [...(c.requires ?? []), ...(c.nextRequires ?? [])].map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Where a short form counts as "used". A and V are also plain words or
 *  circuit names ("Circuit A", "A · clean"), so the unit forms count only
 *  after a number or in "in A (". */
export function tokenOf(abbr: string): RegExp {
  if (abbr === 'A') return /(\d\s?A\b)|(\bin A\b)|(\(A[,)])/;
  if (abbr === 'W') return /(\d\s?W\b)|(\bin W\b)/;
  if (abbr === 'L' || abbr === 'N' || abbr === 'I' || abbr === 'R' || abbr === 'P' || abbr === 'V') return new RegExp(`(?<![A-Za-z0-9’'·+−-])${abbr}(?![A-Za-z0-9’'+−])`);
  return new RegExp(`(?<![A-Za-z0-9])${esc(abbr)}(?![A-Za-z0-9])`);
}

export type GuideOpts = {
  /** The page's on-screen control labels (ALL CAPS): none may be on the opening card. */
  labels: readonly string[];
  /** The exact ending line. */
  endNext: string;
  /** The lesson's own term uses the word (Safety Lesson 2: "recommended daily
   *  dose", the name of the exposure model's limit). Advice still says "suggest". */
  recommendedIsATerm?: boolean;
};

/** Every “quoted” on-screen name in the lines that tell the student what to do. */
export function quotedNames(walk: Walk): string[] {
  const lines = [...walk.steps.flatMap((s) => [s.do, s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint)]), ...anyTime(walk).map((t) => t.text)];
  return [...new Set(lines.flatMap((l) => [...l.matchAll(/“([^”]+)”/g)].map((m) => m[1])))];
}

/** Every ALL-CAPS control or option name in the lines that tell the student what to do. */
export function capsNames(walk: Walk): string[] {
  const lines = [...walk.steps.flatMap((s) => [s.do, ...(s.keep ?? []).map((k) => k.hint)]), ...anyTime(walk).map((t) => t.text)];
  return [...new Set(lines.flatMap((l) => l.replace(/“[^”]+”/g, '').match(/\b[A-Z][A-Z0-9]{2,}(?:[ -][A-Z][A-Z0-9]+)*\b/g) ?? []))];
}

export function guideProblems(bare: Walk, walk: Walk, finish: GuideFinish, opts: GuideOpts): string[] {
  const out: string[] = [];
  const bad = (m: string) => out.push(`${walk.id}: ${m}`);

  // ── the finish itself
  for (const id of unknownFinishIds(bare, finish)) bad(`the finish names ${id}, which the lesson does not have`);
  if (walk.version !== GUIDE_VERSION) bad(`version ${walk.version}`);

  // ── the opening card (rule 2)
  const wi = walk.walkIntro;
  if (!wi) bad('no opening card');
  else {
    const both = `${wi.learn} ${wi.next}`;
    if (wi.learn.length > 90) bad(`opening card: learn is ${wi.learn.length} characters (max 90)`);
    if (both.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length !== 2) bad('opening card: not exactly two sentences');
    if (/[▸▶ⓘ■→←↑↓]/.test(both)) bad('opening card: a symbol');
    if (/\byour\b/i.test(both)) bad('opening card: "your"');
    if (!/^You’ll /.test(wi.next)) bad('opening card: the second line starts "You’ll …"');
    for (const l of opts.labels) if (l.length > 1 && new RegExp(`(?<![A-Za-z])${esc(l)}(?![A-Za-z])`).test(both)) bad(`opening card names the control ${l}`);
    if (/\b[A-Z]{3,}\b/.test(both)) bad('opening card: an ALL-CAPS name');
  }

  // ── size budgets
  for (const c of walk.tour) if (c.line.length > WALK_BUDGET.tourLine) bad(`tour ${c.id}: ${c.line.length} characters`);
  for (const s of walk.steps) {
    if (s.do.length > WALK_BUDGET.do) bad(`${s.id} DO: ${s.do.length} characters`);
    if (s.notice.length > WALK_BUDGET.notice) bad(`${s.id} NOTICE: ${s.notice.length} characters`);
    if (s.why.length > WALK_BUDGET.why) bad(`${s.id} WHY: ${s.why.length} characters`);
  }
  for (const t of anyTime(walk)) if (t.text.length > WALK_BUDGET.do) bad(`${t.id}: ${t.text.length} characters`);

  // ── done lines
  for (const s of walk.steps) {
    if (s.done) {
      if (!s.doneLine) bad(`${s.id}: no done line`);
      else {
        if (s.doneLine.length > DONE_LINE_MAX) bad(`${s.id}: done line is ${s.doneLine.length} characters`);
        if (!/^You /.test(s.doneLine)) bad(`${s.id}: done line does not start "You "`);
        if (!/[.”]$/.test(s.doneLine)) bad(`${s.id}: done line has no full stop`);
      }
    } else if (s.doneLine) bad(`${s.id}: a done line on a step that only has NEXT`);
  }

  // ── abbreviations (rule 27)
  const map = walk.abbreviations ?? {};
  const all = inOrder(walk);
  for (const abbr of Object.keys(map)) {
    const first = all.find((t) => tokenOf(abbr).test(t.text));
    if (!first) bad(`${abbr} is in the abbreviation map but never used`);
    else if (!first.text.toLowerCase().includes(map[abbr].toLowerCase())) bad(`${abbr} first appears on ${first.id} without "${map[abbr]}": ${first.text}`);
  }
  for (const t of anyTime(walk)) for (const abbr of Object.keys(map)) if (tokenOf(abbr).test(t.text) && !t.text.toLowerCase().includes(map[abbr].toLowerCase())) bad(`${t.id} can show at any time and uses ${abbr} without "${map[abbr]}"`);

  // ── tap targets, kept settings
  for (const s of walk.steps) {
    if (TAP_WORDS.test(s.do) && !s.tapTargets?.length) bad(`${s.id}: the DO says tap / pick / open / drag but lists no tap target`);
    for (const k of s.keep ?? []) if (!/^First, /.test(k.hint)) bad(`${s.id}: a kept setting's hint does not start "First, "`);
    if (/^(First|Then|Next|Now),? /.test(s.do)) bad(`${s.id}: the DO starts with "${s.do.split(' ')[0]}" (the card numbers the steps)`);
  }
  for (const c of walk.tour) if (/^(First|Then|Next|Now|Finally),? /.test(c.line)) bad(`tour ${c.id} starts with "${c.line.split(' ')[0]}"`);

  // ── the words
  for (const t of [...all, ...anyTime(walk)]) {
    if (/[→←↑↓▸►]/.test(t.text)) bad(`${t.id}: an arrow in the words`);
    if (/\brecommend/i.test(opts.recommendedIsATerm ? t.text.replace(/\brecommended (daily dose|occupational exposure model)\b/g, '') : t.text)) bad(`${t.id}: "recommend"`);
    if (/\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i.test(t.text)) bad(`${t.id}: "safe" as a verdict`);
    if (/\b(you can now|you will be able to|you are now able)\b/i.test(t.text)) bad(`${t.id}: a skills claim`);
    if (/ {2,}|\s[,.;:]|\.\./.test(t.text)) bad(`${t.id}: spacing or punctuation slip: ${t.text}`);
    if (/--| - /.test(t.text)) bad(`${t.id}: a dash used as punctuation`);
  }

  // ── the ending
  if (walk.endNext !== opts.endNext) bad(`ending: ${walk.endNext}`);
  if (!walk.freePlay.trim()) bad('no free-play line');
  if (walk.tour.some((c) => /t_checks$/.test(c.id))) bad('the QUICK CHECKS card is still in the Tour');
  if (walk.tour.length < 2) bad('a Tour of fewer than two cards');
  if (!walk.steps.some((s) => s.done)) bad('no step counts when done');
  return out;
}
