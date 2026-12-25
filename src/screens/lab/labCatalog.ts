/**
 * labCatalog — the data-driven hierarchy behind the Audio Fundamentals &
 * Training Lab (owner IA restructure 2026-08-01). Every lab lives under a
 * SUBJECT category, in one of two top-level sections:
 *   • AUDIO FUNDAMENTALS (free + required) — divided into SOUND then SIGNAL.
 *   • TRAINING LAB (members-only) — the former "Audio Processing" split into
 *     smaller subjects (Equalization, Dynamics, Time Effects, Modulation,
 *     Distortion, Phase), plus Synthesis, Spatial, Pitch, Instruments, Mixing,
 *     Voice, Electronics, and the Calculator Lab in its own subject.
 *
 * The big module hubs (Wave Physics, Digital Audio Systems, Visual Audio
 * Analysis) are listed as single labs that OPEN their own module drill-down.
 * Planned labs are `status: 'development'` rows sorted in with the active labs
 * of their subject (§1.7: no dead links). Counts are computed, never hard-coded.
 */
import type { RootStackParamList } from '../../navigation/types';
import { computeLabRouteMembership } from './labMembership';
import { lessonsOf, readyLabs } from './miking/data/registry';
import { safetyElectricalVisible } from './safetyElectricalGate';
import { electronicsBenchVisible } from './electronicsBenchGate';

/**
 * MIKING LABS RELEASE GATE (owner 2026-10-06: "Go to Apple sooner with the
 * Miking labs hidden for now until I give the approval ok").
 *
 * Hidden in store builds (App Review, testers). Shown in development and in
 * the owner's Pixel test update, which is published with
 * EXPO_PUBLIC_MIKING_PREVIEW=1 on the `preview` branch only.
 *
 * ON THE OWNER'S APPROVAL: set MIKING_PUBLIC to true and publish an update —
 * JS only, no new build.
 */
export const MIKING_PUBLIC = true; // owner 2026-10-09: public in the store build (62 labs)
export function mikingVisible(): boolean {
  return (
    MIKING_PUBLIC ||
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    process.env.EXPO_PUBLIC_MIKING_PREVIEW === '1'
  );
}

/**
 * MIXING GUIDES RELEASE GATE (owner 2026-10-07: the same mechanism as the
 * Miking Labs — hidden on store builds until the owner approves).
 *
 * Shown in development and in the owner's Pixel test update (published with
 * EXPO_PUBLIC_MIKING_PREVIEW=1 on the `preview` branch only — the one preview
 * switch both hidden labs share).
 *
 * ON THE OWNER'S APPROVAL: set MIXING_PUBLIC to true and publish an update —
 * JS only, no new build.
 */
export const MIXING_PUBLIC = true; // owner 2026-10-09: public in the store build (62 labs)
export function mixingGuidesVisible(): boolean {
  return (
    MIXING_PUBLIC ||
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    process.env.EXPO_PUBLIC_MIKING_PREVIEW === '1'
  );
}

/**
 * SAFETY & ELECTRICAL RELEASE GATE (Phase 6, owner's go 2026-12-15, must-do
 * D89): the same mechanism as the two gates above, for the Audio Fundamentals
 * subject "Safety & Electrical" and its two labs. Hidden on store builds
 * (ABSENT: no subject, no row, never greyed) until the owner approves; shown
 * in development and in the Pixel test update (EXPO_PUBLIC_MIKING_PREVIEW=1).
 *
 * ON THE OWNER'S APPROVAL: set SAFETY_ELECTRICAL_PUBLIC to true (in
 * ./safetyElectricalGate, where the constant lives so labEndContent can read
 * it too) and publish an update. JS only, no new build.
 */
export { SAFETY_ELECTRICAL_PUBLIC, safetyElectricalVisible } from './safetyElectricalGate';
/** The Electronics Workbench's own hidden switch (Phase 6, owner's go 2026-12-20, must-do D89): same pattern. */
export { ELECTRONICS_BENCH_PUBLIC, electronicsBenchVisible } from './electronicsBenchGate';

/**
 * The Calculator Laboratory's row count, worked out on first READ (perf start
 * trim, owner 2026-10-04 "do … the members-only gate").
 *
 * withMembershipPreview sits in RootNavigator and reads this file at app start
 * for two answers — is a route members-only, and what is the lab called. A
 * static `import { WORKSPACES } from './calc/registry'` pulled every calculator
 * workspace (17 modules, ~500 KB of formulas) into the first frame for one number that only
 * the Lab landing and the Curriculum subtitle ever show. The registry is now
 * `require`d the first time that number is asked for, and remembered: the same
 * count, from the same registry, so nothing reads differently. The gate never
 * touches it (labMembership reads routes, names and sections only).
 */
type CalcRegistryModule = typeof import('./calc/registry');
let calcFunctionCountMemo: number | null = null;
function calcFunctionCount(): number {
  if (calcFunctionCountMemo === null) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { WORKSPACES } = require('./calc/registry') as CalcRegistryModule;
    calcFunctionCountMemo = WORKSPACES.reduce((a, w) => a + w.functions.length, 0);
  }
  return calcFunctionCountMemo;
}

/** Which top-level section a category lives under: AUDIO FUNDAMENTALS is the
 *  required part (core labs free, deeper labs `member: true`), TRAINING LAB is
 *  entirely members-only. */
export type LabSection = 'fundamentals' | 'training';

/** One tappable lab (leaf). `route` is a real screen; `params` for hub-module
 *  deep-links (e.g. the Signal Detective module inside the Meter lab). A leaf
 *  marked `status: 'development'` is a planned lab with NO route yet — it shows
 *  as a non-tappable "in development — soon to be released" row (§1.7: no dead
 *  links). */
export type LabLeaf = {
  name: string;
  blurb: string;
  route?: keyof RootStackParamList;
  params?: object;
  status?: 'development';
  /** Stable audio_fundamentals lab key — matches the labs-catalog seed and the
   *  mark_lab_complete RPC (R6c). Present only on the 11 fundamentals labs that
   *  count toward the universal certificate requirement. IMMUTABLE once live. */
  key?: string;
  /** Member-only override for a lab that lives in a FREE section (owner
   *  2026-08-23). Most of Audio Fundamentals is free, but these deeper labs
   *  require Academy membership. Lock = `leaf.member || section === 'training'`.
   *  Training-section labs don't need this (the section already gates them). */
  member?: boolean;
  /** A count line under the blurb on the Labs menu tile — e.g. the Miking
   *  family tiles' "17 Miking Lab Lessons" (owner 2026-10-06). */
  countLine?: string;
  /** ADDITIVE (lab fix round 1, 2026-11-14, quick win 12 / section 7; owner:
   *  "Begin fixing all bugs found and do obvious ... fixes as you suggested in
   *  the report"). The Labs menu TILE shows the blurb in three lines at most,
   *  and 34 of 65 were cut there "so the visible words are often the hardest
   *  ones" (G8). A blurb too long for the tile carries this short form, written
   *  to fit three lines at 390 wide with its meaning first; the tile shows it
   *  and the full `blurb` stays everywhere else (the read-aloud label too). */
  tileBlurb?: string;
  /** ADDITIVE (2026-11-14, quick win 12): a START HERE marker on the Labs
   *  menu tile. A marker only — never a lock, never an order. */
  startHere?: boolean;
};

