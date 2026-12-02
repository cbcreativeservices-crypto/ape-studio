/**
 * Toddler pass 2, area #3 study (2026-12-02). One block per fix.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/* ── 1. Enrollments: the custom-list count is "—" until the ★ list is READ ── */
const enr = read('src/screens/enrollment/EnrollmentScreen.tsx');

test('the custom-list chip, card and panel wait for the ★ list to be read (loading is not 0)', () => {
  assert.match(enr, /const \[starredRead, setStarredRead\] = useState\(false\);/);
  assert.match(enr, /readTermList\('starred'\)\.then\(\n\s*\(\) => \{ if \(alive\) setStarredRead\(true\); \},/);
  assert.match(enr, /\}, \[starredUnreadable\]\);/, 'an unreadable list that later reads must bring the count back');
  assert.match(enr, /const starredCountKnown = starredRead && !starredUnreadable;/);
  assert.match(enr, /countUnknown: !starredCountKnown,/);
  assert.match(enr, /label: `\$\{starredCountKnown \? starredTerms\.size : '—'\} Custom List`/);
  // The panel: unreadable, then loading, and only then "No terms yet".
  const u = enr.indexOf('{starredUnreadable ? (');
  const l = enr.indexOf(") : !starredRead ? (", u);
  const e = enr.indexOf(') : starredTerms.size === 0 ? (', l);
  assert.ok(u > 0 && l > u && e > l, 'panel faces in the order unreadable → loading → empty');
});

/* ── 2. Flashcards: an unreadable saved list is never "0 / No terms" ───────── */
const flash = read('src/screens/study/FlashcardsScreen.tsx');

