/**
 * Phase 6, steps 2 to 11 (owner's go 2026-12-15, must-do D89; fixer P6):
 * the Pro Audio Safety Lab and Grounding & Electrical Fundamentals are wired
 * into the app behind a hidden-until-approved switch.
 *
 *   1. THE SWITCH: one constant, false; DEV and the preview switch show the
 *      subject; a STORE user's menu, counts and learning path are unchanged.
 *   2. THE MENU (shown): a 4th Audio Fundamentals subject "Safety &
 *      Electrical", after Signal, Safety first, Grounding second, free, plain
 *      glass tiles.
 *   3. THE LEARNING PATH (shown): Audio Connectors, Safety, Grounding, Gain.
 *   4. CREDIT: one unit per counted page; reference pages are not units; the
 *      static LAB_UNITS entries; a missing server row keeps the finished lab
 *      unsent and retried; nothing here writes to the server.
 *   5. WHAT'S LEFT: both labs' recap and next lab, and the lab before them.
 *   6. GUIDES: the real app only mounts the route components (guides on).
 *   7. THE SUBTITLE of Grounding is drawn on its first (rack) page (D5).
 *   8. The other registration lists.
 *   9. The seed files: written, not run, inactive rows.
 *
 * This process is the STORE state (`__DEV__` false, no preview switch). The
 * shown state is read from a second process with the preview switch on.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped. */
const code = (p: string) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(spec) && ctx.parentURL) {
      for (const ext of ['.ts', '.tsx']) {
        const c = new URL(spec + ext, ctx.parentURL);
        if (existsSync(fileURLToPath(c))) return { url: c.href, shortCircuit: true };
      }
    }
    return next(spec, ctx);
  },
});

// ── the STORE state: no dev flag, no preview switch ─────────────────────────
const g = globalThis as Record<string, unknown>;
g.__DEV__ = false;
delete process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW;
// Node has no `require` in an ES module; Metro does (the calculator count's lazy read).
g.require = createRequire(join(ROOT, 'src/screens/lab/labCatalog.ts'));

const GATE = await import('../src/screens/lab/safetyElectricalGate.ts');
const CAT = await import('../src/screens/lab/labCatalog.ts');
const PATH = await import('../src/screens/lab/learningPath.ts');
const END = await import('../src/features/lab/labEndContent.ts');
const G_UNITS = await import('../src/screens/lab/grounding/units.ts');
const S_UNITS = await import('../src/screens/lab/safety/units.ts');

type Shown = {
  visible: boolean;
  fundamentals: { id: string; name: string; labs: { name: string; route: string; key?: string; member?: boolean; blurb: string }[] }[];
  path: string[];
  gaps: { unplaced: string[]; absent: string[]; repeated: string[] };
  counts: Record<string, string>;
  total: number;
  gate: Record<string, [boolean, string | null]>;
  connectorNext: string;
};

/** The same reads in a second process with the preview switch on (the catalog is built once, at import). */
function readShown(): Shown {
  const script = `
    import { existsSync } from 'node:fs';
    import { createRequire, registerHooks } from 'node:module';
    import { fileURLToPath } from 'node:url';
    registerHooks({
      resolve(spec, ctx, next) {
        if (spec.startsWith('.') && !/\\.[cm]?[jt]sx?$|\\.json$/.test(spec) && ctx.parentURL) {
          for (const ext of ['.ts', '.tsx']) {
            const c = new URL(spec + ext, ctx.parentURL);
            if (existsSync(fileURLToPath(c))) return { url: c.href, shortCircuit: true };
          }
        }
        return next(spec, ctx);
      },
    });
    globalThis.__DEV__ = false;
    globalThis.require = createRequire(process.cwd() + '/src/screens/lab/labCatalog.ts');
    const CAT = await import('./src/screens/lab/labCatalog.ts');
    const PATH = await import('./src/screens/lab/learningPath.ts');
    const END = await import('./src/features/lab/labEndContent.ts');
    const counts = {};
    for (const c of CAT.LAB_CATEGORIES) counts[c.id] = CAT.categoryCountLabel(c);
    const gate = {};
    for (const r of ['ProAudioSafetyLab', 'GroundingElectricalLab']) gate[r] = [CAT.isMemberOnlyLabRoute(r), CAT.labRouteName(r) ?? null];
    process.stdout.write(JSON.stringify({
      visible: CAT.safetyElectricalVisible(),
      fundamentals: CAT.sectionCategories('fundamentals').map((c) => ({ id: c.id, name: c.name, labs: CAT.categoryEntries(c).map((l) => ({ name: l.name, route: l.route, key: l.key, member: l.member, blurb: l.blurb })) })),
      path: PATH.learningPathLeaves('fundamentals').map((l) => l.name),
      gaps: PATH.learningPathGaps('fundamentals'),
      counts,
      total: CAT.totalLabCount(),
      gate,
      connectorNext: END.labEndContentFor('connector-select').next.route,
    }));
  `;
  const out = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: ROOT,
    env: { ...process.env, EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW: '1' },
    encoding: 'utf8',
  });
  assert.equal(out.status, 0, out.stderr);
  return JSON.parse(out.stdout) as Shown;
}
const SHOWN = readShown();