/** An optional middle "Lab Family" grouping inside a category. */
export type LabFamily = { name: string; labs: LabLeaf[] };

type Common = {
  id: string;
  /** Short glyph icon in the design language's tag-badge. */
  glyph: string;
  /** Category tint. Amber is the default for every subject; 'purple' marks
   *  the Calculator Laboratory, matching the purple Σ the glossary already
   *  uses to open it (owner 2026-09-17). */
  accent?: 'amber' | 'purple';
  name: string;
  /** One-sentence description shown on the category card. */
  description: string;
  /** How the count reads (default "N Labs"). */
  countLabel?: (n: number) => string;
  /** Top-level section. */
  section: LabSection;
  /** Exempt from its section's membership lock (owner 2026-09-01): the Audio
   *  Calculator Laboratory is ALWAYS accessible — free users get it with the
   *  weekly calculation cap, members without one. */
  alwaysFree?: boolean;
  /** Standalone labs listed INLINE under the category (in addition to its
   *  families/labs, or beneath a hub). */
  extraLabs?: LabLeaf[];
  /** ADDITIVE (2026-11-14, quick win 12): the name of one of `labs` that the
   *  menu lists FIRST, ahead of the families (Miking Techniques:
   *  Microphone Selection before the 128 miking lessons — G8: "Microphone
   *  Selection Lab is last, after 128 miking lessons and Bass Guitar
   *  Physics"). Counts and every other list are unchanged. */
  firstLab?: string;
};

/** Note shown on a planned-lab row.
 *
 *  CURRENTLY UNUSED, ON PURPOSE. The owner removed every placeholder row on
 *  2026-09-17 ("remove the planned modules — I will add them to a future
 *  update"), so no leaf carries `status: 'development'` and this string renders
 *  nowhere. The MECHANISM is kept, not deleted: the `status` field, this note
 *  and the three screens that read it are all still wired, so the future update
 *  switches them back on by adding rows — no new plumbing. Same shape as
 *  cymatics'
 *  `PLANNED_AREAS = []`.
 *
 *  Its wording was changed to "Coming Soon" earlier the same day, reversing the
 *  2026-08-10 no-promise rule. That reversal now affects nothing visible, but
 *  the caution survives for whoever re-adds a row: App Store review has
 *  historically read "coming soon" placeholders as an incomplete-app signal
 *  under guideline 2.1, and the older wording ("Planned lab — not open yet.")
 *  carried the same meaning without the forward promise. See
 *  docs/APE_PRODUCTION_LABS_PLAN_2026_09_17.md §11. */
export const DEV_NOTE = 'Coming Soon';

/** A category is either a HUB (opens an existing lab home that owns its own
 *  drill-down; count = that lab's module registry length) or a LIST (opens a
 *  category-detail screen listing its labs, optionally grouped into families). */
export type LabCategory = Common &
  (
    | { kind: 'hub'; route: keyof RootStackParamList; params?: object; count: number; hubBlurb: string }
    | { kind: 'list'; families?: LabFamily[]; labs?: LabLeaf[] }
  );

const labsPlural = (n: number) => `${n} ${n === 1 ? 'Lab' : 'Labs'}`;
/** A Miking family tile's count line (owner 2026-10-06): "17 Miking Lab Lessons", no chevron. */
/** Miking family blurbs too long for a Labs menu tile (2026-11-14, see
 *  LabLeaf.tileBlurb). */
const MIKING_TILE_BLURBS: Partial<Record<string, string>> = {
  broadcast: 'Miking speech for broadcast and sport, studio to arena',
};
function withMikingTileBlurbs<T extends { params: { lab: string } }>(tiles: T[]): (T & { tileBlurb?: string })[] {
  return tiles.map((t) => (MIKING_TILE_BLURBS[t.params.lab] ? { ...t, tileBlurb: MIKING_TILE_BLURBS[t.params.lab] } : t));
}

export const mikingLessonCount = (n: number) => `${n} Miking Lab ${n === 1 ? 'Lesson' : 'Lessons'}`;

