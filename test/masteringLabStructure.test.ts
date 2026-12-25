/**
 * Mastering Lab — structure guard (owner build order 2026-10-01).
 *
 *  • REGISTRATION: catalog leaf (member, Mixing category), navigator route
 *    through withMembershipPreview, RootStackParamList entry, the
 *    `#labpreview/MasteringLab` harness entry.
 *  • NAV-STRIP ADOPTION: the host runs kit/LabNavBar in sub-step mode with
 *    the end screen, none of the retired words.
 *  • RACK + FULL SCREEN: every live page (a drawing + controls) is a
 *    MasteringRack → RackUnit with `fullScreen: true`, StageFit and a badge;
 *    every module has rack steps; readouts over 9 pt.
 *  • LEVEL COLOURS: amplitude tints come from features/tools/levelColor; the
 *    peak red is the app standard.
 *  • GUEST RULES: save-block from useLabEndGuest, first load waits for
 *    `resolved`, practice reset keeps `done`.
 *  • AUDIO: the gate, stop-when-silenced and stop-on-close are honoured.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { drawnWidth, fitFontBoost, glassHeightFor } from '../src/screens/lab/mastering/masteringEngine.ts';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const strip = (s: string) => s.replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const DIR = 'src/screens/lab/mastering';
const MODULES = readdirSync(join(process.cwd(), DIR, 'modules')).filter((f) => /^mod\d/.test(f));

describe('registration', () => {
  it('the catalog lists it as a members-only Mixing lab with a real route', () => {
    const cat = read('src/screens/lab/labCatalog.ts');
    assert.match(cat, /name: 'Mastering Lab: From Final Mix to Release'[^\n]*route: 'MasteringLab', member: true/);
    const mixingBlock = cat.slice(cat.indexOf("id: 'mixingworkflow'"), cat.indexOf("route: 'MasteringLab'"));
    assert.match(mixingBlock, /section: 'training'/, 'it lives in the training section (Mixing category)');
  });
  it('the navigator registers it through withMembershipPreview', () => {
    const nav = strip(read('src/navigation/RootNavigator.tsx'));
    // Lazy since perf decision B (2026-10-04): the cached loader requires the
    // screen on first visit and wraps it in withMembershipPreview once.
    assert.match(nav, /MasteringLab: lazyScreen\(\(\) => withMembershipPreview\(require\('\.\.\/screens\/lab\/mastering\/MasteringLabScreen'\)\.MasteringLabScreen\)\)/);
    assert.match(nav, /<Stack\.Screen name="MasteringLab" getComponent=\{MemberGated\.MasteringLab\} \/>/);
    assert.match(read('src/navigation/types.ts'), /MasteringLab: undefined;/);
  });
  it('the browser harness can open it by name', () => {
    // The harness moved out of App.tsx into src/dev/webPreviews.tsx (2026-10-04).
    assert.match(read('src/dev/webPreviews.tsx'), /MasteringLab: MasteringLabScreen as ComponentType/);
  });
  it('the lab menu draws it as a glass tile like its neighbours (catalog-driven)', () => {
    const menu = strip(read('src/screens/lab/EarLabScreen.tsx'));
    assert.match(menu, /categoryEntries\(cat\)\.map\(\(leaf\)/);
    assert.match(menu, /<GlassTile/);
  });
});

describe('shared navigation strip', () => {
  const host = strip(read(`${DIR}/MasteringLabScreen.tsx`));
  it('adopts kit/LabNavBar in sub-step mode with the what\'s-left end screen', () => {
    assert.match(host, /from '\.\.\/kit\/LabNavBar'/);
    assert.match(host, /<LabHeader\b/);
    assert.match(host, /<LabNavBar nav=\{nav\} \/>/);
    assert.match(host, /useLabNav\(\{/);
    assert.match(host, /sub,/);
    assert.match(host, /<LabEndScreen\b/);
    assert.match(host, /<LabNextButton \/>/, 'a read step ends on the shared in-flow NEXT');
    assert.match(host, /reset: \{ label: 'START OVER \(PRACTICE\)'/);
  });
  it('none of the retired words, no raw Alert', () => {
    for (const w of ['‹ BACK', 'CONTINUE ›', '⏮ START', 'SKIP AHEAD', 'styles.topNav', 'Alert.alert']) assert.ok(!host.includes(w), `host carries "${w}"`);
    assert.match(host, /confirmDialog\(/);
  });
  it('eight modules, each a run of steps, with CONTENTS as the direct jump', () => {
    assert.match(host, /MASTERING_MODULES\.map\(\(x\) => \(\{ id: x\.id, title: x\.title, done: doneIds\.has\(x\.id\) \}\)\)/);
    assert.equal(MODULES.length, 8);
  });
});

describe('rack + full screen on every live page', () => {
  const rack = strip(read(`${DIR}/MasteringRack.tsx`));
  it('MasteringRack is a RackUnit with FULL SCREEN on, StageFit and a badge', () => {
    assert.match(rack, /<RackUnit\b/);
    assert.match(rack, /fullScreen: true/);
    assert.match(rack, /<StageFit\b/);
    assert.match(rack, /badge: spec\.badge/);
    assert.match(rack, /bezel: spec\.bezel/);
  });
  it('every module has at least one rack step and every rack step declares a badge, bezel and a bound param', () => {
    for (const f of MODULES) {
      const s = strip(read(`${DIR}/modules/${f}`));
      const racks = s.match(/layout: 'rack'/g) ?? [];
      assert.ok(racks.length >= 1, `${f} has no rack step`);
      assert.equal((s.match(/badge:/g) ?? []).length >= racks.length, true, `${f}: a badge per rack`);
      assert.equal((s.match(/initialParam:/g) ?? []).length, racks.length, `${f}: initialParam per rack`);
      assert.equal((s.match(/bezel: \[/g) ?? []).length, racks.length, `${f}: bezel per rack`);
      assert.ok(!/<Slider|<ControlSlider/.test(s), `${f}: no control drawn in the well above the display`);
    }
  });
  it('the LISTEN pages are racks (display above, transport in the dock) and say MEASURED', () => {
    for (const f of ['mod1What.tsx', 'mod5Workflow.tsx', 'mod6Loudness.tsx']) {
      const s = strip(read(`${DIR}/modules/${f}`));
      assert.match(s, /kind: 'LISTEN', layout: 'rack'/, `${f}`);
      assert.match(s, /RENDER_BADGE/, `${f}: measured badge`);
      assert.match(s, /label: '■ STOP'/, `${f}: stop in the dock`);
      assert.match(s, /<WaveOverviewStage/, `${f}: the real-time-base overview on the glass`);
    }
  });
  it('stage text never falls under the 9 pt floor (≥ 10.5 design units at 360 wide)', () => {
    const s = strip(read(`${DIR}/stages.tsx`));
    assert.match(s, /const FONT = 11;/);
    assert.match(s, /const FONT_S = 10\.5;/);
    const sizes = [...s.matchAll(/fontSize=\{([\d.]+)\}/g)].map((m) => Number(m[1]));
    assert.deepEqual(sizes.filter((n) => n < 10.5), [], 'a literal SVG font size under 10.5 units');
    const rn = [...strip(read(`${DIR}/kit.tsx`)).matchAll(/fontSize: ([\d.]+)/g)].map((m) => Number(m[1]));
    assert.deepEqual(rn.filter((n) => n < 9), [], 'kit text under 9 pt');
    const host = [...strip(read(`${DIR}/MasteringLabScreen.tsx`)).matchAll(/fontSize: ([\d.]+)/g)].map((m) => Number(m[1]));
    assert.deepEqual(host.filter((n) => n < 9), []);
  });
  it('the playhead and the stage zoom are SharedValue / viewBox driven, never per-frame React state', () => {
    const hook = strip(read(`${DIR}/useMasterPlayback.ts`));
    assert.match(hook, /useSharedValue\(0\)/);
    assert.match(hook, /useFrameCallback\(/);
    const st = strip(read(`${DIR}/stages.tsx`));
    assert.match(st, /useAnimatedStyle\(/);
    assert.match(st, /viewBox=\{`0 0 \$\{W\}/);
  });
});

describe('level colours', () => {
  it('every amplitude tint comes from features/tools/levelColor; the peak red is the standard', () => {
    const st = strip(read(`${DIR}/stages.tsx`));
    assert.match(st, /from '\.\.\/\.\.\/\.\.\/features\/tools\/levelColor'/);
    assert.match(st, /levelColor\(/);
    assert.match(st, /MIDLINE_BLUE/);
    assert.match(st, /splColorForDba\(/);
    const kit = strip(read(`${DIR}/kit.tsx`));
    assert.match(kit, /export const PEAK_RED = '#ff5a48';/);
    assert.match(kit, /levelColorForDb\(/);
    // No second ramp: no raw rainbow hex list for levels in the lab.
    assert.doesNotMatch(st, /#3fae52|#e8c341|#e6902f|#ff5f4e/, 'ramp colours are sampled, never copied');
  });
  it('level faders ride the amplitude lane', () => {
    const m6 = strip(read(`${DIR}/modules/mod6Loudness.tsx`));
    assert.match(m6, /id: 'drive'[^\n]*level: true/);
  });
});

describe('guest rules and persistence', () => {
  const host = strip(read(`${DIR}/MasteringLabScreen.tsx`));
  const store = strip(read(`${DIR}/masteringProgress.ts`));
  it('the save-block flag is set from useLabEndGuest every render; the first load waits for resolved', () => {
    // Night pass 2 (2026-10-01): also blocked until the tier resolves.
    assert.match(host, /const guest = useLabEndGuest\(\);/);
    assert.match(host, /setMasteringSaveBlocked\(guest \|\| !resolved\)/);
    assert.match(host, /const \{ resolved \} = useEntitlement\(\);/);
    // Toddler pass 2: and once more when the store unblocks after a blocked load.
    assert.match(host, /if \(!resolved\) return;\s*const reread = loaded && loadedBlockedRef\.current && !blocked;\s*if \(loaded && !reread\) return;/);
  });
  it('a blocked store neither reads nor writes; a practice reset keeps done', () => {
    // Toddler pass 3: the blocked read is a marked stand-in, never written.
    // Owner ruling 2026-10-01: only the sign-in hand-off (`force`, the shared
    // sessionCarry ledger — it writes for a real account only) reads past it.
    assert.match(store, /if \(saveBlocked && !force\) \{\s*const b: MasteringProgressState = \{ modules: \{\} \};\s*blockedRead\.add\(b\);\s*return b;/);
    assert.match(store, /if \(saveBlocked \|\| blockedRead\.has\(s\)\) return;/);
    assert.match(store, /done: !!s\.modules\[id\]\?\.done/);
    assert.match(store, /const KEY = 'ape:mastering:v1';/, 'inside the ape:* account wipe');
  });
  it('credit is banked by the way forward, never removed, and the end screen never blocks', () => {
    assert.match(host, /if \(complete && !done\) bank\(\);/);
    assert.doesNotMatch(host, /disabled=\{!complete\}/);
    assert.match(host, /onDone=\{\(\) => safeGoBack\(navigation\)\}/);
  });
  it('credit banks ON COMPLETION — the last answer or QC line, before any navigation (cognitive review finding 2)', () => {
    assert.match(host, /useEffect\(\(\) => \{\s*if \(loaded && complete && !done\) bank\(\);\s*\}, \[loaded, complete, done, bank\]\);/);
  });
  it('Module 8 ticks persist through the store (guest rule inside), and are restored on open', () => {
    assert.match(store, /checks\?: string\[\];/);
    assert.match(store, /qc\?: string\[\];/);
    assert.match(host, /s\.modules\.project = \{ \.\.\.m, checks, qc \};/);
    assert.match(host, /savedChecks=\{project\.checks\} savedQc=\{project\.qc\} onProjectState=\{onProjectState\}/);
    const m8 = strip(read(`${DIR}/modules/mod8Project.tsx`));
    assert.match(m8, /useState<Set<string>>\(\(\) => new Set\(savedChecks \?\? \[\]\)\)/);
    assert.match(m8, /useState<Set<string>>\(\(\) => new Set\(savedQc \?\? \[\]\)\)/);
  });
  it('PREV on a module\'s first step lands on the previous module\'s LAST step; the step table matches the files', () => {
    assert.match(host, /onRollPrev: rollPrev/);
    assert.match(host, /MASTERING_STEP_COUNTS\[prev\.id\] - 1/);
    const idx = read(`${DIR}/modules/index.ts`);
    const table = idx.match(/MASTERING_STEP_COUNTS[^=]*= \{([^}]*)\}/)![1];
    const counts = Object.fromEntries([...table.matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], Number(m[2])]));
    const fileFor: Record<string, string> = { what: 'mod1What.tsx', roles: 'mod2Roles.tsx', room: 'mod3Room.tsx', tools: 'mod4Tools.tsx', workflow: 'mod5Workflow.tsx', loudness: 'mod6Loudness.tsx', release: 'mod7Release.tsx', project: 'mod8Project.tsx' };
    for (const [id, f] of Object.entries(fileFor)) {
      const n = (strip(read(`${DIR}/modules/${f}`)).match(/kind: '(LEARN|LISTEN|EXPLORE|PRACTICE|REVIEW)', layout: '(rack|read)'/g) ?? []).length;
      assert.equal(counts[id], n, `${id}: the step table says ${counts[id]}, the file has ${n}`);
    }
  });
});

describe('safety rules (safety review 2026-10-01)', () => {
  it('no auto-replay while MATCH is off; the volume warning is printed live on every LISTEN page', () => {
    const engine = strip(read(`${DIR}/masteringEngine.ts`));
    assert.match(engine, /export function autoReplayAllowed\(matched: boolean, again: string \| null\)/);
    assert.match(engine, /return matched \? again : null;/);
    assert.match(strip(read(`${DIR}/useMasterPlayback.ts`)), /const again = autoReplayAllowed\(matched,/);
    for (const f of ['mod1What.tsx', 'mod5Workflow.tsx', 'mod6Loudness.tsx']) {
      const s = strip(read(`${DIR}/modules/${f}`));
      assert.match(s, /unmatchedWarning\(/, `${f}: the live dB warning`);
      assert.match(s, /Before you switch MATCH off/, `${f}: the warning sits before the invitation`);
      assert.match(s, /<PlaybackStatus\b/, `${f}: one transport (the dock) + a status line`);
      assert.doesNotMatch(s, /<VersionRow\b/, `${f}: no second set of play keys in the well`);
      assert.match(s, /matchBezel\(matched,/, `${f}: the steady MATCH dB cell`);
    }
    const kit = strip(read(`${DIR}/kit.tsx`));
    assert.match(kit, /Turn your volume down first\. With MATCH off, \$\{loudName\} plays about \$\{step != null \? step\.toFixed\(0\) : fallback\} dB louder\./);
  });
  it('the monitoring page states the weighting, the daily limit, the calibration method and the power order', () => {
    const m3 = strip(read(`${DIR}/modules/mod3Room.tsx`));
    assert.match(m3, /dB SPL \(C, slow\)/);
    assert.match(m3, /k: 'SPL \(C\)'/);
    assert.match(m3, /k: 'PER DAY', v: dailyLimitLabel\(level\)/);
    // owner ruling 2026-10-23: NIOSH named as a recommendation, OSHA as the legal limit
    assert.match(m3, /The PER DAY readout is the NIOSH recommended daily limit/);
    assert.match(m3, /legal limit \(OSHA\)[^.]*90 dBA/);
    assert.match(m3, /Exposure limits are quoted A-weighted; a C-weighted music reading is a few dB higher/);
    assert.match(m3, /Measure, don't guess/);
    assert.match(m3, /EXAMPLE figures/);
    assert.match(m3, /Headphones hide the level/);
    assert.match(m3, /Smaller room, lower reference/);
    assert.match(m3, /Power order/);
    assert.match(m3, /on LAST and off FIRST/);
    assert.match(m3, /k: 'TO ADD'/, 'the bezel key no longer clashes with the nav NEXT');
  });
  it('the true-peak lesson is stated where it is seen, and the limiter is declared a miniature', () => {
    const m1 = strip(read(`${DIR}/modules/mod1What.tsx`));
    assert.match(m1, /TRUE PK reads over 0 dBTP here on purpose: this is a sample-peak limiter with no look-ahead/);
    const m6 = strip(read(`${DIR}/modules/mod6Loudness.tsx`));
    assert.match(m6, /plain sample-peak clamp with no look-ahead/);
    assert.match(m6, /look-ahead and true-peak detection/);
    assert.match(strip(read(`${DIR}/modules/shared.tsx`)), /miniature limiter \(no look-ahead\)/);
    const st = strip(read(`${DIR}/stages.tsx`));
    // Art fix 2026-10-16: the METERS view is a loudness meter MEASURED from
    // the render (no more "TP MODEL = peak + 0.6"), true peak against the
    // −1 dBTP line in peak red.
    assert.match(st, /<LoudnessMeterFace /);
    assert.match(st, /TP = true peak: over the −1 dBTP line it turns red/);
    assert.doesNotMatch(st, /'TP MODEL'/);
    assert.match(st, /a static curve \(no attack or release\) · hard knee at threshold/);
    assert.match(st, /sides at half the mid level/);
    assert.match(st, /bass at 50 Hz · simplified ISO 226 model/);
  });
  it('the Module 5 lesson has bite: tilt plus a +2 dB trim, matched, with the measured card', () => {
    const m5 = strip(read(`${DIR}/modules/mod5Workflow.tsx`));
    assert.match(m5, /const EQ_TRIM_DB = 2;/);
    assert.match(m5, /process: \{ tiltDb: tilt, trimDb: EQ_TRIM_DB \}/);
    assert.match(m5, /up or down depending on where the program's energy sits/);
    assert.match(m5, /Measured: BYPASS/);
    assert.doesNotMatch(m5, /brightening shelf raises the loudness/);
    assert.doesNotMatch(m5, /gentle bus compression/);
    assert.match(m5, /k: 'FLOW'/, 'the LEARN bezel no longer stacks a second STEP counter');
  });
  it('the LoudnessView gain is ADDITIVE with a default of 0 (the Visual Audio Analysis lab unchanged)', () => {
    const viz = strip(read('src/screens/lab/meter/vizMeters.tsx'));
    assert.match(viz, /gainDb\?: number;/);
    assert.match(viz, /const gainDb = p\.gainDb \?\? 0;/);
    assert.match(viz, /if \(!gainDb\) return s;/);
    const m6 = strip(read(`${DIR}/modules/mod6Loudness.tsx`));
    assert.match(m6, /targetLufs=\{null\} gainDb=\{gainDb\}/);
    assert.match(m6, /k: 'TRUE PK', v: `\$\{\(teach\.tp \+ meterGain\)/, 'PEAK · TRUE PK · LUFS together on the LEARN bezel');
  });
  it('the EXPLORE views that need the programme offer DRAW MIX without the audio gate', () => {
    for (const f of ['mod4Tools.tsx', 'mod6Loudness.tsx']) {
      const s = strip(read(`${DIR}/modules/${f}`));
      assert.match(s, /label: draw\.drawing \? '… DRAWING' : '▶ DRAW MIX'/, f);
      assert.doesNotMatch(s, /requestAudioOutput/, `${f}: drawing never asks the gate`);
    }
  });
});

describe('audio honours the gate', () => {
  const hook = strip(read(`${DIR}/useMasterPlayback.ts`));
  it('nothing sounds before requestAudioOutput; silence and close unwind the transport', () => {
    assert.match(hook, /if \(!\(await requestAudioOutput\(\)\)\) return;/);
    assert.match(hook, /useStopWhenSilenced\(active != null \|\| pending != null, stopAll\)/);
    assert.match(hook, /useStopOnClose\(stopAll\)/);
    // The gate re-check is the start fence's (startFenced, 2026-10-02): the
    // load runs inside it and a queued play fires only when it reports started.
    assert.match(hook, /const fenced = await startFenced\(\{\s*start: \(\) => player\.load\(clips\),/);
    assert.match(hook, /if \(fenced\.status === 'started' && want && focusedRef\.current\)/);
    assert.match(hook, /new EarClipPlayer\(\)/, 'the house offline-render player (applyCeiling inside)');
  });
  it('the LEARN pages never pay for the programme render at mount', () => {
    for (const f of ['mod4Tools.tsx', 'mod6Loudness.tsx']) assert.match(strip(read(`${DIR}/modules/${f}`)), /programmeIfRendered\(\)/, f);
  });
  it('the lab retains the session stems while open and releases on close', () => {
    const host = strip(read(`${DIR}/MasteringLabScreen.tsx`));
    assert.match(host, /retainSessionStems\(\)/);
    assert.match(host, /releaseProgramme\(\)/);
  });
});

/* ── standards conformance pass (2026-10-01) ─────────────────────────────── */