const SAFETY = { name: 'Pro Audio Safety Lab', route: 'ProAudioSafetyLab', key: 'af_pro_audio_safety', labId: 'pro-audio-safety', screen: 'src/screens/lab/safety/SafetyLabScreen.tsx' };
const GROUNDING = { name: 'Grounding & Electrical Fundamentals', route: 'GroundingElectricalLab', key: 'af_grounding_electrical', labId: 'grounding-electrical', screen: 'src/screens/lab/grounding/GroundingElectricalLabScreen.tsx' };
const BOTH = [SAFETY, GROUNDING];

const SPEC_12 = [
  'Understanding Level & Amplitude', 'Foundations of Sound', 'Sound Playground', 'Microphone Principles', 'Wave Physics Laboratory',
  'Visual Audio Analysis', 'Signal Chain Builder', 'Cable & Connector Fundamentals', 'Audio Connectors & Cable Selection',
  'Gain Staging', 'Digital Audio Systems', 'Signal Detective',
];

describe('1. the hidden-until-approved switch', () => {
  it('one constant, false, with the house rule: the constant, or DEV, or the one preview switch', () => {
    const src = code('src/screens/lab/safetyElectricalGate.ts');
    assert.match(src, /^export const SAFETY_ELECTRICAL_PUBLIC = false;/m);
    assert.match(src, /export function safetyElectricalVisible\(\): boolean \{\s*return \(\s*SAFETY_ELECTRICAL_PUBLIC \|\|\s*\(typeof __DEV__ !== 'undefined' && __DEV__\) \|\|\s*process\.env\.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW === '1'\s*\);\s*\}/);
    assert.doesNotMatch(src, /\bimport\b/, 'no imports: labEndContent and labCatalog can both read it');
    assert.equal(GATE.SAFETY_ELECTRICAL_PUBLIC, false);
  });
  it('labCatalog carries it like MIKING_PUBLIC (a re-export), and the whole SUBJECT sits inside it', () => {
    const src = code('src/screens/lab/labCatalog.ts');
    assert.match(src, /export \{ SAFETY_ELECTRICAL_PUBLIC, safetyElectricalVisible \} from '\.\/safetyElectricalGate';/);
    assert.equal(CAT.SAFETY_ELECTRICAL_PUBLIC, false);
    const gate = src.indexOf('...(safetyElectricalVisible()');
    const close = src.indexOf('\n    : []),', gate);
    const block = src.slice(gate, close);
    assert.ok(gate > 0 && close > gate);
    assert.match(block, /id: 'safetyelectrical',/);
    for (const lab of BOTH) assert.ok(block.includes(`route: '${lab.route}' as const, key: '${lab.key}'`), lab.name);
    // Nowhere else: no row, no key, no subject outside the switch.
    const outside = src.slice(0, gate) + src.slice(close);
    assert.doesNotMatch(outside, /safetyelectrical|ProAudioSafetyLab|GroundingElectricalLab|af_pro_audio_safety|af_grounding_electrical|Safety & Electrical/);
  });
  it('the switch answers false here (store state) and true with DEV or with the preview switch', () => {
    assert.equal(GATE.safetyElectricalVisible(), false);
    g.__DEV__ = true;
    assert.equal(GATE.safetyElectricalVisible(), true, 'DEV');
    g.__DEV__ = false;
    process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW = '1';
    assert.equal(GATE.safetyElectricalVisible(), true, 'the preview switch');
    delete process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW;
    assert.equal(GATE.safetyElectricalVisible(), false);
    assert.equal(SHOWN.visible, true, 'the second process is the shown state');
  });

  describe('a STORE user sees nothing of it, and every count is what it was', () => {
    it('no subject and no row: absent, never greyed or empty', () => {
      assert.equal(CAT.getCategory('safetyelectrical'), undefined);
      assert.deepEqual(CAT.sectionCategories('fundamentals').map((c) => c.id), ['sound', 'acoustics', 'signal']);
      const leaves = CAT.LAB_CATEGORIES.flatMap((c) => CAT.categoryLeaves(c));
      for (const lab of BOTH) {
        assert.equal(leaves.filter((l) => l.route === lab.route || l.key === lab.key || l.name === lab.name).length, 0, lab.name);
        assert.equal(CAT.labRouteName(lab.route), undefined, 'no lab name for the membership sheet');
        assert.equal(CAT.isMemberOnlyLabRoute(lab.route), false, 'the route itself stays free');
      }
      assert.equal(leaves.filter((l) => l.status === 'development').length, 0, 'no placeholder row');
    });
    it('12 Fundamentals labs on the menu, 12 with an af_ key, 53 Advanced', () => {
      assert.equal(PATH.menuTiles('fundamentals').length, 12);
      assert.equal(PATH.menuTiles('fundamentals').filter((l) => /^af_/.test(String(l.key))).length, 12);
      assert.equal(PATH.menuTiles('training').length, 53);
    });
    it('every subject count is the shown state’s minus the one hidden subject; the grand total is 2 lower', () => {
      const now: Record<string, string> = {};
      for (const c of CAT.LAB_CATEGORIES) now[c.id] = CAT.categoryCountLabel(c);
      const { safetyelectrical, ...rest } = SHOWN.counts;
      assert.equal(safetyelectrical, '2 Labs');
      assert.deepEqual(now, rest);
      assert.deepEqual([now.sound, now.acoustics, now.signal], ['4 Labs', '1 Lab', '7 Labs'], 'the three Fundamentals subjects, as before');
      assert.equal(CAT.totalLabCount(), SHOWN.total - 2);
    });
    it('the learning path is the same twelve, in the same order; the two entries are skipped', () => {
      assert.deepEqual(PATH.learningPathLeaves('fundamentals').map((l) => l.name), SPEC_12);
      assert.deepEqual(PATH.learningPathGaps('fundamentals'), { unplaced: [], absent: BOTH.map((l) => `name:${l.name}`), repeated: [] });
    });
    it('no UP NEXT card points at a hidden lab', () => {
      for (const id of Object.keys(END.LAB_END_CONTENT)) {
        if (BOTH.some((l) => l.labId === id)) continue; // the hidden labs' own end screens
        const next = END.labEndContentFor(id).next;
        assert.ok(!BOTH.some((l) => l.route === next?.route), `${id} points at ${next?.route}`);
      }
      assert.equal(END.labEndContentFor('connector-select').next?.route, 'GainLabHome');
    });
  });
});