const RAW_LAB_CATEGORIES: LabCategory[] = [
  // ── AUDIO FUNDAMENTALS: Sound · Acoustics · Signal ───────────────────
  // Owner 2026-08-10: three fundamentals categories. Owner 2026-08-23: the
  // section is no longer all-free — the core intro labs (Level & Amplitude,
  // Foundations of Sound, Wave Physics) stay free; deeper labs carry
  // `member: true` and lock for non-members (all of Signal, plus Sound
  // Playground, Mic Principles, Speaker Placement & Coverage).
  // Owner 2026-11-21 (D74): Fundamentals holds only what EVERY student needs
  // (Speaker Placement, Cable Dressing, Patchbay and Room Design moved to Training),
  // and the FIRST lab of each category is free for everyone (Signal Chain Builder).
  {
    id: 'sound',
    glyph: '🔊',
    name: 'Sound',
    description: 'What sound is and how we hear and capture it — waves, amplitude, frequency, harmonics, hearing, microphones.',
    section: 'fundamentals',
    kind: 'list',
    labs: [
      // START HERE (owner 2026-08-12): the app-wide blue→red level/amplitude
      // color language, taught once. First lab in Audio Fundamentals, before
      // any other visual audio lab.
      { name: 'Understanding Level & Amplitude', blurb: 'The blue-to-red color language that every Academy display uses for level and amplitude. Learn it here, and you will recognize it on every display.', route: 'AmplitudeLab', key: 'af_amplitude', startHere: true, tileBlurb: 'The blue-to-red colors every display here uses for level.' },
      { name: 'Foundations of Sound', blurb: 'Air, waves, amplitude, wavelength, phase, harmonics — sound made visible, module by module.', route: 'FoundationsCourse', key: 'af_foundations', tileBlurb: 'What sound is, made visible: waves, wavelength, harmonics.' },
      { name: 'Sound Playground', blurb: 'A sandbox for every Foundations control and display at once.', route: 'FoundationsPlayground', key: 'af_sound_playground', member: true },
      { name: 'Microphone Principles', blurb: 'Pickup patterns, proximity, off-axis, plosives, stereo pairs — and what cupping the mic really does.', route: 'MicLab', key: 'af_mic_principles', member: true, tileBlurb: 'How a mic hears: pickup patterns, distance and angle.' },
      // The dosimeter itself is NOT a catalog lab (owner 2026-08-12): it runs
      // silently in the background; the user interacts with it ONLY from the
      // Measurement & Analysis Tools menu (readout + popup) and the 15-minute
      // check-ins inside audio tools/labs.
    ],
  },
  {
    id: 'acoustics',
    glyph: '🏛',
    name: 'Acoustics',
    description: 'How sound behaves in real spaces — reflection, absorption, interference and standing waves.',
    section: 'fundamentals',
    kind: 'list',
    labs: [
      { name: 'Wave Physics Laboratory', blurb: 'Reflection, absorption, interference, coverage, standing waves, arrays — room behavior.', route: 'WaveLab', key: 'af_wave_physics', tileBlurb: 'How sound behaves in a room, from reflection to standing waves.' },
    ],
  },
  {
    id: 'signal',
    glyph: '📶',
    name: 'Signal',
    description: 'Sound as a signal — digital audio, analysis displays, and the signal chain.',
    section: 'fundamentals',
    kind: 'list',
    labs: [
      // ORDER (owner 2026-11-21, D74; revised the same day): the meters first,
      // because reading a display is the skill every later lab leans on and
      // the most striking free taste of the Academy (owner: Signal Chain
      // "is not very impressive to inspire users to sign up"). Then the chain
      // map, what carries it, choosing the cable, levels at every stage, into
      // digital, then Signal Detective (module 11 of the meter lab, so they
      // share an end screen) as the final check. The FIRST lab of every
      // Fundamentals category is free for everyone (owner 2026-11-21): Visual
      // Audio Analysis is free, and its ten display modules with it; Signal
      // Detective stays members-only (MeterModule is gated by module id).
      { name: 'Visual Audio Analysis', blurb: 'Waveform, spectrum, spectrogram, waterfall, phase, correlation, LUFS, peak, RMS, VU.', route: 'MeterLab', key: 'af_visual_analysis', tileBlurb: 'What each meter and display shows about a signal.' },
      { name: 'Signal Chain Builder', blurb: 'The rack in this lab runs in a fixed order: Generator → Low Cut → EQ → Comp → Gate → Dist → Mod → Delay → Reverb → Stereo → Limiter → Output. Most engineers would put the gate before the compressor, so the compressor doesn’t raise the noise that the gate is there to remove.', route: 'SignalChainLab', key: 'af_signal_chain', member: true, tileBlurb: 'Why the order of the processors in a chain matters.' },
      // FLAGSHIP (owner spec 2026-08-15): connectors, cables, selection,
      // inspection, virtual tester, system challenges, safety-gated final.
      // Placed after the signal-flow labs, before Gain Staging (owner ruling).
      // Owner 2026-08-23: now member-only along with the rest of Signal.
      { name: 'Cable & Connector Fundamentals', blurb: 'What every connector carries, what’s inside the cable, how to connect it safely, and what happens when the wrong one is used.', route: 'CableLab', key: 'af_cables', member: true, tileBlurb: 'What each connector carries, and what is inside the cable.' },
      // Audio Connectors & Cable Selection (owner brief 2026-09-11): the
      // selection-and-diagnosis companion to the fundamentals lab — same
      // verified connector records, new stations (same-connector/different-job
      // matrix, build-the-system scenarios, fault finder, job-final).
      { name: 'Audio Connectors & Cable Selection', blurb: 'A connector’s shape never tells you what signal it carries. Pick the right cable for real systems, refuse the unsafe ones, and track down hidden faults.', route: 'ConnectorSelectLab', key: 'af_connector_select', member: true, tileBlurb: 'A connector’s shape never tells you what signal it carries.' },
      // LIVE (owner 2026-08-07): own home + 8 modules (Signal X-Ray et al).
      { name: 'Gain Staging', blurb: 'Set levels right at every stage — headroom, noise floor, unity gain through the chain.', route: 'GainLabHome', key: 'af_gain_staging', member: true, tileBlurb: 'Levels at every stage: headroom, noise floor and unity gain.' },
      { name: 'Digital Audio Systems', blurb: 'Sampling, Nyquist, aliasing, bit depth, quantization, dither, A/D and D/A conversion.', route: 'DigitalLab', key: 'af_digital_audio', member: true, tileBlurb: 'How sound becomes numbers, and what can go wrong.' },
      { name: 'Signal Detective', blurb: 'Identify the meter, read the display, spot the problem, prescribe the fix.', route: 'MeterModule', params: { id: 'detective' }, key: 'af_signal_detective', member: true },
    ],
  },
  // SAFETY & ELECTRICAL (Phase 6, owner's go 2026-12-15, must-do D89). The 4th
  // Audio Fundamentals subject, after Signal (Grounding decision D1), named
  // "Safety & Electrical" with the Safety lab FIRST and Grounding second
  // (Safety decision S2, accepted 2026-12-15). Both labs are free for everyone
  // (D2, S3): no `member` flag. Plain glass tiles (D15): no tile art.
  // HIDDEN UNTIL APPROVED: the whole subject is ABSENT (never an empty or
  // greyed subject) while safetyElectricalVisible() is false, so a store
  // user's menu, counts and learning path are exactly what they were.
  ...(safetyElectricalVisible()
    ? [
        {
          id: 'safetyelectrical',
          glyph: '⚡',
          name: 'Safety & Electrical',
          description: 'Working safely on every job, and how electricity, power and grounding behave in an audio system.',
          section: 'fundamentals' as const,
          kind: 'list' as const,
          labs: [
            { name: 'Pro Audio Safety Lab', blurb: 'Protecting people, hearing and equipment on every job.', route: 'ProAudioSafetyLab' as const, key: 'af_pro_audio_safety' },
            { name: 'Grounding & Electrical Fundamentals', blurb: 'Electricity, power and grounding in professional audio.', route: 'GroundingElectricalLab' as const, key: 'af_grounding_electrical' },
          ],
        },
      ]
    : []),

  // ── TRAINING LAB ─────────────────────────────────────────────────────
  // Mixing leads the training section (owner GO 2026-09-11): the workflow
  // umbrella the EQ/dynamics/effects labs plug into. Member-only (owner
  // recommendation-approved). Advanced Mixing joins when built.
  {
    // 'mixingworkflow', not 'mixing': the pre-existing "Mixing & Production"
    // category below already holds id 'mixing'. Sharing it produced a duplicate
    // React key in EarLabScreen (which also builds per-leaf state as
    // `${cat.id}:${leaf.name}`), so the two categories could omit or duplicate
    // each other's rows. Caught by the 2026-09-11 QA sweep.
    // SETTLED 2026-09-17: the duplicate is gone. The all-placeholder "Mixing &
    // Production" category was removed with the rest of the placeholders, so
    // this is now the only mixing category. The id stays 'mixingworkflow' —
    // renaming it would change its `labs/:id` deep link for no gain.
    id: 'mixingworkflow',
    glyph: '🎛',
    name: 'Mixing',
    description: 'Balance, clarity, depth, movement and focus — the listening decisions that make a mix.',
    section: 'training',
    kind: 'list',
    labs: [
      // Both labs LIVE (overnight build 2026-09-11; owner ratification pending).
      { name: 'Beginning Mixing', blurb: 'A repeatable process from session prep to a clear, balanced stereo mix — faders first, plugins later.', route: 'BeginningMixingLab', member: true, tileBlurb: 'A repeatable mixing process: faders first, plugins later.' },
      { name: 'Advanced Mixing', blurb: 'Complex routing, parallel paths, phase, translation, stems and professional delivery — repair and deliver a practice mix.', route: 'AdvancedMixingLab', member: true, tileBlurb: 'Routing, parallel paths, phase, stems and delivery.' },
      // Mastering Lab (owner build order 2026-10-01): the stage after the
      // mix — what mastering can and cannot change, the room, the tools, the
      // workflow, loudness at matched level, delivery, a fictional EP.
      { name: 'Mastering Lab: From Final Mix to Release', blurb: 'The final listening, decision-making and delivery stage — what a master can and cannot change, the room, the tools, loudness at matched level, and delivering to the destination’s current spec.', route: 'MasteringLab', member: true, tileBlurb: 'What mastering can and cannot change before release.' },
      // MIXING GUIDES (owner 2026-10-07): a written reference, one guide per
      // music style — what its audience expects and where to start the mix.
      // Members-only. Hidden on store builds until the owner approves
      // (MIXING_PUBLIC above). No count line: the catalog is read at app
      // start, and the guide index stays out of the start graph (perf cap,
      // test/perfStartTrim_20261004) — the hub shows the count.
      ...(mixingGuidesVisible()
        ? [{ name: 'Mixing Guides', blurb: 'What each music style’s audience expects, and where to start the mix — a written reference.', route: 'MixingGuides' as const, member: true }]
        : []),
    ],
  },
  // Production Workflow (owner GO 2026-09-17). The two flagship labs: what
  // happens BEFORE anything is recorded, and what happens after. Plan of record:
  // docs/APE_PRODUCTION_LABS_PLAN_2026_09_17.md. Audio Post-Production is not
  // listed until it is built — placeholder rows were removed app-wide the same
  // day, and adding one back here would undo that.
  {
    id: 'production',
    glyph: '🎬',
    name: 'Production Workflow',
    description: 'Planning a production before it starts, setting up the studio it runs in — room, monitoring and patching — and finishing it after the recording stops.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Audio Pre-Production', blurb: 'Turn a vague brief into a production a crew can actually run — scope, deliverables, people, schedule and budget — and leave with a Production Packet that shows what is still missing.', route: 'PreProdLab', params: { lab: 'preprod' }, member: true, tileBlurb: 'From a vague brief to a plan a crew can actually run.' },
      { name: 'Audio Post-Production', blurb: 'Take a folder of recordings all the way to an accepted delivery: ingest, sync, edit, mix, finish to specification, and prove the files arrived intact. You leave with a Delivery Package and an archive that can still be opened years later.', route: 'PostProdLab', params: { lab: 'postprod' }, member: true, tileBlurb: 'From a folder of recordings to an accepted delivery.' },
      // Moved from Audio Fundamentals (owner 2026-11-21, D74: Fundamentals holds only
      // what EVERY student needs). They keep their af_ keys (IMMUTABLE: student
      // progress is keyed by them); the server labs row's area moves to 'training'
      // and they are required only on the credentials whose job uses them.
      // LIVE, complete (owner brief 2026-09-10; both phases device-passed,
      // copy ratified). af_patchbay key added on the owner's 2026-09-10 ruling
      // (superseded 2026-11-21 D74: moved to Training, key unchanged). Its seed, docs/APE_PATCHBAY_LAB_SEED_2026_09_10.sql,
      // was run (live `labs` row dated 2026-09-11, checked 2026-10-27), so the
      // credit is live.
      { name: 'Patchbay Signal Flow & Normalling', blurb: 'On most bays, the top row is the source and the bottom row is the destination. The lab covers thru, full-normal and half-normal, the switching contact that makes normalling work, and what a patch changes.', route: 'PatchbayLab', key: 'af_patchbay', member: true, tileBlurb: 'How a patchbay connects things, and what a patch changes.' },
      // Room Design & Monitoring Lab (owner spec 2026-10-01): the planning
      // tool that expands the Wave lab's room work — model your room, place
      // the monitors and the listening position, explore, treat, review.
      // Member-only like its neighbour. Not an Audio Fundamentals lab (no af_ key): since
      // 2026-11-19 [MD:D70] its understanding check earns the Training credit tr_room_design.
      { name: 'Room Design & Monitoring', blurb: 'Model your own room, place the speakers and the listening position, see likely modes and reflections, add treatment, save and compare — every number labeled calculated, estimated or measured.', route: 'RoomDesignLab', member: true, tileBlurb: 'Model your room: speakers, listening spot, likely problems.' },
    ],
  },
  // Live Sound Reinforcement (owner brief + GO 2026-09-25): the last lab before
  // launch. One hub with five modes (LEARN · BUILD · ROUTE · OPERATE ·
  // TROUBLESHOOT), fourteen chapters, ten capstones. Member-only.
  {
    id: 'livesound',
    glyph: '📣',
    name: 'Live Sound Reinforcement',
    description: 'Start with an empty venue, then design, wire, route, operate, tune and troubleshoot a complete live sound reinforcement system.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Sound Systems Lab', blurb: 'Begin with an empty venue, then design, wire, route, test, tune and troubleshoot a complete live sound reinforcement system. The lab has fourteen chapters, a venue builder, a live console, an operating walk-through and a bench with twenty-two faults to find.', route: 'SoundSystemsLab', member: true, tileBlurb: 'A live sound system, from an empty venue to a working show.' },
      // DJ Systems Lab (owner GO 2026-10-18): 24 screens on one shared
      // two-deck booth (all in builds 39/23). Members only — nothing free for
      // a guest. Credit [MD:R3]: like every training lab it has no leaf `key`
      // (those are the af_* labs); its completion key is tr_dj, found by this
      // route in trainingLabKeys.ts (added 2026-10-27).
      { name: 'DJ Systems Lab', blurb: 'Connect, cue, mix and troubleshoot a two-deck DJ booth — safe listening, the gear, cables and levels, building the system, gain and meters, headphone cue, faders, EQ and filters, beatmatching, grids and sync, cues, loops and samples.', route: 'DJSystemsLab', member: true, tileBlurb: 'How a two-deck DJ booth is connected, cued and mixed.' },
      // Stage Plot and Channel Designer (owner GO 2026-11-12, listed 2026-11-13
      // [MD:D60] (n)): a working tool — a band's stage, its channel list, its
      // monitors and the packet for the venue. Members only. Credit: its
      // guided task (all five steps done on one stage plot), key tr_stage_plot
      // in trainingLabKeys.ts, found by this route.
      { name: 'Stage Plot and Channel Designer', blurb: 'Draw a band’s stage, connect each performer and instrument to a channel list, plan the monitor mixes, answer the review, and make the packet a venue’s sound engineer works from.', route: 'StagePlotLab', member: true, tileBlurb: 'The stage plot and input list a venue works from.' },
      // Moved from Audio Fundamentals (owner 2026-11-21, D74: Fundamentals holds only
      // what EVERY student needs). They keep their af_ keys (IMMUTABLE: student
      // progress is keyed by them); the server labs row's area moves to 'training'
      // and they are required only on the credentials whose job uses them.
      { name: 'Speaker Placement & Coverage', blurb: 'Dispersion, aim, height and tilt — who stands in the beam, drawn as a live coverage map.', route: 'SpeakerLab', key: 'af_speaker_coverage', member: true, tileBlurb: 'Aim, height and tilt: who a speaker reaches, on a live map.' },
      // Professional installation practice (owner brief 2026-08-24).
      { name: 'Cable Dressing & Installation', blurb: 'How to route, support and protect cable and keep it easy to service — professional installation decisions from plan to final inspection.', route: 'CableInstallLab', key: 'af_cable_install', member: true, tileBlurb: 'How installers route, support and protect cable.' },
    ],
  },
  // Game Audio (owner plan 2026-11-12, listed 2026-11-13 [MD:D60] (e)): a
  // subject of its own. Members only. Credit: every page done, key
  // tr_game_audio in trainingLabKeys.ts, found by this route.
  {
    id: 'gameaudio',
    glyph: '🎮',
    name: 'Game Audio',
    description: 'How a game asks for sound, and how the audio side answers — events, game information, space, music, voice and the mix.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Game Audio Lab', blurb: 'How a game asks for sound, and how the audio side answers — events and game information, variation and loops, distance and walls, music and dialogue, the mix, how many sounds a game can handle at once, testing, and the real tools.', route: 'GameAudioLab', member: true, tileBlurb: 'How a game asks for sound, and how the audio side answers.' },
    ],
  },
  {
    id: 'equalization',
    glyph: '🎚',
    name: 'Equalization',
    description: 'Change the balance of frequencies — graphic, parametric, shelves and filters.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Equalizer', blurb: 'One EQ band: bell, shelves or pass filters, with frequency, gain and Q.', route: 'EqLab' },
      // LIVE (slice 1, owner 2026-08-07): its own home + Seeing Frequency module.
      { name: 'EQ Lab', blurb: 'See and hear frequency content, change it, and find what is wrong with it — live spectrum, filters, training.', route: 'EqLabHome', tileBlurb: 'See and hear what EQ does to frequency content.' },
    ],
  },
  {
    id: 'dynamics',
    glyph: '📉',
    name: 'Dynamics',
    description: 'Control level over time — compression, gating, limiting.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Compression', blurb: 'Threshold, ratio, attack/release, envelope.', route: 'CompressionLab' },
      { name: 'Gate / Expander', blurb: 'Downward expansion, range, hold, chatter.', route: 'GateLab' },
      { name: 'Limiter', blurb: 'Brickwall ceiling, release, gain reduction (GR).', route: 'LimiterLab' },
      // LIVE V1 (owner brief 2026-09-02): the family hub opens with the De-Esser
      // & Sibilance Control lab; the other processors are listed as planned.
      { name: 'Smart Processors Lab', blurb: 'Processors that listen, decide and act — first up: the De-Esser & Sibilance Control lab.', route: 'SmartProcessorsLab', tileBlurb: 'Processors that listen and act, starting with the de-esser.' },
    ],
  },
  {
    id: 'timefx',
    glyph: '⏱',
    name: 'Time Effects',
    description: 'Echoes and spaces — delay and reverb.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Delay', blurb: 'Echoes, slapback, tempo sync, feedback.', route: 'DelayLab' },
      { name: 'Reverb', blurb: 'Rooms, pre-delay, decay, RT60, damping.', route: 'ReverbLab' },
    ],
  },
  {
    id: 'modulation',
    glyph: '🌀',
    name: 'Modulation',
    description: 'Moving notches and detuned voices — chorus, flanger, phaser.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Chorus', blurb: 'Detuned voices, width, modulation.', route: 'ChorusLab' },
      { name: 'Flanger', blurb: 'Sweeping comb-filter notches.', route: 'FlangerLab' },
      { name: 'Phaser', blurb: 'All-pass stages, phase cancellation.', route: 'PhaserLab' },
    ],
  },
  {
    id: 'saturation',
    glyph: '🔥',
    name: 'Distortion & Saturation',
    description: 'Add harmonics — clipping, saturation, tube and tape color.',
    section: 'training',
    kind: 'list',
    labs: [{ name: 'Distortion', blurb: 'Harmonics, clipping, saturation, aliasing.', route: 'DistortionLab' }],
  },
  {
    id: 'phase',
    glyph: '◐',
    name: 'Phase',
    description: 'Polarity vs phase, correlation, mono compatibility.',
    section: 'training',
    kind: 'list',
    labs: [{ name: 'Phase', blurb: 'Polarity vs phase, correlation, mono compatibility.', route: 'PhaseLab' }],
  },
  {
    id: 'synthesis',
    glyph: '∿',
    name: 'Synthesis & Sound Design',
    description: 'Create sound from scratch — oscillators, noise, FM, modular, envelopes.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Oscillators', blurb: 'Sine, square, saw, triangle, pulse: shape and harmonic recipe.', route: 'OscillatorLab' },
      { name: 'Noise', blurb: 'Noise colors from white to violet, slopes, energy per octave.', route: 'NoiseLab' },
      { name: 'Harmonics', blurb: 'Additive synthesis, spectrum, Fourier.', route: 'HarmonicLab' },
      { name: 'FM Synthesis', blurb: 'Carrier + modulator: ratio, index, and sidebands.', route: 'FmLab' },
      { name: 'Modular Synth', blurb: 'VCO · VCF · VCA · LFO · envelope · sequencer — signal flow and patching.', route: 'ModularLab' },
      // LIVE (owner brief 2026-09-02): the Sound Envelope & Transients Lab.
      { name: 'Sound Envelope & Transients Lab', blurb: 'Attack, transient, decay, sustain, release, duration — how a sound evolves over time at its source.', route: 'EnvelopeLab', tileBlurb: 'How a sound starts, sustains and fades over time.' },
      // REMOVED 2026-09-17 (owner): 'Sample Lab' placeholder — returns in a
      // future update. See the note on DEV_NOTE.
    ],
  },
  {
    id: 'spatial',
    glyph: '🎧',
    name: 'Stereo & Spatial',
    description: 'Width and placement — stereo imaging and binaural space.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Stereo Imaging', blurb: 'Pan, width, Mid/Side, mono-fold.', route: 'StereoLab' },
      { name: 'Binaural Panner', blurb: 'Move sound objects around your head in a binaural mix for headphones.', route: 'BinauralLab' },
    ],
  },
  {
    id: 'pitch',
    glyph: '🎵',
    name: 'Pitch & Tuning',
    description: 'Pitch correction, pitch on a string, tuning systems and drum tuning.',
    section: 'training',
    kind: 'list',
    labs: [
      { name: 'Autotune', blurb: 'Pitch correction on the cents grid — amount, retune speed.', route: 'AutotuneLab' },
      // Bass Guitar Physics (moved here from Instruments & Recording, owner
      // 2026-11-23: "it demonstrates pitch moovement/placement on the bass...
      // Better there than Instruments and Recording"). It sits before Tuning &
      // Temperament because its end screen sends the learner there next.
      { name: 'Bass Guitar Physics', blurb: 'String division, wavelength, harmonics, and how frets make musical intervals.', route: 'BassLab' },
      // LIVE (owner build spec 2026-09-02): the former 'Tunings Lab'
      // placeholder, built as the fourteen-chapter Tuning & Temperament Lab.
      { name: 'Tuning & Temperament Lab', blurb: 'How musical scales are built, heard, and compared — pure fifths, the comma, just intonation, meantone, and equal temperament.', route: 'TuningLab', tileBlurb: 'How musical scales are built, heard and compared.' },
      // Drum Tuning Lab (owner spec 2026-10-01; moved here from Instruments &
      // Recording by the owner the same day): prepare, tune, listen to and
      // troubleshoot acoustic drums on a synthesized membrane model — seven
      // chapters, each with a named interactive. Member-only like its
      // neighbours (the training section); `member: true` stated anyway so
      // the gate never depends on the section alone.
      { name: 'Drum Tuning Lab', blurb: 'Prepare, tune, listen to and troubleshoot acoustic drums — turn one rod and hear the warble, even out a head lug by lug, compare batter/resonant relationships, tune a snare, toms and a kick for the sound you want, build the tom range, diagnose by symptom.', route: 'DrumTuningLab', member: true, tileBlurb: 'How acoustic drums are tuned, lug by lug, head by head.' },
    ],
  },
  {
    // Sound Visualization (owner 2026-08-10): a members-only area for seeing
    // sound take shape — cymatics and other visual forms.
    //
    // Harmonograph has been in both places. It went to Pitch & Tuning on
    // 2026-08-23 (it does teach frequency ratios as musical intervals) and came
    // back here on 2026-09-17 at the owner's instruction: what a user actually
    // does in it is WATCH a drawing appear, which is this category's whole
    // subject, and it belongs beside Cymatics rather than beside Autotune.
    id: 'visualization',
    glyph: '👁',
    name: 'Sound Visualization',
    description: 'Seeing sound take shape — cymatic plate patterns and other visual forms of vibration.',
    section: 'training',
    kind: 'list',
    labs: [
      // LIVE Phase 1 (owner GO 2026-09-16, spec docs/APE_CYMATICS_LAB_SPEC_2026_09_16.md):
      // standalone lab home + Chladni Plate Studio + theory/integrity modules
      // + guided experiments. Liquid / membrane / harmony / art phases follow.
      { name: 'Cymatics Lab: Sound Made Visible', blurb: 'Chladni plates, a liquid dish on a shaker, a drumhead and a loudspeaker cone — build a plate, drive it with a tone, watch sand find the still lines; shake a liquid hard enough to form standing waves, called Faraday waves; tune a drum and hear why a timpani has a pitch; sweep a cone into breakup; save, color, compare and print your patterns. Find out why a frequency has no shape of its own.', route: 'CymaticsLab', tileBlurb: 'Sound made visible on plates, liquid, drums and cones.' },
      { name: 'Harmonograph', blurb: 'How frequency ratios make musical intervals, drawn as moving Lissajous curves.', route: 'HarmonographLab' },
    ],
  },
  {
    // Renamed from 'Instruments & Recording' (owner 2026-11-23: "They are all about miking
    // techniques for instruments nad sceenarios. it needs a better title"; he chose
    // "Miking Techniques"). The id stays 'instruments': routes, tests and tile art key on it.
    id: 'instruments',
    glyph: '🎤',
    name: 'Miking Techniques',
    description: 'Choosing a microphone and placing it for instruments, voices, ensembles, broadcast and field work.',
    section: 'training',
    kind: 'list',
    // Microphone Selection first in the group (quick win 12, 2026-11-14).
    firstLab: 'Microphone Selection Lab',
    labs: [
      // REMOVED 2026-09-17 (owner): 'Instrument Recording Lab' placeholder —
      // returns in a future update. See the note on DEV_NOTE.
      // LIVE (owner spec 2026-08-12): 9 lessons + Choose-the-Mic challenge +
      // optional mic-locker exercise. Selection & characteristics only — the
      // physics/technique labs stay separate.
      { name: 'Microphone Selection Lab', blurb: 'Read the specs, weigh the job, make a defensible choice — types, characteristics, patterns, and the Choose-the-Mic challenge.', route: 'MicSelectLab', tileBlurb: 'What makes one mic right for a job: specs, type, pattern.' },
    ],
    // MIKING LABS (owner GO 2026-10-04, plan §6: "inside Training Labs, as a
    // Miking Labs section in the Instruments & Recording area", the group now named Miking Techniques). One tile per
    // instrument FAMILY, straight on this menu (owner 2026-10-06: "those
    // tiles (membranophone, aerophone, etc.) should be on the member lab
    // menu, not inside another menu") — Membranophones, Idiophones,
    // Aerophones, Chordophones, then Voice & Ensemble and the rest — each the
    // lab with a READY lesson (data/registry.ts), opening its lessons. No
    // ready lab, no tile (no placeholder rows). Members-only (ruling:
    // members + grayed preview).
    // Hidden on store builds until the owner approves (src/config/mikingRelease.ts).
    families: mikingVisible() ? [
      {
        name: 'Miking Labs',
        labs: withMikingTileBlurbs(readyLabs().map((l) => ({ name: l.family, blurb: l.familyBlurb, countLine: mikingLessonCount(lessonsOf(l.id).length), route: 'MikingHub' as const, params: { lab: l.id }, member: true }))),
      },
    ] : [],
  },
  // REMOVED 2026-09-17 (owner): the whole "Mixing & Production" category
  // (id 'mixing'). All three of its rows were placeholders — Mixing Principle,
  // Room Mode Testing, Custom Room Treatment Design — so dropping them would
  // have left an empty category card reading "0 Labs". They return in a future
  // update. This also settles the duplicate flagged in the note on
  // 'mixingworkflow' above: the live "Mixing" category is now the only one.
  // A stale `labs/mixing` deep link degrades to the category screen's own
  // "not available" state (linking.ts), so no dead link is created.
  {
    id: 'voice',
    glyph: '🗣',
    name: 'Voice & Speech',
    description: 'The voice — formants, intelligibility, de-essing.',
    section: 'training',
    kind: 'list',
    // LIVE (owner brief 2026-09-02): "How Human Speech Works" — visual, paged.
    labs: [{ name: 'Speech & Voice Lab', blurb: 'How human speech works — anatomy, voicing, vowels and formants, consonants, plosives, sibilance, mic distance, how voices differ, and common speech problems.', route: 'SpeechLab', tileBlurb: 'How human speech works: voicing, vowels, consonants.' }],
  },
  {
    id: 'electronics',
    glyph: '⚡',
    name: 'Audio Electronics',
    description: 'Inside the analog gear — circuits, tubes, and amplifiers.',
    section: 'training',
    kind: 'list',
    labs: [
      // Electronics Workbench (Phase 6, owner's go 2026-12-20, must-do D89): an OPTIONAL members-only
      // Training lab (decision E1), listed first here; server key tr_electronics_bench (E23: this build
      // IS the P12 lab). HIDDEN UNTIL APPROVED: the row is ABSENT while electronicsBenchVisible() is false
      // (electronicsBenchGate.ts), so a store user's menu, counts and learning path are unchanged.
      // Plain glass tile until the owner supplies an image (E18): no tile art.
      ...(electronicsBenchVisible()
        ? [{ name: 'Electronics Workbench', blurb: 'Circuits, parts and bench measurements for audio work: read a schematic, measure safely, and find the fault on a service bench.', route: 'ElectronicsWorkbenchLab' as const, member: true, tileBlurb: 'Circuits, parts and safe bench measurements.' }]
        : []),
      { name: 'Vacuum Tube Fundamentals', blurb: 'How a tube amplifies by controlling electron flow — with an Electron View that shows the electrons moving.', route: 'TubeLab', tileBlurb: 'How a tube amplifies by steering a flow of electrons.' },
      // The planned 'Cable Troubleshooting Lab' and 'Audio Connectors and
      // Connections Lab' rows were REMOVED (owner ruling 2026-08-15) —
      // superseded by the free Cable & Connector Fundamentals lab (CableLab).
      // The 'Patchbay Lab' PLANNED placeholder was REMOVED (owner ruling
      // 2026-09-14, device pass): the full Patchbay Signal Flow & Normalling
      // lab (route 'PatchbayLab') ships live under Signal → Connectors, so a
      // "coming soon" row here was redundant and misleading.
      // LIVE (owner build spec 2026-09-02): the former 'Amplifier Types Lab'
      // placeholder, built as the eight-module Amplifier Principles Lab.
      { name: 'Amplifier Principles Lab', blurb: 'From transistors and transformers to amplifier classes — what the amplifier is doing, what load it sees, and where the energy comes from.', route: 'AmpLab', tileBlurb: 'What an amplifier does, and where its energy comes from.' },
    ],
  },
  {
    id: 'eartraining',
    glyph: '👂',
    name: 'Ear Training',
    description: 'Critical listening drills — hear a change, then see it measured.',
    section: 'training',
    kind: 'list',
    labs: [
      {
        name: 'Ear Training Lab',
        blurb: 'Frequencies, EQ moves, bands, noise colors and more — generated test signals, fair scoring, and the analyzer view of every answer.',
        route: 'EarTrainingLab', tileBlurb: 'Frequencies, EQ moves and noise colors, heard and scored.',
      },
    ],
  },
  {
    id: 'calculators',
    // SIGMA, not the pocket-calculator emoji: U+1F5A9 has no glyph in the
    // Android system font and rendered as a tofu box on the Pixel. Sigma is
    // also the app's established calculator mark (the purple Σ in the
    // glossary opens this same lab).
    glyph: 'Σ',
    accent: 'purple',
    name: 'Audio Calculator Laboratory',
    description: 'Professional audio math, with the reasoning behind each result.',
    section: 'training',
    // Always open, to every tier (owner 2026-09-01) — free accounts are limited
    // by the weekly calculation cap, not by a lock on the lab.
    alwaysFree: true,
    kind: 'hub',
    route: 'CalcLab',
    // Count the CALCULATIONS (functions), not the workspaces (fix 2026-08-31: the row
    // said "55 Calculators" over 163 ratified functions — 166 as of
    // 2026-10-26, per Comp A; the number shown is always computed). Labelled
    // "Calculators": 166 calculators is the owner's term everywhere (app, ads,
    // website; owner 2026-11-01), and the Calculator Lab home tiles total it too. A getter, so the
    // calc registry loads when the count is first shown, not at app start.
    get count() {
      return calcFunctionCount();
    },
    countLabel: (n) => `${n} Calculators`,
    hubBlurb: 'SPL, dB, speaker power, delay, wavelength, room modes, cable loss, Ohm’s law, digital audio and coverage. Carry a result from one calculator into the next.',
  },
];

