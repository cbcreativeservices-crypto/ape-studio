/**
 * Lab menus: highlight the labs a learner's enrollments require (owner
 * 2026-11-29: "Yes, start the build"; spec
 * Downloads/2026-11-29_REQUIRED_LABS_HIGHLIGHT_PROPOSAL.md, all 5 HOLDs
 * accepted as written).
 *
 * Pins:
 *   1. a real certificate (Live Sound System Engineer) marks exactly every
 *      Audio Fundamentals tile plus its five Advanced tiles;
 *   2. a done lab drops its mark;
 *   3. lesson keys mark their many-lesson tile REQUIRED LESSONS (Miking B05 →
 *      the Sports & Broadcast family tile) until every one is done;
 *   4. no certificate / program → 'none'; a missing slug → 'unknown', never
 *      an empty set; loading / unreadable → 'unknown';
 *   5. the slug on the saved enrollment: an old bundle without one still
 *      loads, addBundle saves it, the backfill fills only what is missing and
 *      never writes over an unreadable copy;
 *   6. the screen: the pill, the frame, the spoken label, the two lines (and
 *      no "none required" wording), the existing tags untouched, no new
 *      selling words, and one source for the requirement → tile lookup.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped. */
const code = (p: string) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// ── module loading: extension-less relative imports; AsyncStorage a Map whose
// reads can be made to throw; supabase stubbed. ─────────────────────────────
const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__RLH_AS__ = AS;
g.__RLH_FAIL_READS__ = false;
const dataMod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const FAKE_AS = dataMod(`
  const s = globalThis.__RLH_AS__;
  export default {
    async getItem(k) { if (globalThis.__RLH_FAIL_READS__) throw new Error('storage read failed'); return s.has(k) ? s.get(k) : null; },
    async setItem(k, v) { s.set(k, String(v)); },
    async removeItem(k) { s.delete(k); },
    async getAllKeys() { return [...s.keys()]; },
    async multiRemove(ks) { for (const k of ks) s.delete(k); },
  };`);
const SUPABASE_STUB = dataMod(`export const supabase = {
  auth: { async getSession() { return { data: { session: null } }; } },
  async rpc() { return { data: null, error: null }; },
  from() { throw new Error('no table reads in this test'); },
};`);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const short = (url: string) => ({ url, shortCircuit: true });
    if (specifier === '@react-native-async-storage/async-storage') return short(FAKE_AS);
    if (specifier.endsWith('lib/supabase')) return short(SUPABASE_STUB);
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier) && context.parentURL) {
      for (const ext of ['.ts', '.tsx']) {
        const c = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(c))) return short(c.href);
      }
    }
    return nextResolve(specifier, context);
  },
});
g.__DEV__ = false;

const CORE = await import('../src/features/lab/requiredLabsCore.ts');
const PATH = await import('../src/screens/lab/learningPath.ts');
const REQS = await import('../src/data/labRequirements.ts');
const KEYS = await import('../src/features/lab/trainingLabKeys.ts');
const bundles = await import('../src/features/enrollment/enrolledBundlesStore.ts');

type Bundle = { kind: 'cert' | 'program' | 'subject'; slug?: string };
const marks = (bs: Bundle[], done: string[] = [], readState: 'loading' | 'unreadable' | 'read' = 'read') =>
  CORE.requiredLabMarks({ readState, bundles: bs, isDone: (k: string) => done.includes(k) });
const setOf = (m: ReturnType<typeof marks>) => {
  assert.equal(m.kind, 'set', `expected a set, got ${JSON.stringify(m)}`);
  return m as { kind: 'set'; required: ReadonlySet<string>; lessons: ReadonlySet<string> };
};
const FUNDAMENTALS_IDS = PATH.menuTiles('fundamentals').map(PATH.leafPathId);
const LSSE = 'cert-live-sound-system-engineer-v3';
const WIRELESS = 'cert-live-wireless-mic-systems-v3';

