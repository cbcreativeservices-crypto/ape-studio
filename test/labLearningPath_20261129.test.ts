/**
 * Lab menus: the LEARNING PATH view (owner 2026-11-29: "yes start the build";
 * spec Downloads/2026-11-29_LAB_LEARNING_PATH_PROPOSAL.md, all HOLDs accepted).
 *
 * Pins:
 *   1. every menu tile of each section is in its path exactly once, and the
 *      path names nothing that is not on the menu (a new lab cannot reach the
 *      menu without a place in the order);
 *   2. the Fundamentals (12) and Advanced (53) orders are the spec's;
 *   3. the path view is built from the category view's own leaves;
 *   4. the saved choice is ONE createLocalStore key, 'ape:labMenuView',
 *      swept by the guest wipe (a display preference);
 *   5. the screen: the switch (two buttons with a selected state, ≥ 44 pt,
 *      testID, WalkAnchor), the path line, no "N of total", UP NEXT rules;
 *   6. the Advanced end-screen UP NEXT follows the path (HOLD 8).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped. */
const code = (p: string) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// ── module loading: extension-less relative imports; the wipe's own imports
// are no-op stubs (the guestEphemeral harness), AsyncStorage a Map. ──────────
const dataMod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const FAKE_AS = dataMod(`
  const s = new Map();
  export default {
    async getItem(k) { return s.has(k) ? s.get(k) : null; },
    async setItem(k, v) { s.set(k, String(v)); },
    async removeItem(k) { s.delete(k); },
    async getAllKeys() { return [...s.keys()]; },
    async multiRemove(ks) { for (const k of ks) s.delete(k); },
  };`);
const WIPE = 'src/features/account/clearLocalAccountData.ts';
const WIPE_URL = pathToFileURL(join(ROOT, WIPE)).href;
const WIPE_SRC = read(WIPE);
function stubFor(spec: string): string {
  const esc = spec.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const m = WIPE_SRC.match(new RegExp(`import \\{([^}]+)\\} from '${esc}'`));
  const names = (m?.[1] ?? '').split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean);
  return dataMod(names.map((n) => `export function ${n}() {}`).join('\n'));
}
registerHooks({
  resolve(specifier, context, nextResolve) {
    const short = (url: string) => ({ url, shortCircuit: true });
    if (specifier === '@react-native-async-storage/async-storage') return short(FAKE_AS);
    if (context.parentURL === WIPE_URL && specifier.startsWith('.')) return short(stubFor(specifier));
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier) && context.parentURL) {
      for (const ext of ['.ts', '.tsx']) {
        const c = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(c))) return short(c.href);
      }
    }
    return nextResolve(specifier, context);
  },
});
(globalThis as Record<string, unknown>).__DEV__ = false;

const PATH = await import('../src/screens/lab/learningPath.ts');
const CAT = await import('../src/screens/lab/labCatalog.ts');
const { LAB_END_CONTENT } = await import('../src/features/lab/labEndContent.ts');
const wipe = await import('../src/features/account/clearLocalAccountData.ts');

const names = (section: 'fundamentals' | 'training') =>
  PATH.learningPathLeaves(section).map((l) => (PATH.mikingFamilyOf(l) ? `MIKING ${l.name}` : l.name));