// PLANNED LABS ARE SHOWN (owner 2026-08-10, corrected): planned/unbuilt labs
// (status:'development') DO appear as visible placeholders — the owner wants
// students to see what the curriculum covers. What we must NOT do is PROMISE a
// feature or imply a TIMELINE ("coming soon", "in development", "soon", "later",
// "arrives with X build"). The dev rows are shown, non-tappable, labeled with a
// neutral, timeline-free note (DEV_NOTE). No filtering here — the full plan is
// the catalog.
export const LAB_CATEGORIES: LabCategory[] = RAW_LAB_CATEGORIES;

/** Computed leaf-lab count for a category (never hard-coded). */
export function categoryCount(cat: LabCategory): number {
  const extra = cat.extraLabs?.length ?? 0;
  if (cat.kind === 'hub') return cat.count + extra;
  const fromFamilies = (cat.families ?? []).reduce((n, f) => n + f.labs.length, 0);
  return fromFamilies + (cat.labs?.length ?? 0) + extra;
}

/** Categories belonging to a top-level section, in catalog order. */
export function sectionCategories(section: LabSection): LabCategory[] {
  // The Audio Calculator Laboratory has its OWN Home card now (owner
  // 2026-09-30: "Remove the Audio Calculator lab out of adv training labs"),
  // so it is no longer listed in the lab menus. Its catalog entry stays for
  // anything that looks it up by id.
  const cats = LAB_CATEGORIES.filter((c) => c.section === section && c.id !== 'calculators');
  // Training Lab is listed A→Z by category name (owner 2026-08-10). Audio
  // Fundamentals keeps its deliberate Sound → Acoustics → Signal order.
  return section === 'training' ? [...cats].sort((a, b) => a.name.localeCompare(b.name)) : cats;
}