const settle = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
  await new Promise<void>((r) => setImmediate(r));
  for (let i = 0; i < 40; i++) await Promise.resolve();
};

describe('1. a real certificate marks exactly its tiles', () => {
  it('Live Sound System Engineer: every Fundamentals tile, plus Sound Systems, Phase, EQ Lab, Speaker Placement, Cable Dressing', () => {
    const m = setOf(marks([{ kind: 'cert', slug: LSSE }]));
    assert.deepEqual(
      [...m.required].sort(),
      [
        ...FUNDAMENTALS_IDS,
        'name:Sound Systems Lab',
        'name:Phase',
        'name:EQ Lab',
        'name:Speaker Placement & Coverage',
        'name:Cable Dressing & Installation',
      ].sort(),
    );
    assert.equal(m.lessons.size, 0, 'whole labs only: no REQUIRED LESSONS');
  });
  it('the Fundamentals set is every af_ Fundamentals tile: all 12 on the menu', () => {
    assert.equal(FUNDAMENTALS_IDS.length, 12);
    const keys = CORE.fundamentalsLeaves().map((l: { key?: string }) => l.key);
    assert.equal(keys.length, 12);
    for (const k of keys) assert.match(String(k), /^af_/);
  });
  it('tr_eq resolves to the EQ Lab tile (route EqLabHome)', () => {
    const hit = CORE.leafForRequirement('tr_eq');
    assert.equal(hit?.leaf.route, 'EqLabHome');
    assert.equal(hit?.leaf.name, 'EQ Lab');
  });
  it('a whole-lab requirement clears by the SAME key the tile’s ✓ reads (tileDoneKey), for every credential', () => {
    // EarLabScreen.tileDoneKey: leaf.key ?? trainingKeyFor(leaf.route). A
    // mismatch would keep REQUIRED on a tile that shows ✓ DONE.
    const tileDoneKey = (leaf: { key?: string; route?: string }) => leaf.key ?? (leaf.route ? KEYS.trainingKeyFor(leaf.route) : '');
    for (const reqs of Object.values(REQS.LAB_REQUIREMENTS_BY_SLUG) as { key: string }[][]) {
      for (const r of reqs) {
        if (CORE.isLessonKey(r.key)) continue;
        const hit = CORE.leafForRequirement(r.key);
        if (!hit) continue;
        assert.equal(tileDoneKey(hit.leaf), r.key, `${r.key} → ${hit.leaf.name}`);
      }
    }
  });
  it('a program counts like a certificate; two credentials share one mark per tile', () => {
    const one = setOf(marks([{ kind: 'cert', slug: LSSE }]));
    const two = setOf(marks([{ kind: 'cert', slug: LSSE }, { kind: 'program', slug: LSSE }, { kind: 'subject' }]));
    assert.deepEqual([...two.required].sort(), [...one.required].sort());
  });
  it('a credential with no lab requirements: only the Fundamentals rule applies', () => {
    const m = setOf(marks([{ kind: 'cert', slug: 'cert-no-such-credential-v3' }]));
    assert.deepEqual([...m.required].sort(), [...FUNDAMENTALS_IDS].sort());
  });
});

describe('2. a done lab drops its mark', () => {
  it('Phase done → Phase unmarked; af_amplitude done → its tile unmarked; the rest stay', () => {
    const m = setOf(marks([{ kind: 'cert', slug: LSSE }], ['tr_phase', 'af_amplitude', 'af_speaker_coverage']));
    assert.ok(!m.required.has('name:Phase'));
    assert.ok(!m.required.has('name:Understanding Level & Amplitude'));
    assert.ok(!m.required.has('name:Speaker Placement & Coverage'));
    assert.ok(m.required.has('name:Sound Systems Lab'));
    assert.ok(m.required.has('name:Foundations of Sound'));
    assert.equal(m.required.size, 17 - 3);
  });
  it('everything done → a set with nothing in it (still a set: the requirement is met)', () => {
    const all = CORE.requiredKeysFor([{ kind: 'cert', slug: LSSE }]);
    const m = setOf(marks([{ kind: 'cert', slug: LSSE }], all));
    assert.equal(m.required.size, 0);
  });
  it('requiredKeysFor lists exactly the keys behind the marks (the hook reads their done state)', () => {
    const keys = CORE.requiredKeysFor([{ kind: 'cert', slug: LSSE }, { kind: 'subject' }]);
    for (const k of ['tr_sound_systems', 'tr_phase', 'tr_eq', 'af_speaker_coverage', 'af_cable_install', 'af_amplitude']) assert.ok(keys.includes(k), k);
    assert.equal(new Set(keys).size, keys.length, 'no repeats');
    assert.deepEqual(CORE.requiredKeysFor([{ kind: 'subject' }]), []);
  });
});