// The spec's orders, word for word (sections 2 and 3).
const SPEC_FUNDAMENTALS = [
  'Understanding Level & Amplitude',
  'Foundations of Sound',
  'Sound Playground',
  'Microphone Principles',
  'Wave Physics Laboratory',
  'Visual Audio Analysis',
  'Signal Chain Builder',
  'Cable & Connector Fundamentals',
  'Audio Connectors & Cable Selection',
  'Gain Staging',
  'Digital Audio Systems',
  'Signal Detective',
];
const SPEC_ADVANCED = [
  'Oscillators', 'Harmonics', 'Noise', 'Sound Envelope & Transients Lab',
  'Equalizer', 'EQ Lab',
  'Compression', 'Gate / Expander', 'Limiter', 'Smart Processors Lab',
  'Delay', 'Reverb', 'Chorus', 'Flanger', 'Phaser',
  'Distortion', 'FM Synthesis', 'Modular Synth',
  'Phase', 'Stereo Imaging', 'Binaural Panner',
  'Ear Training Lab',
  'Speech & Voice Lab', 'Microphone Selection Lab',
  'MIKING Voice & Ensemble', 'MIKING Chordophones', 'MIKING Membranophones', 'MIKING Idiophones',
  'MIKING Aerophones', 'MIKING Sports & Broadcast', 'MIKING Foley, Field & Scientific',
  'Bass Guitar Physics', 'Tuning & Temperament Lab', 'Autotune', 'Harmonograph',
  'Cymatics Lab: Sound Made Visible', 'Drum Tuning Lab',
  'Room Design & Monitoring', 'Patchbay Signal Flow & Normalling', 'Beginning Mixing', 'Advanced Mixing',
  'Mastering Lab: From Final Mix to Release', 'Mixing Guides',
  'Audio Pre-Production', 'Audio Post-Production', 'Game Audio Lab',
  'Vacuum Tube Fundamentals', 'Amplifier Principles Lab', 'Speaker Placement & Coverage',
  'Cable Dressing & Installation', 'Stage Plot and Channel Designer', 'DJ Systems Lab', 'Sound Systems Lab',
];