/** The individual labs listed INLINE under a category on the landing. A hub's
 *  many modules stay inside the hub itself (opened via its card), so only its
 *  attached extraLabs list here; a 'list' category lists all its real labs plus
 *  any extraLabs. */
export function categoryLabRows(cat: LabCategory): LabLeaf[] {
  if (cat.kind === 'hub') return cat.extraLabs ?? [];
  const rows = [
    ...(cat.families ?? []).flatMap((f) => f.labs),
    ...(cat.labs ?? []),
    ...(cat.extraLabs ?? []),
  ];
  // `firstLab` (2026-11-14): that one lab leads the subject's rows.
  const lead = cat.firstLab ? rows.findIndex((l) => l.name === cat.firstLab) : -1;
  return lead > 0 ? [rows[lead], ...rows.slice(0, lead), ...rows.slice(lead + 1)] : rows;
}

/** Every category rendered as uniform lab ROWS. A hub becomes ONE row that opens
 *  the hub, followed by its attached extraLabs; a 'list' category contributes
 *  all its labs. */
export function categoryEntries(cat: LabCategory): LabLeaf[] {
  if (cat.kind === 'hub') {
    return [{ name: cat.name, blurb: cat.hubBlurb, route: cat.route, params: cat.params }, ...(cat.extraLabs ?? [])];
  }
  return categoryLabRows(cat);
}