describe('2. the Labs menu, shown (DEV and the preview channel)', () => {
  it('a 4th Audio Fundamentals subject, Safety & Electrical, after Signal', () => {
    assert.deepEqual(SHOWN.fundamentals.map((c) => c.id), ['sound', 'acoustics', 'signal', 'safetyelectrical']);
    assert.equal(SHOWN.fundamentals[3].name, 'Safety & Electrical');
  });
  it('Safety first, Grounding second, each with its permanent key', () => {
    assert.deepEqual(SHOWN.fundamentals[3].labs.map((l) => [l.name, l.route, l.key]), BOTH.map((l) => [l.name, l.route, l.key]));
  });
  it('free for everyone: no member flag, and the route gate agrees', () => {
    for (const l of SHOWN.fundamentals[3].labs) assert.equal(l.member, undefined, l.name);
    assert.deepEqual(SHOWN.gate, { ProAudioSafetyLab: [false, SAFETY.name], GroundingElectricalLab: [false, GROUNDING.name] });
  });
  it('plain glass tiles: no tile art for either lab, and no blurb too long for a tile', () => {
    const art = read('src/screens/lab/labTileArt.ts');
    for (const lab of BOTH) assert.ok(!art.includes(`'${lab.name}'`), `${lab.name} has no tile art (D15)`);
    for (const l of SHOWN.fundamentals[3].labs) assert.ok(l.blurb.length <= 60, `${l.name}: ${l.blurb.length} characters`);
  });
  it('each row’s words are the lab’s own subtitle (no new learner line on the tile)', () => {
    assert.ok(read(GROUNDING.screen).includes(`export const GROUNDING_LAB_SUBTITLE = '${SHOWN.fundamentals[3].labs[1].blurb}';`));
    assert.ok(read(SAFETY.screen).includes(`subtitle="${SHOWN.fundamentals[3].labs[0].blurb}"`));
  });
  it('counts: 14 Fundamentals tiles while shown', () => {
    assert.equal(SHOWN.fundamentals.flatMap((c) => c.labs).length, 14);
  });
});