describe('3. lesson keys mark their tile REQUIRED LESSONS', () => {
  it('Wireless Mic Systems (Miking B05) → the Sports & Broadcast family tile, REQUIRED LESSONS', () => {
    const reqs = REQS.labRequirementsFor(WIRELESS) as { key: string }[];
    assert.deepEqual(reqs.map((r) => r.key), ['mk_B05']);
    const hit = CORE.leafForRequirement('mk_B05');
    assert.equal(PATH.leafPathId(hit!.leaf), 'miking:broadcast');
    const m = setOf(marks([{ kind: 'cert', slug: WIRELESS }]));
    assert.ok(m.required.has('miking:broadcast'));
    assert.ok(m.lessons.has('miking:broadcast'));
    // the Fundamentals tiles are whole labs
    for (const id of FUNDAMENTALS_IDS) assert.ok(m.required.has(id) && !m.lessons.has(id), id);
  });
  it('the tile clears only when every required lesson on it is done', () => {
    assert.ok(!setOf(marks([{ kind: 'cert', slug: WIRELESS }], ['mk_B05'])).required.has('miking:broadcast'));
    // a credential with several lessons on one family tile
    const slug = Object.entries(REQS.LAB_REQUIREMENTS_BY_SLUG as Record<string, { key: string }[]>).find(([, rs]) => {
      const fams = rs.filter((r) => r.key.startsWith('mk_')).map((r) => PATH.leafPathId(CORE.leafForRequirement(r.key)!.leaf));
      return fams.some((f, i) => fams.indexOf(f) !== i);
    });
    assert.ok(slug, 'some credential needs two lessons from one Miking family');
    const [s, rs] = slug!;
    const byFam = new Map<string, string[]>();
    for (const r of rs.filter((x) => x.key.startsWith('mk_'))) {
      const f = PATH.leafPathId(CORE.leafForRequirement(r.key)!.leaf);
      byFam.set(f, [...(byFam.get(f) ?? []), r.key]);
    }
    const [fam, lessonKeys] = [...byFam].find(([, ks]) => ks.length > 1)!;
    const allButOne = lessonKeys.slice(1);
    assert.ok(setOf(marks([{ kind: 'cert', slug: s }], allButOne)).required.has(fam), 'one lesson left: still marked');
    assert.ok(!setOf(marks([{ kind: 'cert', slug: s }], lessonKeys)).required.has(fam), 'all done: cleared');
  });
  it('isLessonKey: mk_ / mxb_ / mxa_ / ear_ only', () => {
    for (const k of ['mk_B05', 'mxb_eq', 'mxa_qc', 'ear_frequency']) assert.ok(CORE.isLessonKey(k), k);
    for (const k of ['tr_eq', 'af_amplitude', 'af_cable_install']) assert.ok(!CORE.isLessonKey(k), k);
  });
});