describe('1. every menu tile is on the path exactly once, and nothing else is', () => {
  for (const section of ['fundamentals', 'training'] as const) {
    it(`${section}: no unplaced tile, no absent entry, no repeat`, () => {
      // Miking and Mixing Guides are public (MIKING_PUBLIC / MIXING_PUBLIC), so every entry of theirs has a tile.
      // Safety & Electrical (Phase 6, 2026-12-15, MD:D89) is HIDDEN on a store build, the state this file runs in
      // (__DEV__ false, no preview switch): its two path entries have no tile there, and the path view skips them.
      // The Electronics Workbench (Phase 6, 2026-12-20, MD:D89) is hidden the same way, behind its own switch.
      const hidden =
        section === 'fundamentals' && !CAT.safetyElectricalVisible() ? ['name:Pro Audio Safety Lab', 'name:Grounding & Electrical Fundamentals']
        : section === 'training' && !CAT.electronicsBenchVisible() ? ['name:Electronics Workbench']
        : [];
      assert.equal(CAT.safetyElectricalVisible(), false, 'this file pins the store state');
      assert.equal(CAT.electronicsBenchVisible(), false, 'this file pins the store state');
      assert.deepEqual(PATH.learningPathGaps(section), { unplaced: [], absent: hidden, repeated: [] });
    });
    it(`${section}: the path view shows the same tiles as the category view, once each`, () => {
      const tiles = PATH.menuTiles(section);
      const path = PATH.learningPathLeaves(section);
      assert.equal(path.length, tiles.length);
      assert.deepEqual(new Set(path.map(PATH.leafPathId)).size, path.length);
      // the SAME objects the category view draws (never copies)
      for (const leaf of path) assert.ok(tiles.includes(leaf), leaf.name);
    });
    it(`${section}: the category view's tiles are sectionCategories + categoryEntries, with no hub subject`, () => {
      const cats = CAT.sectionCategories(section);
      assert.deepEqual(cats.filter((c) => c.kind === 'hub').map((c) => c.id), [], 'a hub subject needs a deliberate place in the path');
      assert.deepEqual(PATH.menuTiles(section), cats.flatMap((c) => CAT.categoryEntries(c)));
    });
  }
  it('menu tile counts: 12 Fundamentals, 53 Advanced', () => {
    assert.equal(PATH.menuTiles('fundamentals').length, 12);
    assert.equal(PATH.menuTiles('training').length, 53);
  });
  it('a gated tile is skipped, and an unnamed tile is added at the end, never hidden', () => {
    const src = code('src/screens/lab/learningPath.ts');
    assert.match(src, /if \(!leaf \|\| used\.has\(id\)\) continue;/);
    assert.match(src, /for \(const t of tiles\) \{\s*const id = leafPathId\(t\);\s*if \(used\.has\(id\)\) continue;/);
  });
});

describe('2. the orders are the spec’s', () => {
  it('Audio Fundamentals: the 12 in spec order, Grounding & Electrical’s slot marked after Audio Connectors', () => {
    assert.deepEqual(names('fundamentals'), SPEC_FUNDAMENTALS);
    const src = read('src/screens/lab/learningPath.ts');
    const at = src.indexOf("lab('Audio Connectors & Cable Selection'),");
    const gain = src.indexOf("lab('Gain Staging'),");
    const note = src.indexOf('GROUNDING & ELECTRICAL FUNDAMENTALS');
    assert.ok(at > 0 && note > at && gain > note, 'the Grounding & Electrical comment sits between the two');
    // Phase 6 (2026-12-15): the slot is filled. Safety, then Grounding, both between the two, both skipped
    // on a store build (the 12 above are still the whole path there).
    const safety = src.indexOf("lab('Pro Audio Safety Lab'),");
    const grounding = src.indexOf("lab('Grounding & Electrical Fundamentals'),");
    assert.ok(safety > note && grounding > safety && gain > grounding, 'Audio Connectors, Safety, Grounding, Gain Staging');
  });
  it('Advanced Training Labs: the 53 in spec order (Miking families by HOLD 5)', () => {
    assert.equal(SPEC_ADVANCED.length, 53);
    assert.deepEqual(names('training'), SPEC_ADVANCED);
  });
  it('the paths open on Understanding Level & Amplitude and Oscillators, and end on Signal Detective and Sound Systems Lab', () => {
    assert.equal(PATH.learningPathLeaves('fundamentals')[0].name, 'Understanding Level & Amplitude');
    assert.equal(PATH.learningPathLeaves('training')[0].name, 'Oscillators');
    assert.equal(PATH.learningPathLeaves('fundamentals').at(-1)!.name, 'Signal Detective');
    assert.equal(PATH.learningPathLeaves('training').at(-1)!.name, 'Sound Systems Lab');
  });
  it('the Miking family tiles are named by route + lab id', () => {
    const fams = PATH.learningPathLeaves('training').filter((l) => PATH.mikingFamilyOf(l));
    assert.deepEqual(fams.map(PATH.mikingFamilyOf), ['ensembles', 'strings', 'drums', 'percussion', 'winds', 'broadcast', 'field']);
    for (const f of fams) assert.equal(f.route, 'MikingHub');
  });
});

describe('3. UP NEXT', () => {
  const t = (trackable: boolean, done: boolean, open: boolean) => ({ trackable, done, open });
  it('Fundamentals with nothing done: none (START HERE does the job)', () => {
    assert.equal(PATH.upNextIndex('fundamentals', [t(true, false, true), t(true, false, true)]), -1);
  });
  it('the first trackable, not done, OPEN tile', () => {
    assert.equal(PATH.upNextIndex('fundamentals', [t(true, true, true), t(true, false, false), t(true, false, true)]), 2);
    assert.equal(PATH.upNextIndex('training', [t(false, false, true), t(true, false, true)]), 1, 'a Miking family (no key) is skipped');
    assert.equal(PATH.upNextIndex('training', [t(true, false, true)]), 0, 'Advanced with nothing done: the first lab');
    assert.equal(PATH.upNextIndex('training', [t(true, true, true), t(true, false, false)]), -1, 'nothing open: none');
  });
  it('the screen decides OPEN from the gate (or a free Fundamentals lab), never from `resolved`', () => {
    const s = code('src/screens/lab/EarLabScreen.tsx');
    assert.match(s, /gateOpen=\{gate === 'open'\}/);
    assert.match(s, /open: !dev && \(gateOpen \|\| \(section === 'fundamentals' && !leaf\.member\)\),/);
    assert.match(s, /trackable: key !== '' && !dev,/);
    const tiles = s.slice(s.indexOf('function PathTiles('), s.indexOf('const VIEW_CHOICES'));
    assert.doesNotMatch(tiles, /\bresolved\b/);
  });
});

describe('4. the saved choice: one display preference, swept by the wipe', () => {
  it('the key is ape:labMenuView, on createLocalStore, defaulting to BY CATEGORY', () => {
    const s = read('src/features/lab/labMenuView.ts');
    assert.match(s, /export const LAB_MENU_VIEW_KEY = 'ape:labMenuView';/);
    assert.match(s, /import \{ createLocalStore \} from '\.\.\/storage\/localStore';/);
    assert.match(s, /key: LAB_MENU_VIEW_KEY,/);
    assert.match(s, /export const DEFAULT_LAB_MENU_VIEW: LabMenuView = 'category';/);
    assert.doesNotMatch(code('src/features/lab/labMenuView.ts'), /AsyncStorage/, 'no hand-rolled storage');
  });
  it('not kept through the guest wipe, nor an account switch', () => {
    assert.equal(wipe.keepsThroughWipe('ape:labMenuView', { total: true }), false);
    assert.equal(wipe.keepsThroughWipe('ape:labMenuView'), false);
    assert.doesNotMatch(WIPE_SRC, /labMenuView/);
  });
  it('an unreadable saved value is never written over; the tap still works for the visit', () => {
    const s = code('src/screens/lab/EarLabScreen.tsx');
    assert.match(s, /const view: LabMenuView = section \? \(visitView \?\? \(remembersView \? savedView : 'category'\)\) : 'category';/);
    assert.match(s, /setVisitView\(next\);\s*if \(remembersView && !labMenuViewUnreadable\(\)\) void setLabMenuView\(next\);/);
  });
  it('Advanced Training Labs always opens on BY CATEGORY and never saves a tap (owner 2026-12-01)', () => {
    const s = code('src/screens/lab/EarLabScreen.tsx');
    assert.match(s, /const remembersView = section === 'fundamentals';/);
  });
  it('a locked preview skips the colour-language page so the real lab display sits behind the lock (owner 2026-12-01)', () => {
    const s = code('src/screens/lab/amplitude/AmplitudeOrientation.tsx');
    assert.match(s, /const lockedPreview = gate === 'locked' && isMemberOnlyLabRoute\(route\.name, route\.params\);/);
    assert.match(s, /if \(done \|\| overlaysSuppressed \|\| sampling \|\| lockedPreview\) return <Screen \{\.\.\.props\} \/>;/);
    // Skipping marks nothing: the only write stays the page's own CONTINUE.
    const gated = s.slice(s.indexOf('export function withAmplitudeOrientation'));
    assert.doesNotMatch(gated, /markAmplitudeOrientation|setAmplitudeOrientation/);
  });
  it('a locked preview holds the lab’s own intro card (owed, never marked seen) so the display shows behind the lock', () => {
    const s = code('src/features/lab/screenGuide/ScreenGuide.tsx');
    assert.match(s, /import \{ useLabPreview \} from '\.\.\/labPreviewStore';/);
    assert.match(s, /const previewActive = useLabPreview\(\)\.active;/);
    assert.match(s, /const clear = seen === false && focused && !suppressed && !previewActive && /);
  });
});

describe('5. the screen', () => {
  const s = code('src/screens/lab/EarLabScreen.tsx');
  it('the switch: single-section only, above the intro, two buttons with a selected state, ≥ 44 pt, testID + WalkAnchor', () => {
    assert.match(s, /\{section \? <LabMenuViewSwitch view=\{view\} onChange=\{changeView\} \/> : null\}\s*<Text style=\{\[styles\.intro/);
    assert.match(s, /<WalkAnchor id="labmenu\.viewSwitch">\s*<View testID="lab-menu-view-switch" nativeID="lab-menu-view-switch"/);
    assert.match(s, /accessibilityRole="button"\s*accessibilityLabel=\{c\.said\}\s*accessibilityState=\{\{ selected: on \}\}/);
    assert.match(s, /viewHalf: \{ flex: 1, minHeight: 44,/);
    assert.match(s, /\{ view: 'category', label: 'BY CATEGORY', said: 'By category' \},\s*\{ view: 'path', label: 'LEARNING PATH', said: 'Learning path' \},/);
    assert.match(s, /viewHalfOn: \{ backgroundColor: colors\.amber \}/);
    assert.match(s, /viewTextOn: \{ color: '#0c0c0c' \}/);
    assert.doesNotMatch(s, /Animated|LayoutAnimation|withTiming/, 'no animation on the switch');
  });
  it('announces the change', () => {
    assert.match(s, /AccessibilityInfo\.announceForAccessibility\(VIEW_ANNOUNCEMENT\[next\]\);/);
    assert.equal(PATH.VIEW_ANNOUNCEMENT.path, 'Labs shown in suggested order');
    assert.equal(PATH.VIEW_ANNOUNCEMENT.category, 'Labs shown by category');
  });
  it('the path line, word for word', () => {
    assert.equal(PATH.PATH_LINE.fundamentals, 'A suggested order for a new learner. Any lab can be opened at any time.');
    assert.equal(PATH.PATH_LINE.training, 'A suggested order that starts where Audio Fundamentals ends. Any lab can be opened at any time.');
    assert.match(s, /<Text style=\{\[styles\.pathLine, wide && readingText\]\}>\{PATH_LINE\[section\]\}<\/Text>/);
  });
  it('the path tiles go through the category view’s own rules and open', () => {
    assert.match(s, /locked=\{\(leaf\) => leafLocked\(leaf, section\) && leaf\.status !== 'development'\}/);
    assert.match(s, /free=\{\(leaf\) => freeIncluded\(leaf, section\)\}/);
    assert.match(s, /onOpen=\{\(leaf\) => openLeaf\(leaf, section\)\}/);
    assert.match(s, /const pathLeaves = useMemo\(\(\) => \(section \? learningPathLeaves\(section\) : \[\]\), \[section\]\);/);
    // the same glass tile with its image artwork
    assert.match(s, /backgroundImage=\{labTileArt\(leaf\.name\)\}/);
  });
  it('step badge ≥ 9 pt via fitValue, green once done; never "N of total"', () => {
    assert.match(s, /<Text style=\{\[styles\.stepNum, done && styles\.stepNumDone\]\} \{\.\.\.fitValue\(13\)\}>\{step\}<\/Text>/);
    const pathCode = s.slice(s.indexOf('function PathTopLine('), s.indexOf('const SECTIONS = ['));
    assert.doesNotMatch(pathCode, /of \$\{/);
    assert.doesNotMatch(pathCode, /\bof (?:\{|total)/);
    assert.doesNotMatch(code('src/screens/lab/learningPath.ts'), /of \$\{/);
  });
  it('spoken labels start with the step, then Up next where it applies; MIKING eyebrow in path view only', () => {
    assert.match(s, /accessibilityLabel=\{`\$\{path \? `Step \$\{path\.step\}\. ` : ''\}\$\{leaf\.startHere \? 'Start here\. ' : ''\}\$\{path\?\.upNext \? 'Up next\. ' : ''\}/);
    assert.match(s, /\{path\?\.miking \? <Text style=\{styles\.mikingEyebrow\}>MIKING<\/Text> : null\}/);
    assert.match(s, /\{upNext \? <Text style=\{styles\.upNext\}>UP NEXT<\/Text> : null\}/);
  });
  it('the category view is unchanged: START HERE as before when there is no path', () => {
    assert.match(s, /\) : \(\s*<>\{leaf\.startHere \? <Text style=\{styles\.startHere\}>START HERE<\/Text> : null\}<\/>\s*\)\}/);
    assert.match(s, /<LeafTile[\s\S]{0,400}onPress=\{\(\) => openLeaf\(leaf, sec\.key\)\}/);
  });
});

describe('6. the Advanced end screens follow the path (HOLD 8)', () => {
  // route → the end-screen ids that host it (the S4 map, for the path's routes).
  const keysOf = (route: string): string[] =>
    route === 'MikingHub'
      ? Object.keys(LAB_END_CONTENT).filter((k) => k.startsWith('miking-'))
      : route === 'SoundSystemsLab'
        ? []
        : Object.entries(LAB_END_CONTENT)
            .filter(([k]) => OWN[k] === route)
            .map(([k]) => k);
  const OWN: Record<string, string> = {
    oscillator: 'OscillatorLab', harmonic: 'HarmonicLab', noise: 'NoiseLab', envelope: 'EnvelopeLab', eq: 'EqLab', 'eq-lab': 'EqLabHome',
    compression: 'CompressionLab', gate: 'GateLab', limiter: 'LimiterLab', deesser: 'SmartProcessorsLab', delay: 'DelayLab', reverb: 'ReverbLab',
    chorus: 'ChorusLab', flanger: 'FlangerLab', phaser: 'PhaserLab', distortion: 'DistortionLab', fm: 'FmLab', modular: 'ModularLab',
    phase: 'PhaseLab', stereo: 'StereoLab', binaural: 'BinauralLab', 'ear-training': 'EarTrainingLab', speech: 'SpeechLab', micselect: 'MicSelectLab',
    bass: 'BassLab', tuning: 'TuningLab', autotune: 'AutotuneLab', harmonograph: 'HarmonographLab', cymatics: 'CymaticsLab', 'drum-tuning': 'DrumTuningLab',
    'room-design': 'RoomDesignLab', patchbay: 'PatchbayLab', 'mixing-beg': 'BeginningMixingLab', 'mixing-adv': 'AdvancedMixingLab', mastering: 'MasteringLab',
    'mixing-guides': 'MixingGuides', preprod: 'PreProdLab', postprod: 'PostProdLab', 'game-audio': 'GameAudioLab', tube: 'TubeLab', amp: 'AmpLab',
    af_speaker_coverage: 'SpeakerLab', af_cable_install: 'CableInstallLab', 'stage-plot': 'StagePlotLab', 'dj-systems': 'DJSystemsLab',
  };
  /** Routes the end-screen card can open bare (the production labs need params). */
  const NEEDS_PARAMS = new Set(['PreProdLab', 'PostProdLab']);
  it('each Advanced lab points to the next path lab with a bare route (a Miking family skips its own hub)', () => {
    const path = PATH.learningPathLeaves('training');
    const wrong: string[] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const here = path[i];
      for (const k of keysOf(here.route!)) {
        const fam = PATH.mikingFamilyOf(here);
        if (fam && k !== `miking-${fam}`) continue;
        let j = i + 1;
        while (j < path.length && (NEEDS_PARAMS.has(path[j].route!) || (fam && path[j].route === 'MikingHub'))) j++;
        const want = path[j].route;
        const got = LAB_END_CONTENT[k]?.next?.route;
        if (got !== want) wrong.push(`${k}: ${got} ≠ ${want}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
  it('the Fundamentals next links are untouched (they already follow the path)', () => {
    assert.equal(LAB_END_CONTENT.af_amplitude.next!.route, 'FoundationsCourse');
    assert.equal(LAB_END_CONTENT['connector-select'].next!.route, 'GainLabHome');
    assert.equal(LAB_END_CONTENT.af_digital_audio.next!.route, 'MeterLab');
  });
});