describe('legibility: every stage label is ≥ 9 pt on a 390, a 375 and a short 375 × 667 phone (measured, not estimated)', () => {
  const st = strip(read(`${DIR}/stages.tsx`));
  /** The drawings that boost their fonts when the glass fits them under 1 : 1. */
  const BOOSTED = new Set(['TOOL', 'TRANSLATION', 'SHEET', 'SEQ']);
  const aspects: Record<string, number> = {};
  for (const m of st.matchAll(/export const (\w+)_ASPECT = 360 \/ (\w+);/g)) {
    const den = /^\d+$/.test(m[2]) ? Number(m[2]) : Number(st.match(new RegExp(`export const ${m[2]} = (\\d+);`))?.[1]);
    assert.ok(den > 0, `${m[1]}_ASPECT has no height`);
    aspects[m[1]] = 360 / den;
  }
  const uses: { file: string; name: string; size: 'S' | 'M' | 'L' }[] = [];
  for (const f of MODULES) {
    const s = strip(read(`${DIR}/modules/${f}`));
    for (const m of s.matchAll(/aspect: (\w+)_ASPECT,\s*(?:size: '([SML])',)?/g)) uses.push({ file: f, name: m[1], size: (m[2] as 'S' | 'M' | 'L' | undefined) ?? 'M' });
  }
  it('finds every rack drawing that is a 360-unit SVG', () => {
    assert.ok(uses.length >= 12, `only ${uses.length} stage uses found`);
    for (const u of uses) assert.ok(aspects[u.name], `${u.file}: ${u.name}_ASPECT not exported`);
  });
  for (const [winW, winH] of [[390, 844], [375, 812], [375, 667]] as const) {
    it(`at ${winW} × ${winH} the smallest label (FONT_S = 10.5 units) renders at ≥ 9 pt on every stage`, () => {
      for (const u of uses) {
        const gh = glassHeightFor(u.size, winH);
        const w = drawnWidth(aspects[u.name], winW, gh);
        const k = w / 360;
        const boost = BOOSTED.has(u.name) ? fitFontBoost(w, 360, 10.5) : 1;
        const pt = 10.5 * k * boost;
        assert.ok(pt >= 8.99, `${u.file} ${u.name} (size ${u.size}): fit ${k.toFixed(3)} × boost ${boost.toFixed(3)} → ${pt.toFixed(2)} pt`);
      }
    });
  }
  it('the boosted stages scale every font and their wrap budgets by the boost', () => {
    for (const name of ['ToolStage', 'TranslationStage', 'DeliverySheetStage', 'SequenceStage']) {
      const a = st.indexOf(`export function ${name}`);
      const b = st.indexOf('\nexport', a + 10);
      const fn = st.slice(a, b);
      assert.match(fn, /const bst = boostFor\(width\);/, name);
      assert.doesNotMatch(fn, /fontSize=\{(FONT|FONT_S|F2)\}/, `${name}: a literal design-unit font survives the boost`);
      if (/wrapWords\(/.test(fn)) assert.match(fn, /wrapWords\([^)]*\/ bst\)/, `${name}: a wrap budget does not shrink with the boost`);
    }
    assert.match(st, /fitFontBoost\(width, W, FONT_S\)/);
    assert.equal(fitFontBoost(360, 360, 10.5), 1, 'no boost at 1 : 1');
    assert.equal(fitFontBoost(720, 360, 10.5), 1, 'no boost in full screen');
    assert.ok(Math.abs(fitFontBoost(268, 360, 10.5) * 10.5 * (268 / 360) - 9) < 1e-9, 'the boost lands exactly on 9 pt');
  });
});

