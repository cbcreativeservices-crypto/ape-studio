/**
 * A guide on a SCROLLING page brings its card into view (audit 2026-12-14).
 *
 * Seen at 375 x 812 on the Pro Audio Safety and Grounding card lessons: the
 * guide's card is placed beside the part it explains; on a reading page that
 * part can be 1,300 pt below the fold, nothing scrolled, and after START the
 * guide was simply gone from the screen.
 *
 * Pinned here: the scroll arithmetic (pure), and the wiring (source ratchet):
 * the host reports each placed card; only kit/PagedLab's scrolling branch
 * provides the reveal, so a rack page and LabShell are untouched.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { REVEAL_MARGIN, REVEAL_RETRIES, REVEAL_RETRY_MS, revealDelta, revealStep } from '../src/features/lab/walkthrough/revealDelta.ts';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

// The arithmetic is pure and lives in its own file, so the test runs the real function.
const SRC = read('src/features/lab/walkthrough/pageReveal.tsx');
const MATH = read('src/features/lab/walkthrough/revealDelta.ts');
type Span = { top: number; bottom: number };

describe('1. how far the page scrolls for a newly placed card', () => {
  const VIEW = { top: 130, bottom: 812 }; // a 375 x 812 phone under the lab header
  it('the margin the test uses is the file’s own', () => {
    assert.match(MATH, /export const REVEAL_MARGIN = 12;/);
    assert.equal(REVEAL_MARGIN, 12);
    // pageReveal.tsx hands the same function on (PagedLab imports it from there).
    assert.match(SRC, /import \{ REVEAL_MARGIN, REVEAL_RETRIES, REVEAL_RETRY_MS, revealDelta, revealLook, revealStep, type Span \} from '\.\/revealDelta';/);
  });
  it('a card already in view never moves the page', () => {
    assert.equal(revealDelta(VIEW, { top: 200, bottom: 400 }, null), 0);
    assert.equal(revealDelta(VIEW, { top: 142, bottom: 800 }, null), 0);
    assert.equal(revealDelta(VIEW, { top: 300, bottom: 500 }, { top: 180, bottom: 290 }), 0);
  });
  it('the seen case: a card 1,300 pt below the fold is brought up whole', () => {
    const card = { top: 1474, bottom: 1548 };
    const by = revealDelta(VIEW, card, null);
    assert.equal(by, 1548 - (812 - 12));
    assert.ok(card.top - by >= VIEW.top + 12 && card.bottom - by <= VIEW.bottom - 12);
  });
  it('a card above the fold scrolls back up to it', () => {
    assert.equal(revealDelta(VIEW, { top: -400, bottom: -250 }, null), -400 - 142);
  });
  it('the part the card lights comes with it when both fit', () => {
    const card = { top: 1474, bottom: 1548 };
    const focus = { top: 1180, bottom: 1466 };
    const by = revealDelta(VIEW, card, focus);
    assert.ok(focus.top - by >= VIEW.top + 12, 'the lit part’s top is on screen');
    assert.ok(card.bottom - by <= VIEW.bottom - 12, 'the card’s foot is on screen');
  });
  it('too tall together: the card shows whole, with the nearest part of what it lights', () => {
    const room = 812 - 130 - 24;
    const below = revealDelta(VIEW, { top: 2000, bottom: 2200 }, { top: 1000, bottom: 1990 });
    assert.equal(2200 - below, 812 - 12, 'card under a tall drawing: the card’s foot at the foot of the screen');
    const above = revealDelta(VIEW, { top: 2000, bottom: 2200 }, { top: 2210, bottom: 3400 });
    assert.equal(2000 - above, 130 + 12, 'card over a tall list: the card’s first line at the top');
    assert.ok(room > 200);
  });
  it('a card taller than the screen leads with its first line', () => {
    assert.equal(revealDelta(VIEW, { top: 900, bottom: 1700 }, null), 900 - 142);
  });
  it('no room measured: nothing moves', () => {
    assert.equal(revealDelta({ top: 0, bottom: 0 }, { top: 900, bottom: 1000 }, null), 0);
  });
  // WHAT A DO SAYS TO TAP comes into view with its card (seen 2026-12-14, Safety Lesson 13 step 1:
  // the card sat under a list of twelve requests, the one to open was scrolled out above it).
  it('the thing to tap is shown with the card when both fit', () => {
    const card = { top: 1600, bottom: 1734 };
    const must = { top: 1138, bottom: 1198 };
    const by = revealDelta(VIEW, card, null, must);
    // The least movement that shows both: the card's foot at the foot of the screen.
    assert.equal(card.bottom - by, 800, 'the card whole');
    assert.ok(must.top - by >= 142, 'and the request to open above it, on screen');
    // Already both in view: nothing moves.
    assert.equal(revealDelta(VIEW, { top: 600, bottom: 734 }, null, { top: 200, bottom: 260 }), 0);
  });
  it('too far apart to show together: the thing to tap wins when it is above the card', () => {
    const by = revealDelta(VIEW, { top: 2400, bottom: 2534 }, null, { top: 1000, bottom: 1060 });
    assert.equal(1000 - by, 142);
  });
  it('too far apart, the thing to tap below the card: the card’s instruction leads', () => {
    const by = revealDelta(VIEW, { top: 1000, bottom: 1134 }, null, { top: 2400, bottom: 2460 });
    assert.equal(1000 - by, 142);
  });
  it('what the card lights still comes along when there is room, and never pushes the thing to tap out', () => {
    const card = { top: 1700, bottom: 1834 };
    const must = { top: 1500, bottom: 1560 };
    const withFocus = revealDelta(VIEW, card, { top: 1300, bottom: 1480 }, must);
    assert.equal(card.bottom - withFocus, 800);
    assert.ok(1300 - withFocus >= 142, 'drawing, request and card all fit: all three are on screen');
    const tall = revealDelta(VIEW, card, { top: 600, bottom: 1480 }, must);
    assert.ok(must.top - tall >= 142 && card.bottom - tall <= 800, 'a drawing too tall to fit: request and card stay whole');
  });
});

describe('2. RATCHET: the wiring', () => {
  const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
  const SHELL = read('src/screens/lab/kit/PagedLab.tsx');
  it('the host attaches on mount and reports every placed card', () => {
    assert.match(HOST, /const pageScrolls = useWalkRevealAttach\(\);/);
    assert.match(HOST, /<RevealCard\s+cardRef=\{cardRef\}\s+rootRef=\{rootRef\}/);
    // A DO card on a scrolling page sits beside the thing it says to tap, and the page shows both.
    assert.match(HOST, /const tapRect: Rect \| null = pageScrolls && L && view\.kind === 'do' && !noticeUp \? \(L\.taps\[0\]\?\.rect \?\? null\) : null;/);
    // …except inside a spot taller than the screen: then the spot's top comes first (answers1215_ENG, Electronics Lesson 18)
    assert.match(HOST, /const tapFirst: Rect \| null = tapInTall \? null : tapRect;/);
    assert.match(HOST, /primary: tapFirst \?\? \(readOnly \? null : \(placeLit\[0\]\?\.rect \?\? null\)\),/);
    assert.match(HOST, /must=\{tapFirst\}/);
    // A card that grows after it was placed ("Skip this step ›" arrives after 20 s) is shown whole again.
    assert.match(HOST, /at=\{`\$\{cardKey\}:\$\{slot\?\.top \?\? ''\}:\$\{slot\?\.bottom \?\? ''\}:\$\{expanded \? 1 : 0\}:\$\{Math\.round\(cardH\)\}`\}/);
    // ‹ BACK alone keeps its words on one line on the web too (`flex: 0` is a 0-wide basis there).
    // …and on a phone (Pixel 2026-12-14: without `flex: 0` navBtn's `flex: 1` left a 0 basis there, an
    // empty tall box); minWidth keeps "‹ BACK" whole on both.
    assert.match(HOST, /backAlone: \{ flex: 0, flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minWidth: 96, alignSelf: 'flex-start', paddingHorizontal: 18 \},/);
    assert.match(HOST, /ready=\{placed && slot != null && cardH > 0\}/, 'never from a card that is not yet placed for its own layout');
  });
  it('with no provider nothing runs (rack pages, LabShell)', () => {
    assert.match(SRC, /const Ctx = createContext<WalkRevealApi \| null>\(null\);/);
    assert.match(SRC, /if \(!api \|\| !ready\) return undefined;/);
    assert.match(SRC, /useEffect\(\(\) => api\?\.attach\(\), \[api\]\);/);
  });
  it('only the scrolling branch of the paged shell provides it, and it follows its scroll only while a guide is mounted', () => {
    assert.equal(SHELL.split('<WalkRevealProvider').length - 1, 1);
    const sv = SHELL.slice(SHELL.indexOf('<ScrollView\n            ref={scrollRef}'), SHELL.indexOf('</ScrollView>'));
    assert.match(sv, /onScroll=\{guideOnPage \? /);
    assert.match(sv, /scrollEventThrottle=\{guideOnPage \? 16 : undefined\}/);
    assert.match(sv, /<WalkRevealProvider value=\{walkReveal\}>/);
    assert.doesNotMatch(SHELL.slice(SHELL.indexOf('styles.rackFill')).slice(0, 120), /WalkRevealProvider/);
  });
  it('on a scrolling page the header is no top limit for the card (the two chased each other)', () => {
    assert.match(HOST, /tabsBottom: tabsR && !pageScrolls \? tabsR\.y \+ tabsR\.h : 0,/);
    assert.match(SRC, /return api != null;/);
  });
  it('on a scrolling page the header’s ⓘ is never measured (the card dodged it after every scroll)', () => {
    assert.match(SRC, /export const offPage = \(region: string\): boolean => region === 'info';/);
    assert.match(HOST, /const off = pageScrolls \? offPage : undefined;/);
    // 2026-12-15: each measure also names the page it is asked for (guideRegions.ts GuideRegionScope).
    assert.match(HOST, /if \(off\?\.\(r\.region\)\) continue;\n      const m = rel\(await measureGuideRegion\(r\.region, regionScope\)\);/);
    assert.equal(HOST.split('walk.glass, root, wellR, off, regionScope)').length - 1, 3, 'tap targets, watched parts and hidden parts');
  });
  it('reduced motion: the page jumps, it does not glide', () => {
    assert.match(SHELL, /scrollTo\(\{ y: to, animated: !reduceMotionRef\.current \}\);/);
  });
  it('a page change forgets the last page’s position', () => {
    assert.match(SHELL, /useEffect\(\(\) => \{\n    scrollYRef\.current = 0;\n  \}, \[page, ending\]\);/);
  });
  it('no other screen imports the reveal (a shared-shell change stays where it was made)', () => {
    assert.equal(read('src/screens/lab/LabShell.tsx').includes('pageReveal'), false);
  });
});

describe('3. RATCHET: the GUIDE ME menu on a scrolling page', () => {
  const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
  const SHELL = read('src/screens/lab/kit/PagedLab.tsx');
  it('the menu is laid over the part of the page that is on screen', () => {
    assert.match(HOST, /<ScreenFrame>\n\s+<GuideMeMenu/);
    assert.match(SRC, /const top = view\.top - host\.y;/);
    assert.match(SRC, /if \(!api\) return <>\{children\}<\/>;/, 'no provider: the menu renders as it always did');
  });
  it('the page holds still under it, and lets go when it closes', () => {
    assert.match(SRC, /api\.hold\(true\);\n    return \(\) => api\.hold\(false\);/);
    assert.match(SHELL, /hold: setGuideHold,/);
    assert.match(SHELL, /scrollEnabled=\{!dragLocked && !guideHold\}/);
  });
});

describe('4. the card is measured only while the page is at rest (phone walk, 2026-12-14)', () => {
  const SHELL = read('src/screens/lab/kit/PagedLab.tsx');
  it('at rest: a card in view asks nothing, a card out of view asks for the least scroll', () => {
    assert.equal(revealStep(1960, 1960, 0), null);
    assert.equal(revealStep(1960, 1960, -275), 1685);
    assert.equal(revealStep(100, 100, -400), 0, 'never above the top of the page');
  });
  it('THE BUG (a): the card looked in view, but an older card’s glide was carrying the page away', () => {
    // Grounding Lesson 5, NEXT tapped quickly: the page was at 1960 when the measure began and at 2400 when it came back.
    assert.equal(revealStep(1960, 2400, 0), 'moved');
  });
  it('THE BUG (b): a measure taken while the page moved is never added to the page’s position', () => {
    // The card was measured 762 pt below the fold with the page at 1685; the page was at 2447 when the measure
    // came back. 2447 + 762 overshot the card by 762 pt.
    assert.equal(revealStep(1685, 2447, 762), 'moved');
    assert.equal(revealStep(2447, 2447, 0), null, 'looked at again at rest: the card is in view');
  });
  it('less than a point is not a move', () => {
    assert.equal(revealStep(1685, 1685.4, 30), 1715.4);
  });
  it('RATCHET: the shell decides with revealStep, from the position the measure began at', () => {
    assert.match(SHELL, /const to = revealStep\(look\.from, position\(\), revealDelta\(\{ top: y, bottom: y \+ h - bottomInsetRef\.current \}, card, focus, must\)\);\n            if \(to === 'moved'\) return resolve\('moved'\);/);
    assert.match(SHELL, /return node && typeof node\.scrollTop === 'number' \? node\.scrollTop : scrollYRef\.current;/);
    assert.match(SHELL, /stop: \(\) => \{\s+ownScrollUntilRef\.current = Date\.now\(\) \+ OWN_SCROLL_MS;\s+scrollRef\.current\?\.scrollTo\(\{ y: position\(\), animated: false \}\);\s+\},/);
  });
  it('RATCHET: a look that found the page moving looks again; only a NEW card ends the older glide', () => {
    assert.match(SRC, /const from = api\.position\(\);\n      void Promise\.all\(\[measureView\(cardRef\), measureView\(rootRef\)\]\)/);
    assert.match(SRC, /if \(!live \|\| r !== 'moved' \|\| tries <= 0\) return;/);
    assert.match(SRC, /if \(!later\) api\.stop\(\);\n          timers\.push\(setTimeout\(\(\) => look\(later, tries - 1\), REVEAL_RETRY_MS\)\);/);
    assert.ok(REVEAL_RETRIES * REVEAL_RETRY_MS >= 1200, 'the looks outlast any glide');
  });
  it('RATCHET: the same card is looked at again after it has settled, and never against the student’s own scroll', () => {
    assert.match(SRC, /export const REVEAL_AGAIN_MS = \[700, 1700\] as const;/);
    assert.match(SRC, /for \(const ms of REVEAL_AGAIN_MS\) timers\.push\(setTimeout\(\(\) => look\(true, REVEAL_RETRIES\), REVEAL_SETTLE_MS \+ ms\)\);/);
    assert.match(SRC, /timers\.forEach\(clearTimeout\);/);
    assert.match(SHELL, /if \(look\.later && handScrollAtRef\.current > look\.since\) return resolve\('done'\);/);
    assert.match(SHELL, /onScrollBeginDrag=\{guideOnPage \? \(\) => \{ handScrollAtRef\.current = Date\.now\(\); \} : undefined\}/);
  });
});

describe('6. Pass-1 redo 2026-12-14: the same card is never taken for a new one (S-CODE-002, S-CODE-015)', () => {
  const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
  const SHELL = read('src/screens/lab/kit/PagedLab.tsx');
  it('a card seen for the first time is a first look; the same card again is a later look that keeps its first time', async () => {
    const { revealLook } = await import('../src/features/lab/walkthrough/revealDelta.ts');
    assert.deepEqual(revealLook(null, 'do:3:', 1000), { later: false, since: 1000 });
    // THE BUG: 20 s on, "Skip this step ›" makes the same card taller. It was looked at as a new card.
    assert.deepEqual(revealLook({ key: 'do:3:', since: 1000 }, 'do:3:', 21000), { later: true, since: 1000 });
    // The next card is new.
    assert.deepEqual(revealLook({ key: 'do:3:', since: 1000 }, 'do:4:', 30000), { later: false, since: 30000 });
    // A caller that names no card keeps the old behaviour.
    assert.deepEqual(revealLook({ key: 'do:3:', since: 1000 }, undefined, 30000), { later: false, since: 30000 });
    // Pass 2 again (X2-003): the key now carries the first tap target. A new target is a fresh look; the same one is not.
    // (Checker C2B-07: these two repeat the cases above with the host's key shape; they add no new case. On the pages of
    // the two new labs that scroll, no step changes its first tap target inside one card, so the host change is a guard.)
    assert.deepEqual(revealLook({ key: 'do:3::key:ab', since: 1000 }, 'do:3::key:region', 5000), { later: false, since: 5000 });
    assert.deepEqual(revealLook({ key: 'do:3::key:ab', since: 1000 }, 'do:3::key:ab', 5000), { later: true, since: 1000 });
  });
  it('RATCHET: the host names the card, and the first look of a known card is a later look (no stop, hand scroll kept)', () => {
    // Pass 2 again (X2-003): the look is keyed on the card AND what it says to tap first, so a new
    // tap target inside one step is a fresh look (the page goes to it), while the same card grown
    // taller with the same target stays a later look (the student's own scroll is kept).
    assert.match(HOST, /must=\{tapFirst\}\s+card=\{`\$\{cardKey\}:\$\{tapList\[0\] \?\? ''\}`\}\s+at=\{/);
    assert.match(SRC, /const first = revealLook\(seen\.current, card, Date\.now\(\)\);/);
    assert.match(SRC, /timers\.push\(setTimeout\(\(\) => look\(first\.later, REVEAL_RETRIES\), REVEAL_SETTLE_MS\)\);/);
    assert.match(SRC, /if \(!later\) api\.stop\(\);/);
    assert.match(SHELL, /if \(look\.later && handScrollAtRef\.current > look\.since\) return resolve\('done'\);/);
  });
  it('RATCHET: on the web a scroll the page did not ask for counts as the student\u2019s own; a phone path is unchanged', () => {
    assert.match(SHELL, /if \(Platform\.OS === 'web' && Date\.now\(\) > ownScrollUntilRef\.current\) handScrollAtRef\.current = Date\.now\(\);/);
    // Every scroll the page asks for itself is marked first (5 places: a part brought into view, stop, reveal, page change, START OVER).
    assert.equal((SHELL.match(/ownScrollUntilRef\.current = Date\.now\(\) \+ OWN_SCROLL_MS;/g) ?? []).length, 5);
    assert.equal((SHELL.match(/scrollRef\.current\?\.scrollTo\(/g) ?? []).length, 5, 'a new scrollTo must mark itself as the page\u2019s own');
    // Pass 2 again (X2-009): equal counts are not enough. EVERY scrollTo has its own stamp just before it.
    for (const m of SHELL.matchAll(/scrollRef\.current\?\.scrollTo\(/g)) {
      const before = SHELL.slice(Math.max(0, (m.index ?? 0) - 260), m.index ?? 0);
      assert.match(before, /ownScrollUntilRef\.current = Date\.now\(\) \+ OWN_SCROLL_MS;/, `the scrollTo at ${m.index} has no stamp before it`);
    }
  });
});