/** The card's count label, e.g. "5 Labs" / "166 Calculators". */
export function categoryCountLabel(cat: LabCategory): string {
  const n = categoryCount(cat);
  return (cat.countLabel ?? labsPlural)(n);
}

/** All leaves in a 'list' category, flattened (families, loose labs, extras). */
export function categoryLeaves(cat: LabCategory): LabLeaf[] {
  if (cat.kind === 'hub') return cat.extraLabs ?? [];
  return [...(cat.families ?? []).flatMap((f) => f.labs), ...(cat.labs ?? []), ...(cat.extraLabs ?? [])];
}

export function getCategory(id: string): LabCategory | undefined {
  return LAB_CATEGORIES.find((c) => c.id === id);
}

// ── Membership rule, keyed by SCREEN ROUTE (single source of truth) ──────────
// The SAME rule EarLabScreen paints as a row lock, expressed per screen route,
// so the deep-link / pendingLink screen gate (withMembershipPreview) can never
// disagree with the list. Without this a lab could show a 🔒 in the Ear Lab yet
// open fully via `proaudio://labs/<lab>` (navigation bug hunt 2026-09-14, E1).
// The derivation lives in ./labMembership (node-testable — no calc import).
const LAB_ROUTE_MEMBERSHIP = computeLabRouteMembership(LAB_CATEGORIES);