describe('4. the three faces: none / unknown / set', () => {
  it('no certificate or program → none (nothing, or subjects only)', () => {
    assert.deepEqual(marks([]), { kind: 'none' });
    assert.deepEqual(marks([{ kind: 'subject' }]), { kind: 'none' });
  });
  it('a certificate / program missing its slug → unknown, never an empty or partial set', () => {
    assert.deepEqual(marks([{ kind: 'cert' }]), { kind: 'unknown', reason: 'noSlug' });
    assert.deepEqual(marks([{ kind: 'cert', slug: LSSE }, { kind: 'program' }]), { kind: 'unknown', reason: 'noSlug' });
  });
  it('enrollments loading or unreadable → unknown', () => {
    assert.deepEqual(marks([], [], 'loading'), { kind: 'unknown', reason: 'loading' });
    assert.deepEqual(marks([], [], 'unreadable'), { kind: 'unknown', reason: 'unreadable' });
    assert.deepEqual(marks([{ kind: 'cert', slug: LSSE }], [], 'loading'), { kind: 'unknown', reason: 'loading' });
  });
});

describe('5. the slug on the saved enrollment (HOLD 4)', () => {
  const fresh = () => {
    AS.clear();
    g.__RLH_FAIL_READS__ = false;
    bundles.resetLocal();
  };
  const saved = () => JSON.parse(AS.get('ape:enrolledBundles') ?? 'null') as Record<string, unknown>[];
  it('an old bundle without a slug still loads (and gets no slug field)', async () => {
    fresh();
    AS.set('ape:enrolledBundles', JSON.stringify([{ key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: true }]));
    bundles.getBundles();
    await settle();
    assert.deepEqual(bundles.getBundles(), [{ key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: true }]);
  });
  it('a saved slug is read back; a bad one is dropped', async () => {
    fresh();
    AS.set('ape:enrolledBundles', JSON.stringify([
      { key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false, slug: LSSE },
      { key: 'cert:B', kind: 'cert', name: 'B', topics: [2], loaded: false, slug: 42 },
    ]));
    bundles.getBundles();
    await settle();
    const [a, b] = bundles.getBundles();
    assert.equal(a.slug, LSSE);
    assert.ok(!('slug' in b));
  });
  it('addBundle saves the slug it is given, and none when it has none', async () => {
    fresh();
    bundles.addBundle('cert', 'Live Sound System Engineer', [1], LSSE);
    bundles.addBundle('subject', 'Acoustics', [2]);
    await settle();
    const s = saved();
    assert.equal(s[0].slug, LSSE);
    assert.ok(!('slug' in s[1]));
  });
  it('the backfill fills only certificates / programs that lack one, by kind and name', async () => {
    fresh();
    AS.set('ape:enrolledBundles', JSON.stringify([
      { key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false },
      { key: 'program:A', kind: 'program', name: 'A', topics: [1], loaded: false },
      { key: 'cert:B', kind: 'cert', name: 'B', topics: [1], loaded: false, slug: 'kept-b' },
      { key: 'subject:A', kind: 'subject', name: 'A', topics: [1], loaded: false },
      { key: 'cert:Gone', kind: 'cert', name: 'Gone', topics: [1], loaded: false },
    ]));
    bundles.getBundles();
    await settle();
    bundles.setBundleSlugs((kind: string, name: string) => (name === 'A' ? `${kind}-a` : name === 'B' ? 'new-b' : undefined));
    await settle();
    assert.deepEqual(saved().map((b) => [b.key, b.slug]), [
      ['cert:A', 'cert-a'],
      ['program:A', 'program-a'],
      ['cert:B', 'kept-b'],
      ['subject:A', undefined],
      ['cert:Gone', undefined],
    ]);
  });
  it('nothing to fill → nothing is written', async () => {
    fresh();
    const blob = JSON.stringify([{ key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false, slug: 'a' }]);
    AS.set('ape:enrolledBundles', blob);
    bundles.getBundles();
    await settle();
    AS.set('ape:enrolledBundles', 'sentinel');
    bundles.setBundleSlugs(() => 'x');
    await settle();
    assert.equal(AS.get('ape:enrolledBundles'), 'sentinel');
  });
  it('an UNREADABLE store is never written over by the backfill', async () => {
    fresh();
    const blob = JSON.stringify([{ key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false }]);
    AS.set('ape:enrolledBundles', blob);
    g.__RLH_FAIL_READS__ = true;
    bundles.getBundles();
    await settle();
    bundles.setBundleSlugs(() => 'x');
    await settle();
    assert.equal(AS.get('ape:enrolledBundles'), blob);
    g.__RLH_FAIL_READS__ = false;
  });
  it('every caller that knows the slug passes it', () => {
    const e = code('src/screens/enrollment/EnrollmentScreen.tsx');
    assert.match(e, /addBundle\('cert', name, topics, slug \|\| undefined\);/);
    assert.match(e, /addBundle\('program', name, topics, slug \|\| undefined\);/);
    assert.match(e, /addBundle\('subject', name, topics\);/, 'a subject has no slug');
    assert.match(e, /addWholeCert\(c\.name, c\.specializationTopics, c\.slug\)/);
    assert.match(e, /addWholeProgram\(p\.name, p\.requiredTopics, p\.slug\)/);
    for (const f of ['src/screens/awards/AwardsScreen.tsx', 'src/screens/courses/StudyAreaExplore.tsx']) {
      assert.match(code(f), /addBundle\(kind, c\.name, c\.topics, c\.slug \|\| undefined\);/, f);
    }
  });
  it('the Enrollments screen backfills once its catalog AND the stored bundles are read', () => {
    const e = code('src/screens/enrollment/EnrollmentScreen.tsx');
    assert.match(e, /if \(browseState !== 'ready' \|\| bundlesReadState !== 'read'\) return;/);
    assert.match(e, /setBundleSlugs\(\(kind, name\) => \(kind === 'cert' \? certSlug\.get\(name\) : kind === 'program' \? progSlug\.get\(name\) : undefined\)\);/);
  });
});