test('the Flashcards list popup and lit-chip deck say an unreadable saved list could not be read', () => {
  assert.match(flash, /const bookmarksUnreadable = useBookmarksUnreadable\(achievementId\);/);
  assert.match(flash, /const starredUnreadable = useTermListUnreadable\('starred'\);/);
  assert.match(flash, /const knownUnreadable = useTermListUnreadable\('known'\);/);
  assert.match(flash, /\{termList\?\.title\}\{popupListUnreadable \? '' : ` · \$\{termListRows\.length\}`\}/);
  assert.match(flash, /\(globalListIds && listFetch === 'failed'\) \|\| popupListUnreadable \? null : \(\n\s*<Text style=\{styles\.tlEmpty\}>No terms in this set\.<\/Text>/);
  assert.match(flash, /\{deckListUnreadable \? SAVED_LIST_UNREADABLE : 'Adjust the filter buttons above to see cards'\}/);
  assert.match(flash, /\(starredOnly && starredUnreadable\) \|\| \(bookmarkedOnly && bookmarksUnreadable\) \|\| \(showKnown && knownUnreadable\)/);
});

/* ── 3. Scenarios done screen: never "saved" for a round the device did not keep ─ */
const scen = read('src/screens/study/ScenariosScreen.tsx');

test('the Scenarios done screen branches on kept / pending, and a server-finished topic reads saved', () => {
  const notKept = scen.indexOf(": roundSaved === false && !roundKept\n");
  const queued = scen.indexOf(': roundSaved === false\n', notKept + 1);
  const pending = scen.indexOf(': roundSaved === null\n', queued);
  assert.ok(notKept > 0 && queued > notKept && pending > queued, 'not-kept, then queued, then pending, then saved');
  assert.match(scen, /could not keep it for a retry/);
  assert.match(scen, /if \(hw\.roundsCompleted >= SCENARIO_ROUNDS\) \{\n\s*setRoundSaved\(true\);[^\n]*\n\s*setView\('done'\);/);
});

/* ── 4. Explore topic popup: an unread enrolment list is not "not enrolled" ── */
const tdm = read('src/screens/curriculum/TopicDetailModal.tsx');

test('the topic popup checkbox waits for the enrolment read', () => {
  assert.match(tdm, /const enrollListRead = useEnrollmentReadState\(\);/);
  assert.match(tdm, /if \(enrollListRead !== 'read'\) return; \/\/ not known yet: nothing to toggle\n\s*if \(topic\) enrollTapped\(topic\.gs\);/);
  const loading = tdm.indexOf("{enrollListRead === 'loading'");
  const add = tdm.indexOf("'Add this topic to My Enrollments'");
  assert.ok(loading > 0 && add > loading, 'the read-state faces come before any enrolled / add wording');
});

/* ── 5. Foundations on the Dashboard: one message per failed write ─────────── */
test('a refused "I\'ve read this" write is told once (shared notice), not twice', () => {
  const slot = read('src/features/foundations/FoundationsDashboardSlot.tsx');
  assert.match(slot, /if \(await rs\.markRead\(\)\) setOpen\(false\);\n(\s*\/\/[^\n]*\n)+\s*else if \(!rs\.known\) notify\('Not saved'/);
  // …and the store really does report (no opt-out).
  assert.doesNotMatch(read('src/features/foundations/foundationsReadStore.ts'), /reportFailure: false/);
});

/* ── 6. Home: the intro video waits while a Home sheet is open ─────────────── */
const home = read('src/screens/courses/CourseSelectionScreen.tsx');

test('the intro video never launches behind an open About / Upgrade / study-area sheet', () => {
  assert.match(home, /const homeSheetOpen = aboutOpen \|\| upgradeOpen \|\| exploreArea != null;/);
  assert.match(home, /useEffect\(\(\) => \{\n\s*if \(homeSheetOpen\) return undefined;\n\s*if \(accountVideo !== 'free'/);
  assert.match(home, /\}, \[accountVideo, videoDue, navigation, privacyFirst, homeSheetOpen\]\);/);
});

/* ── 7. Home deck: the CENTRED card, not the first viewable (wide windows) ─── */
test('centredViewableIndex picks the centre card on a wide window and the end card at either end', () => {
  const start = home.indexOf('export function centredViewableIndex(');
  const end = home.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start, 'centredViewableIndex not found');
  const js = ts.transpileModule(home.slice(start, end + 2).replace('export function', 'function'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const pick = new Function(`${js}; return centredViewableIndex;`)() as (i: (number | null)[]) => number | null;
  assert.equal(pick([7]), 7, 'a phone shows one card');
  assert.equal(pick([4, 5, 6]), 5, 'iPad landscape mid-deck: both neighbours are 100% visible');
  assert.equal(pick([6, 4, 5]), 5, 'order of the tokens does not matter');
  assert.equal(pick([0, 1]), 0, 'first card centred: only the right neighbour shows');
  assert.equal(pick([28, 29]), 29, 'last card centred: only the left neighbour shows');
  assert.equal(pick([null]), null);
  assert.equal(pick([]), null);
  assert.match(home, /const idx = centredViewableIndex\(\n\s*viewableItems\.map\(\(v\) => v\.index\),\n\s*perSideRef\.current,\n\s*deckRef\.current\?\.length,\n\s*\);/);
});

/* ── 7b. (checker) Wide windows with TWO neighbours each side: the deck ends ── */
test('centredViewableIndex with perSide: lopsided sets at the deck ends, phones exactly as before', () => {
  const grab = (name: string) => {
    const s = home.indexOf(`export function ${name}(`);
    const e = home.indexOf('\n}\n', s);
    assert.ok(s >= 0 && e > s, `${name} not found`);
    return home.slice(s, e + 2).replace('export function', 'function');
  };
  const js = ts.transpileModule(`${grab('centredViewableIndex')}\n${grab('viewablePerSide')}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const { pick, perSide } = new Function(`${js}; return { pick: centredViewableIndex, perSide: viewablePerSide };`)() as {
    pick: (i: (number | null)[], k?: number, n?: number) => number | null;
    perSide: (w: number, pad: number, gap: number, t?: number) => number;
  };
  // Geometry: phone 390 (card 254), iPad landscape 1180 (card 292), 1280 × 800 tablet (card 278).
  assert.equal(perSide(254, 68, 14), 0);
  assert.equal(perSide(292, 444, 14), 1);
  assert.equal(perSide(278, 501, 14), 2);
  // Phone (0 per side): the old viewableItems[0], even mid-swipe.
  assert.equal(pick([7], 0, 30), 7);
  assert.equal(pick([0, 1], 0, 30), 0);
  assert.equal(pick([3, 4], 0, 30), 3);
  // One per side.
  assert.equal(pick([4, 5, 6], 1, 30), 5);
  assert.equal(pick([0, 1], 1, 30), 0);
  assert.equal(pick([28, 29], 1, 30), 29);
  // Two per side: the ends are lopsided.
  assert.equal(pick([0, 1, 2], 2, 30), 0, 'first card, not its neighbour');
  assert.equal(pick([0, 1, 2, 3], 2, 30), 1);
  assert.equal(pick([3, 4, 5, 6, 7], 2, 30), 5);
  assert.equal(pick([26, 27, 28, 29], 2, 30), 28);
  assert.equal(pick([27, 28, 29], 2, 30), 29, 'last card, not its neighbour');
  assert.match(home, /perSideRef\.current = viewablePerSide\(cd\.w, sidePad, CARD_GAP, 0\.6\);/);
  assert.match(home, /itemVisiblePercentThreshold: 60/, 'the threshold perSide assumes');
});