/**
 * Members-only routes the CATALOG CANNOT NAME.
 *
 * ── WHY THIS EXISTS, AND WHY THE ABSENCE OF IT WAS A BLOCKER ─────────────
 *
 * `LAB_ROUTE_MEMBERSHIP` is derived from the catalog, and the catalog lists
 * LABS. It has no vocabulary for the screens INSIDE a lab, or for a route that
 * exists only as a shared target — so `isMemberOnlyLabRoute` returned false for
 * every one of them, and `withMembershipPreview` (which asks exactly that
 * question) let them straight through.
 *
 * Wrapping those routes in `MemberGated.*` in the navigator therefore did
 * NOTHING, and on 2026-09-17 I compounded it: having "gated" them, I opened the
 * matching deep links in `isClaimedPath`, retiring the accidental protection
 * that had been covering the hole. A non-member opening
 * `proaudio://labs/cymatics/plate` got the live members-only lab — no scrim,
 * audio ungated, completion credited — in both flagship paid labs. Found by a
 * pass-3 pattern sweep looking for exactly this shape of inert gate.
 *
 * The lesson is that the wrapper is not the gate; this predicate is. A route
 * belongs here when it is reachable on its own and lives behind a paid lab.
 */
const MEMBER_ONLY_EXTRA_ROUTES: Record<string, string> = {
  // Inside the Cymatics Lab (its own catalog row is `CymaticsLab`).
  // The Miking family route stays members-only while its tiles are hidden.
  MikingHub: 'Miking Labs',
  // The Electronics Workbench route (Phase 6, 2026-12-20) stays members-only while its row is hidden
  // (electronicsBenchGate.ts): without this, its deep link would open the lab unlocked on a store build.
  ElectronicsWorkbenchLab: 'Electronics Workbench',
  CymaticsModule: 'Cymatics Lab',
  CymaticsPlateStudio: 'Cymatics Lab',
  CymaticsLiquidStudio: 'Cymatics Lab',
  CymaticsMembraneStudio: 'Cymatics Lab',
  CymaticsGallery: 'Cymatics Lab',
  // The production labs. The catalog names `PreProdLab` / `PostProdLab`; the
  // navigator ALSO registers the shared `ProductionLab` target and the two
  // child screens, none of which the catalog can see.
  ProductionLab: 'Production Labs',
  ProductionStage: 'Production Labs',
  ProductionActivity: 'Production Labs',
  ProductionPacket: 'Production Labs',
  // The Sound Systems Lab's five mode screens (the catalog names the hub).
  SoundSystemsLearn: 'Sound Systems Lab',
  SoundSystemsBuild: 'Sound Systems Lab',
  SoundSystemsRoute: 'Sound Systems Lab',
  SoundSystemsOperate: 'Sound Systems Lab',
  SoundSystemsTroubleshoot: 'Sound Systems Lab',
  // ── THE SAME SHAPE, FOUND BY THE PASS-4 VERIFIER ────────────────────
  //
  // Eight more routes sit inside or behind a paid lab and were equally invisible
  // to the catalog. None is reachable today — none appears in `linking.ts`,
  // `isClaimedPath` rejects them, and there is no navigation-state persistence —
  // so this is not a live hole. It is the identical CONFIGURATION that produced
  // the one that was live, and the whole lesson of that bug is that the gap
  // between "not currently reachable" and "gated" is one commit.
  DigitalModule: 'Digital Audio Lab',
  EqModule: 'EQ Lab',
  GainModule: 'Gain Staging Lab',
  EarModule: 'Ear Training Lab',
  AmpModule: 'Amplifier Lab',
  TubeReference: 'Tube Reference',
  TubeCard: 'Tube Reference',
  DeEsserLab: 'De-Esser & Sibilance Control',
  // The Miking Labs lesson host (2026-10-04): the catalog names the hub
  // (`MikingHub`); every lesson opens through this child route.
  MikingLesson: 'Miking Labs',
  // Mixing Guides (2026-10-07): the hub stays members-only while its tile is
  // hidden; one style's guide is a child route the catalog cannot name.
  MixingGuides: 'Mixing Guides',
  MixingGuide: 'Mixing Guides',
};