describe('6. the screen', () => {
  const s = code('src/screens/lab/EarLabScreen.tsx');
  const raw = read('src/screens/lab/EarLabScreen.tsx');
  it('the two lines, word for word; never "none required"', () => {
    assert.match(s, /export const REQUIRED_FUNDAMENTALS_LINE = 'Every Audio Fundamentals lab is required for your credentials\.';/);
    assert.match(s, /export const REQUIRED_UNKNOWN_LINE = "Couldn't check which labs your enrollments require\.";/);
    assert.doesNotMatch(raw, /none required|no labs required|nothing required|no required labs/i);
    // comments may explain the rule; the copy never says it
    assert.doesNotMatch(s, /none required|nothing required/i);
  });
  it('which line shows: the Fundamentals reason for a set on Fundamentals, the unknown line only when not loading', () => {
    assert.match(s, /reqMarks\.kind === 'set'\s*\? section === 'fundamentals'\s*\? REQUIRED_FUNDAMENTALS_LINE\s*: null\s*: reqMarks\.kind === 'unknown' && reqMarks\.reason !== 'loading'\s*\? REQUIRED_UNKNOWN_LINE\s*: null;/);
    assert.match(s, /\{requiredLine \? <Text style=\{\[styles\.requiredLine, wide && readingText\]\}>\{requiredLine\}<\/Text> : null\}/);
    assert.match(s, /requiredLine: \{[^}]*borderLeftWidth: 2,\s*borderLeftColor: colors\.blue,/);
  });
  it('the pill: UP NEXT’s shape in blue; REQUIRED / REQUIRED LESSONS', () => {
    assert.match(s, /REQUIRED_PILL: Readonly<Record<'whole' \| 'lessons', string>> = \{ whole: 'REQUIRED', lessons: 'REQUIRED LESSONS' \};/);
    assert.match(s, /requiredPill: \{\s*alignSelf: 'flex-start',[^}]*color: colors\.blue,\s*borderWidth: 1,\s*borderColor: colors\.blue,\s*borderRadius: 4,/);
  });
  it('the thin blue frame goes on the tile through GlassTile’s style prop (GlassTile untouched)', () => {
    assert.match(s, /style=\{req \? \[style, styles\.tileRequired\] : style\}/);
    assert.match(s, /tileRequired: \{\s*borderWidth: 1\.5,\s*borderColor: colors\.blue,/);
  });
  it('the spoken label adds the requirement after the step / Start here / Up next', () => {
    assert.match(s, /\$\{path\?\.upNext \? 'Up next\. ' : ''\}\$\{req \? REQUIRED_SAID\[req\] : ''\}/);
    assert.match(s, /whole: 'Required for your enrollment\. ',\s*lessons: 'Required lessons for your enrollment\. ',/);
  });
  it('both views carry it, from one rule; a PLANNED tile never does', () => {
    assert.match(s, /onPress=\{\(\) => openLeaf\(leaf, sec\.key\)\}\s*required=\{requiredOf\(leaf\)\}/);
    assert.match(s, /onOpen=\{\(leaf\) => openLeaf\(leaf, section\)\}\s*required=\{requiredOf\}/);
    assert.match(s, /required=\{required\(leaf\)\}/);
    assert.match(s, /const req = dev \? null : \(required \?\? null\);/);
    assert.match(s, /const reqMarks = useRequiredLabMarks\(\);/);
  });
  it('the existing tags stay exactly as they were, and REQUIRED sits beside them', () => {
    assert.match(s, /\) : \(\s*<>\{leaf\.startHere \? <Text style=\{styles\.startHere\}>START HERE<\/Text> : null\}<\/>\s*\)\}/);
    assert.match(s, /\{upNext \? <Text style=\{styles\.upNext\}>UP NEXT<\/Text> : null\}\s*\{after\}/);
    assert.match(s, /<Text style=\{styles\.tileTagLock\}>🔒 MEMBERS<\/Text>/);
    assert.match(s, /<Text style=\{styles\.doneTag\}>✓ DONE<\/Text>/);
    assert.match(s, /<Text style=\{styles\.freeTag\}>FREE<\/Text>/);
    // nothing reorders and nothing locks on a requirement
    assert.doesNotMatch(s, /req[A-Za-z]*\s*&&\s*locked|locked=\{[^}]*req/);
    assert.match(s, /const pathLeaves = useMemo\(\(\) => \(section \? learningPathLeaves\(section\) : \[\]\), \[section\]\);/);
  });
  it('no new selling words: the required copy names the enrollment only', () => {
    const copy = [
      'Every Audio Fundamentals lab is required for your credentials.',
      "Couldn't check which labs your enrollments require.",
      'REQUIRED', 'REQUIRED LESSONS', 'Required for your enrollment. ', 'Required lessons for your enrollment. ',
    ];
    for (const c of copy) assert.doesNotMatch(c, /free|member|unlock|upgrade|join|subscribe|preview/i, c);
  });
  it('one source: labRequirementList imports the lookups from requiredLabsCore and keeps no copy', () => {
    const l = code('src/features/lab/labRequirementList.ts');
    assert.match(l, /import \{ fundamentalsLeaves, leafForRequirement \} from '\.\/requiredLabsCore';/);
    assert.doesNotMatch(l, /function (leafForRequirement|leafByKey|fundamentalsLeaves|leavesOf)\(/);
    const c = code('src/features/lab/requiredLabsCore.ts');
    assert.match(c, /import \{ leafPathId \} from '\.\.\/\.\.\/screens\/lab\/learningPath';/);
    assert.doesNotMatch(c, /from 'react'/, 'the core is React-free');
  });
  it('the hook only reads: bundles + their read state + the done record', () => {
    const h = code('src/features/lab/requiredLabs.ts');
    assert.match(h, /const keys = useMemo\(\(\) => requiredKeysFor\(bundles\), \[bundles\]\);/);
    assert.match(h, /const done = useLabKeysDone\(keys\);/);
    assert.match(h, /const readState = useBundlesReadState\(\);/);
    assert.doesNotMatch(h, /addBundle|setBundleSlugs|mark[A-Z]\w*\(/);
  });
});