describe('3. the learning path, shown', () => {
  it('Audio Connectors, then Safety, then Grounding, then Gain Staging; nothing unplaced', () => {
    const want = [...SPEC_12.slice(0, 9), SAFETY.name, GROUNDING.name, ...SPEC_12.slice(9)];
    assert.deepEqual(SHOWN.path, want);
    assert.deepEqual(SHOWN.gaps, { unplaced: [], absent: [], repeated: [] });
  });
  it('while shown, Audio Connectors & Cable Selection’s UP NEXT is the Safety lab', () => {
    assert.equal(SHOWN.connectorNext, 'ProAudioSafetyLab');
  });
});

describe('4. credit', () => {
  it('Grounding: one unit per page, p1 to p13', () => {
    assert.equal(G_UNITS.GROUNDING_LAB_KEY, 'af_grounding_electrical');
    assert.equal(G_UNITS.GROUNDING_PAGE_COUNT, 13);
    assert.deepEqual([...G_UNITS.GROUNDING_CREDIT_UNITS], Array.from({ length: 13 }, (_, i) => `p${i + 1}`));
  });
  it('Safety: p1 to p15 and p18; the reference pages 16 and 17 are not units', () => {
    assert.equal(S_UNITS.SAFETY_LAB_KEY, 'af_pro_audio_safety');
    assert.equal(S_UNITS.SAFETY_PAGE_COUNT, 18);
    assert.deepEqual([...S_UNITS.SAFETY_REFERENCE_PAGES], [16, 17]);
    assert.deepEqual([...S_UNITS.SAFETY_CREDIT_UNITS], [...Array.from({ length: 15 }, (_, i) => `p${i + 1}`), 'p18']);
  });
  it('the page counts in units.ts are the labs’ real pages (and the reference pages are the two reading pages)', () => {
    const nums = (files: string[]) => files.flatMap((f) => [...read(f).matchAll(/\bnum: ([A-Za-z0-9_]+),/g)].map((m) => m[1]));
    const gp = 'src/screens/lab/grounding/pages/';
    assert.equal(nums([`${gp}groupA.ts`, `${gp}groupB.ts`, `${gp}groupC.ts`, GROUNDING.screen]).length, G_UNITS.GROUNDING_PAGE_COUNT);
    const sp = 'src/screens/lab/safety/pages/';
    const safety = nums([`${sp}groupA.ts`, `${sp}groupB.ts`, `${sp}groupC.ts`, `${sp}groupD.ts`]);
    assert.equal(safety.length, S_UNITS.SAFETY_PAGE_COUNT);
    assert.ok(safety.includes('16') && safety.includes('17'));
    assert.match(read(`${sp}SafetyAssessmentPage.tsx`), /export const ASSESSMENT_NUM = 18;/);
    assert.match(read(`${sp}SafetyInspectorPage.tsx`), /export const INSPECTOR_NUM = 15;/);
    for (const screen of [GROUNDING.screen, SAFETY.screen]) assert.match(code(screen), /if \(__DEV__ && \w+_PAGES\.length !== \w+_PAGE_COUNT\) \{\s*throw new Error\(/, 'the screen dev-checks the count');
  });
  it('both units.ts stay pure data: no imports at all', () => {
    for (const f of ['src/screens/lab/grounding/units.ts', 'src/screens/lab/safety/units.ts']) assert.doesNotMatch(code(f), /\bimport\b|\brequire\(/, f);
  });
  it('labCompletion: both keys in LabKey, both unit lists STATIC in LAB_UNITS (the boot retry covers them)', () => {
    const src = code('src/features/lab/labCompletion.ts');
    assert.match(src, /import \{ GROUNDING_CREDIT_UNITS \} from '\.\.\/\.\.\/screens\/lab\/grounding\/units';/);
    assert.match(src, /import \{ SAFETY_CREDIT_UNITS \} from '\.\.\/\.\.\/screens\/lab\/safety\/units';/);
    assert.match(src, /\| 'af_pro_audio_safety'\s*\| 'af_grounding_electrical';/);
    const table = src.slice(src.indexOf('export const LAB_UNITS'), src.indexOf('\n};', src.indexOf('export const LAB_UNITS')));
    assert.match(table, /\n  af_pro_audio_safety: SAFETY_CREDIT_UNITS,/);
    assert.match(table, /\n  af_grounding_electrical: GROUNDING_CREDIT_UNITS,/);
  });
  it('each lab screen: registers its units, banks a page’s unit from onPageDone, back-fills from this device’s pages, and hands the shell its credit key', () => {
    const G = code(GROUNDING.screen);
    assert.match(G, /registerLabUnits\(GROUNDING_LAB_KEY, GROUNDING_CREDIT_UNITS\);/);
    assert.match(G, /void loadPagedProgress\(GROUNDING_LAB_ID\)\.then\(\(p\) => \{\s*if \(!alive\) return;\s*for \(const i of p\.completed\) if \(i < GROUNDING_PAGE_COUNT\) markLabUnit\(GROUNDING_LAB_KEY, `p\$\{i \+ 1\}`\);/);
    assert.match(G, /const onPageDone = useCallback\(\(index: number\) => \{\s*markLabUnit\(GROUNDING_LAB_KEY, `p\$\{index \+ 1\}`\);\s*\}, \[\]\);/);
    assert.match(G, /onPageDone=\{onPageDone\}\s*creditLabKey=\{GROUNDING_LAB_KEY\}/);
    const S = code(SAFETY.screen);
    assert.match(S, /registerLabUnits\(SAFETY_LAB_KEY, SAFETY_CREDIT_UNITS\);/);
    assert.match(S, /onPageDone=\{onPageDone\}\s*creditLabKey=\{SAFETY_LAB_KEY\}/);
    // Safety: a reference page is never banked, by either path.
    assert.match(S, /export function safetyCreditUnit\(index: number\): string \| undefined \{\s*const unit = `p\$\{index \+ 1\}`;\s*return SAFETY_CREDIT_UNITS\.includes\(unit\) \? unit : undefined;\s*\}/);
    assert.equal((S.match(/const unit = safetyCreditUnit\((?:i|index)\);\s*if \(unit\) markLabUnit\(SAFETY_LAB_KEY, unit\);/g) ?? []).length, 2, 'onPageDone and the back-fill');
    assert.equal((S.match(/markLabUnit\(/g) ?? []).length, 2, 'no other banking call');
  });
  it('a page’s unit comes only from the shell’s onPageDone (the page’s own done rule): no lesson page banks credit itself', () => {
    // Lesson pages are other fixers' files; this pins only that credit has ONE door.
    for (const dir of ['src/screens/lab/grounding/pages', 'src/screens/lab/safety/pages']) {
      const files = readdirSync(join(ROOT, dir)).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`);
      assert.ok(files.length > 10, dir);
      for (const f of files) assert.doesNotMatch(code(f), /markLabUnit|features\/lab\/labCompletion/, f);
    }
  });
  it('NO SERVER ROW YET: a rejected call (lab_not_found) leaves the lab unsent, and every boot retries it', () => {
    const src = code('src/features/lab/labCompletion.ts');
    const fire = src.slice(src.indexOf('async function fireCompleteOnce'), src.indexOf('async function retryUnsent'));
    // An error answer returns BEFORE the lab is added to `sent`.
    const err = fire.indexOf('if (error) {');
    const ret = fire.indexOf('return;', err);
    const sent = fire.indexOf('sent.add(labKey);');
    assert.ok(err > 0 && ret > err && sent > ret, 'error → return, before sent.add');
    assert.match(fire, /if \(isLabCreditSent\(labKey\)\) return;/);
    assert.match(fire, /catch \{\s*\}/, 'a network error is swallowed: still unsent');
    // The retry covers every static key, at boot, with no lab screen mounted.
    assert.match(src, /async function retryUnsent\(\): Promise<void> \{\s*const keys = \[\.\.\.Object\.keys\(LAB_UNITS\), /);
    // The server refuses a missing AND an inactive row (Comp A's read-only check, 2026-11-29).
    const check = read('docs/labs/grounding-electrical/SERVER_CHECK_RESULTS_2026_11_29.md');
    assert.match(check, /an inactive row raises `lab_not_found` too/);
  });
  it('nothing in this wiring talks to the server: the only call is labCompletion’s existing mark_lab_complete', () => {
    for (const f of [GROUNDING.screen, SAFETY.screen, 'src/screens/lab/grounding/units.ts', 'src/screens/lab/safety/units.ts', 'src/screens/lab/safetyElectricalGate.ts', 'src/screens/lab/learningPath.ts', 'src/features/lab/labEndContent.ts']) {
      assert.doesNotMatch(code(f), /supabase|\.rpc\(|fetch\(/, f);
    }
    assert.equal((code('src/features/lab/labCompletion.ts').match(/supabase\.rpc\('mark_lab_complete'/g) ?? []).length, 1);
  });
});

describe('5. the what’s-left screen', () => {
  const words = (s: string) => s.split(/\s+/).length;
  for (const lab of BOTH) {
    it(`${lab.name}: 5 recap lines of knowledge, each 30 words at most, house wording`, () => {
      const c = END.LAB_END_CONTENT[lab.labId];
      assert.ok(c, 'keyed by the PagedLab id');
      assert.ok(read(lab.screen).includes(`_LAB_ID = '${lab.labId}';`));
      const recap = c.recap!;
      assert.equal(recap.length, 5);
      assert.equal(new Set(recap).size, 5);
      for (const l of recap) {
        assert.ok(words(l) <= 30, `${words(l)} words: ${l}`);
        assert.doesNotMatch(l, /[—–]/, 'no long dash');
        assert.doesNotMatch(l, /["']/, 'curly quotes only');
        assert.doesNotMatch(l, /\brecommend(?!ed daily dose)/i, '"suggest", not "recommend" (the dose is the model’s own name for it)');
        assert.doesNotMatch(l, /\byou(?:'ll|’ll| will| can)\b|\bquiz\b|\b\d+ of \d+\b/i);
        assert.match(l, /\.$/);
      }
    });
  }
  it('the chain: Safety, then Grounding, then Gain Staging, each named as the menu names it', () => {
    assert.deepEqual(END.LAB_END_CONTENT['pro-audio-safety'].next, { route: 'GroundingElectricalLab', title: GROUNDING.name, why: 'how electricity, power and grounding behave in an audio system' });
    assert.deepEqual(END.LAB_END_CONTENT['grounding-electrical'].next, { route: 'GainLabHome', title: 'Gain Staging', why: 'healthy levels at every stage of the chain, from input to output' });
    for (const c of [END.LAB_END_CONTENT['pro-audio-safety'], END.LAB_END_CONTENT['grounding-electrical'], { next: END.SAFETY_ELECTRICAL_PREVIOUS_NEXT['connector-select'] }]) {
      const why = c.next!.why!;
      assert.ok(words(why) <= 16 && /^[a-z]/.test(why) && !/\.$/.test(why), why);
    }
  });
  it('the lab before them: Gain Staging on a store build, the Safety lab while the subject shows', () => {
    assert.equal(END.LAB_END_CONTENT['connector-select'].next!.route, 'GainLabHome', 'the stored entry is the store’s');
    assert.equal(END.labEndContentFor('connector-select', false).next!.route, 'GainLabHome');
    assert.deepEqual(END.labEndContentFor('connector-select', true).next, { route: 'ProAudioSafetyLab', title: SAFETY.name, why: 'protecting people, hearing and equipment on every job' });
    assert.deepEqual(END.labEndContentFor('connector-select', true).recap, END.LAB_END_CONTENT['connector-select'].recap, 'only the next lab changes');
    assert.deepEqual(Object.keys(END.SAFETY_ELECTRICAL_PREVIOUS_NEXT), ['connector-select']);
    assert.deepEqual(END.labEndContentFor('no-such-lab', true), {});
    assert.match(code('src/features/lab/labEndContent.ts'), /export function labEndContentFor\(labId: string \| undefined, shown: boolean = safetyElectricalVisible\(\)\): LabEndContent \{/);
  });
});

describe('6. guides are on in the real app', () => {
  const NAV = read('src/navigation/RootNavigator.tsx');
  const pairs = [
    { ...GROUNDING, routeComponent: 'GroundingElectricalLabRoute', screenName: 'GroundingElectricalLabScreen', pages: 'GROUNDING_PAGES' },
    { ...SAFETY, routeComponent: 'ProAudioSafetyLabRoute', screenName: 'SafetyLabScreen', pages: 'SAFETY_PAGES' },
  ];
  for (const lab of pairs) {
    it(`${lab.name}: the navigator mounts only the route component, which always asks for the guide pages`, () => {
      const mounts = [...NAV.matchAll(new RegExp(`require\\('[^']+'\\)\\.(${lab.routeComponent}|${lab.screenName})\\b`, 'g'))].map((m) => m[1]);
      assert.deepEqual(mounts, [lab.routeComponent]);
      const S = code(lab.screen);
      assert.match(S, new RegExp(`export function ${lab.routeComponent}\\(\\) \\{\\s*return <${lab.screenName} guidePreview />;\\s*\\}`));
      assert.match(S, new RegExp(`const ${lab.pages}_GUIDE: PageDef\\[\\] = withGuidePreview\\(${lab.pages}\\);`));
      assert.match(S, new RegExp(`pages=\\{guidePreview \\? ${lab.pages}_GUIDE : ${lab.pages}\\}`));
      // The Labs-menu row opens that same route.
      assert.ok(SHOWN.fundamentals[3].labs.some((l) => l.route === lab.route));
    });
  }
  it('the guide switch turns every page’s walk on, and the four harness aliases still open', () => {
    assert.match(code('src/screens/lab/grounding/pages/groupTypes.ts'), /createElement\(Inner, \{ ctx, walkHost: true \}\)/);
    const W = read('src/dev/webPreviews.tsx');
    for (const line of [
      'GroundingElectricalLab: GroundingElectricalLabScreen as ComponentType,',
      'SafetyLab: SafetyLabScreen as ComponentType,',
      'GroundingElectricalLabGuide: GroundingElectricalLabGuide as ComponentType,',
      'SafetyLabGuide: SafetyLabGuide as ComponentType,',
    ]) assert.ok(W.includes(line), line);
  });
});

describe('7. Grounding’s subtitle is shown (owner’s answer D5)', () => {
  const S = code(GROUNDING.screen);
  it('Lesson 1 is a rack page, which the shell gives no subtitle line, so the screen draws it above the rack', () => {
    assert.match(code('src/screens/lab/kit/PagedLab.tsx'), /def\.rack \? \(\s*<View style=\{styles\.rackFill\}>/, 'the shell’s rack branch has no subtitle');
    assert.match(S, /function Lesson01WithSubtitle\(\{ ctx, walkHost = false \}: \{ ctx: PageCtx; walkHost\?: boolean \}\) \{\s*return \(\s*<View style=\{styles\.firstPage\}>\s*<Text style=\{styles\.subtitle\}>\{GROUNDING_LAB_SUBTITLE\}<\/Text>\s*<View style=\{styles\.firstPageRack\}>\s*<Lesson01Page ctx=\{ctx\} walkHost=\{walkHost\} \/>/);
    assert.match(S, /Component: Lesson01WithSubtitle,\s*manualDone: true,\s*rack: true,/);
    assert.match(S, /subtitle=\{GROUNDING_LAB_SUBTITLE\}/, 'the shell is handed the same words');
  });
  it('in the shell’s own subtitle type (12.5 pt, at least the 9 pt floor), the rack keeping the rest of the height', () => {
    assert.match(S, /subtitle: \{ color: colors\.textSub, fontFamily: fonts\.barlowRegular, fontSize: 12\.5, marginBottom: 2, paddingHorizontal: 16, paddingTop: 6 \},/);
    assert.match(code('src/screens/lab/kit/PagedLab.tsx'), /subtitle: \{ color: colors\.textSub, fontFamily: fonts\.barlowRegular, fontSize: 12\.5, marginBottom: 2 \},/);
    assert.match(S, /firstPage: \{ flex: 1 \},\s*firstPageRack: \{ flex: 1 \},/);
  });
});

describe('8. the other registration lists', () => {
  it('exposure check-in: both lab routes are audio routes (step 1)', () => {
    assert.match(read('src/features/audio/ExposureCheckin.tsx'), /'GroundingElectricalLab', 'ProAudioSafetyLab',/);
  });
  it('"We’re updating our audio": neither lab is listed (Grounding’s sounds are made in the app, D11; Safety has no sound, S7)', () => {
    const src = code('src/features/audio/audioReplacement.ts');
    assert.doesNotMatch(src, /GroundingElectricalLab|ProAudioSafetyLab/);
  });
  it('lab term popup: both labs on HOLD (no popup, no new learner text)', () => {
    const src = read('src/features/intro/labTermIntroData.ts');
    assert.match(src, /\n  ProAudioSafetyLab: \{ status: 'hold', lab: "Pro Audio Safety Lab", candidates: \[\], suggested: null \},/);
    assert.match(src, /\n  GroundingElectricalLab: \{ status: 'hold', lab: "Grounding & Electrical Fundamentals", candidates: \["Ground loop", "Equipment Grounding Conductor", "GFCI"\], suggested: null \},/);
  });
  it('the decision logs say where each lab stands', () => {
    for (const f of ['docs/labs/grounding-electrical/DECISIONS.md', 'docs/labs/pro-audio-safety/DECISIONS.md']) {
      const d = read(f);
      assert.match(d, /## 2026-12-15 — Owner: "Yes, start Phase 6"/, f);
      assert.match(d, /SAFETY_ELECTRICAL_PUBLIC = false/, f);
      assert.match(d, /WRITTEN, NOT RUN/, f);
    }
  });
});

describe('9. the seed files: written, not run', () => {
  const SEEDS = [
    { file: 'docs/APE_PRO_AUDIO_SAFETY_LAB_SEED_2026_12_15.sql', key: SAFETY.key, name: SAFETY.name, sort: 115 },
    { file: 'docs/APE_GROUNDING_ELECTRICAL_LAB_SEED_2026_12_15.sql', key: GROUNDING.key, name: GROUNDING.name, sort: 120 },
  ];
  for (const seed of SEEDS) {
    it(`${seed.key}: one INACTIVE row, and the header says do not run and why`, () => {
      const sql = read(seed.file);
      assert.match(sql, /WRITTEN, NOT RUN \(2026-12-15\)\. DO NOT RUN WITHOUT THE OWNER'S GO\./);
      assert.match(sql, /Status: HOLD\./);
      assert.match(sql, /raises the Audio Fundamentals\n--\s+requirement for EVERY learner at that moment/);
      assert.match(sql, /`labs\.is_active` DEFAULTS TO TRUE/);
      // The statements (every line that is not a comment).
      const live = sql.split('\n').filter((l) => !l.startsWith('--')).join('\n').trim();
      assert.equal(
        live,
        `insert into labs (key, name, area, sort_order, is_active)\nvalues ('${seed.key}', '${seed.name}', 'audio_fundamentals', ${seed.sort}, false)\non conflict (key) do nothing;`,
      );
    });
  }
  it('the app’s name for each lab is the row’s name, and the key is the catalog’s', () => {
    for (const seed of SEEDS) {
      const row = SHOWN.fundamentals[3].labs.find((l) => l.key === seed.key);
      assert.equal(row?.name, seed.name);
    }
  });
});

/* ── independent check, 2026-12-15 (CK1-01, CK1-02, CK1-03) ─────────────── */
describe('Safety & Electrical gate: what the independent check asked for', () => {
  const gate = readFileSync('src/screens/lab/safetyElectricalGate.ts', 'utf8').replace(/\r\n/g, '\n');
  it('CK1-02: the hidden labs have their OWN preview variable; the old shared one cannot show them', () => {
    const fn = gate.slice(gate.indexOf('export function safetyElectricalVisible'));
    assert.match(fn, /process\.env\.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW === '1'/);
    assert.doesNotMatch(fn, /MIKING_PREVIEW/);
  });
  it('CK1-01: the file states the release order (the switch, then the rows, in one sitting) and why', () => {
    assert.match(gate, /TWO STEPS IN ONE SITTING/);
    assert.match(gate, /1\. set SAFETY_ELECTRICAL_PUBLIC to true and publish an update/);
    assert.match(gate, /2\. right after, Comp A switches the two `labs` rows to active/);
    // both risks are named: an active row for a hidden lab, and a refused finished lab
    assert.match(gate, /keep their Final Exam closed/);
    assert.match(gate, /counts it as unsaved work and blames being offline/);
  });
  it('CK1-03: while hidden, the Safety lab’s UP NEXT card never points at the other hidden lab', async () => {
    const m = await import('../src/features/lab/labEndContent.ts');
    const hidden = m.labEndContentFor('pro-audio-safety', false);
    assert.equal(hidden.next?.route, 'GainLabHome');
    const shown = m.labEndContentFor('pro-audio-safety', true);
    assert.equal(shown.next?.route, 'GroundingElectricalLab');
    // and no hidden-state card anywhere names either hidden route
    for (const v of Object.values(m.SAFETY_ELECTRICAL_HIDDEN_NEXT)) {
      assert.ok(!['GroundingElectricalLab', 'ProAudioSafetyLab'].includes((v as { route: string }).route));
    }
  });
});