/** True when EVERY catalog appearance of this screen route is members-only —
 *  so a non-member reaching it by any route (deep link, pendingLink resume, an
 *  Ear Lab row) should get the preview, never the live lab. */
/**
 * Routes whose membership depends on WHICH module they open (owner 2026-11-21,
 * D74): the free Visual Audio Analysis lab opens its ten display modules on the
 * same `MeterModule` route as the members-only Signal Detective (module 11).
 * With params, the rule decides; without params the catalog's answer stands
 * (members-only), so an unknown caller is never let through.
 */
const PARAM_GATED_ROUTES: Record<string, (params: unknown) => boolean> = {
  MeterModule: (params) => (params as { id?: string } | undefined)?.id === 'detective',
};

export function isMemberOnlyLabRoute(route: string, params?: unknown): boolean {
  if (route in MEMBER_ONLY_EXTRA_ROUTES) return true;
  const byParams = PARAM_GATED_ROUTES[route];
  if (byParams && params !== undefined) return byParams(params);
  return LAB_ROUTE_MEMBERSHIP.get(route)?.memberOnly ?? false;
}

/** The lab's display name for a screen route (for the preview upgrade sheet). */
export function labRouteName(route: string): string | undefined {
  // One route serves every Miking family tile, so the membership sheet names
  // the whole set rather than whichever family tile was registered first.
  if (route === 'MikingHub') return 'Miking Labs';
  return LAB_ROUTE_MEMBERSHIP.get(route)?.name ?? MEMBER_ONLY_EXTRA_ROUTES[route];
}

/** Grand total across everything (for the landing subtitle). */
export function totalLabCount(): number {
  return LAB_CATEGORIES.reduce((n, c) => n + categoryCount(c), 0);
}