describe('the display is a working surface (owner standards 2026-10-01)', () => {
  it('tapping a LISTEN display toggles play / stop (tap-to-toggle), on the glass and in full screen alike', () => {
    assert.match(strip(read(`${DIR}/stages.tsx`)), /<Pressable\s+style=\{\{ width, height \}\}\s+onPress=\{onTap\}/);
    for (const f of ['mod1What.tsx', 'mod5Workflow.tsx', 'mod6Loudness.tsx']) {
      assert.match(strip(read(`${DIR}/modules/${f}`)), /<WaveOverviewStage[^\n]*onTap=\{\(\) => \(pb\.active \|\| pb\.pending \? pb\.stop\(\) : pb\.play\(shown\)\)\}/, f);
    }
  });
  it('leaving a display stops its sound: a step change stops the module playback', () => {
    const hook = strip(read(`${DIR}/useMasterPlayback.ts`));
    assert.match(hook, /const host = useContext\(StepHostContext\);/);
    assert.match(hook, /if \(stepSeen\.current === hostStep\) return;\s*stepSeen\.current = hostStep;\s*stopAll\(\);/);
  });
  it('every dock control changes the picture: choosing a DEVICE ghosts it into the next free slot', () => {
    assert.match(strip(read(`${DIR}/stages.tsx`)), /const ghostAt = next && !chain\.includes\(next\) && chain\.length < slots \? chain\.length : -1;/);
    assert.match(strip(read(`${DIR}/modules/mod3Room.tsx`)), /<MonitorPathStage[^\n]*next=\{placed \? undefined : next\}/);
  });
  it('inline read-page figures open FULL SCREEN through the shared ExpandableFigure, badge riding along', () => {
    const stages = strip(read(`${DIR}/stages.tsx`));
    assert.match(stages, /from '\.\.\/kit\/ExpandableFigure'/);
    assert.match(stages, /return <ExpandableFigure aspect=\{aspect\} render=\{render\} title=\{title\} badge=\{badge\} \/>;/);
    assert.match(strip(read(`${DIR}/modules/mod3Room.tsx`)), /<ReadFigure aspect=\{ROOM_FIG_ASPECT\} title="A TREATED ROOM" badge="ILLUSTRATION/);
    assert.match(strip(read(`${DIR}/modules/mod7Release.tsx`)), /<ReadFigure aspect=\{DEST_ART_ASPECT\} title=\{d\.name\.toUpperCase\(\)\} badge="ILLUSTRATION/);
  });
  it('a cropped readout drops its label, never its number: no bezel WORD is long enough to ellipsize at 375 wide', () => {
    assert.match(strip(read(`${DIR}/modules/mod1What.tsx`)), /stage === 3 \? 'STEREO' : 'FILES'/);
    assert.match(strip(read(`${DIR}/modules/mod2Roles.tsx`)), /CONTROL_OWNER_LABEL\[item\.owner\]\.toUpperCase\(\)\.split\(' '\)\[0\]/);
    assert.match(strip(read(`${DIR}/modules/mod3Room.tsx`)), /advice\.tone === 'sensible' \? 'GOOD' : advice\.tone === 'low' \? 'QUIET'/);
    assert.match(strip(read(`${DIR}/modules/mod7Release.tsx`)), /v: dest\.name\.toUpperCase\(\)\.split\(' '\)\[0\], flex: 2/);
    assert.match(strip(read(`${DIR}/stages.tsx`)), /DELIVERY CHECKLIST · \$\{title\.toUpperCase\(\)\.split\(' '\)\[0\]\}/);
  });
});

describe('the end screen jumps straight to what is outstanding', () => {
  it('a what-is-left row opens the module credit step (its PRACTICE deck; Module 8 QC once the decisions are in), a credited row the module start', () => {
    const host = strip(read(`${DIR}/MasteringLabScreen.tsx`));
    assert.match(host, /onJump=\{\(id\) => openModule\(id as MasteringModuleId, jumpStep\(id as MasteringModuleId\)\)\}/);
    assert.match(host, /if \(cleared\.has\(id\)\) return 0;/);
    assert.match(host, /decisions\.every\(\(s\) => s\.id in answered\) \? MASTERING_PROJECT_QC_STEP : MASTERING_CREDIT_STEP\.project/);
    const idx = read(`${DIR}/modules/index.ts`);
    const table = idx.match(/MASTERING_CREDIT_STEP[^=]*= \{([^}]*)\}/)![1];
    const credit = Object.fromEntries([...table.matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], Number(m[2])]));
    const qcStep = Number(idx.match(/MASTERING_PROJECT_QC_STEP = (\d+);/)![1]);
    const fileFor: Record<string, string> = { what: 'mod1What.tsx', roles: 'mod2Roles.tsx', room: 'mod3Room.tsx', tools: 'mod4Tools.tsx', workflow: 'mod5Workflow.tsx', loudness: 'mod6Loudness.tsx', release: 'mod7Release.tsx', project: 'mod8Project.tsx' };
    for (const [id, f] of Object.entries(fileFor)) {
      const src = strip(read(`${DIR}/modules/${f}`));
      const steps = [...src.matchAll(/key: '(\w+)', title: '[^']*', kind: '(LEARN|LISTEN|EXPLORE|PRACTICE|REVIEW)', layout: '(rack|read)'/g)].map((m) => ({ key: m[1], kind: m[2] }));
      const s = steps[credit[id]];
      assert.ok(s && s.kind === 'PRACTICE', `${id}: credit step ${credit[id]} is ${s?.kind ?? 'missing'}, not PRACTICE`);
      assert.ok(/ScenarioDeck/.test(src), `${id}: the credit step carries a ScenarioDeck`);
      if (id === 'project') assert.equal(steps[qcStep]?.key, 'qc', 'the QC step index points at the QC checklist');
    }
  });
});
