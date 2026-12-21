/**
 * Navigation param lists. Screen inventory tracks the locked nav map
 * (Design-Seed brief §2). Milestone 1 wires only Splash → Auth → Main shell;
 * later milestones add the study/quiz/reward stacks.
 */
import type { NavigatorScreenParams } from '@react-navigation/native';

/** Params for the three Fall study methods (S2/S3/S4). */
export type StudyScreenParams = { achievementId: string; topicName: string };

export type StudyStackParamList = {
  /** `focusGs` fronts a topic by global_sequence (in-app links). `topicSlug`
   *  is the PUBLIC form used by `/topics/<slug>` deep links — resolved against
   *  the loaded topic names, so the URL never leaks a database id. */
  Dashboard: { focusGs?: number | string; topicSlug?: string } | undefined;
  Flashcards: StudyScreenParams;
  FillInBlank: StudyScreenParams;
  Matching: StudyScreenParams;
  /** `customCount` — My Custom List only (achievementId 'flagged'): the quiz
   *  length chosen on the Dashboard, 30 … every term (owner 2026-10-19). */
  Quiz: StudyScreenParams & { customCount?: number };
  /** S17 — optional preselect context (present when opened from a Dashboard). */
  Glossary: {
    achievementId?: string;
    topicName?: string;
    /** Search text to open on (deep link `/glossary/<slug>`, 2026-09-05). */
    query?: string;
  };
  // S13 — Scenarios screen only for Fall (no content, not gate-relevant). The
  // S12 EarTraining study method was retired (Booth 2026-07-26, v4 MASTER §13);
  // the Audio Learning Lab (EarLab route) replaces it.
  Scenarios: StudyScreenParams;
};

export type AchievementsStackParamList = {
  /** The Trophy Case hub — three category cards (Topics / Certificates /
   *  Programs). `from: 'profile'` ⇒ reached via the Profile link (not the bottom
   *  tab), so it shows a back button to return to Profile (owner 2026-08-07). */
  AchievementsHome: { from?: 'profile' } | undefined;
  /** Topics category — one flat, expandable Field→Subject list (the Explore
   *  structure), overlaid with earned trophy state. */
  Topics: undefined;
  /** Chronological "everything earned" wall. */
  Gallery: undefined;
  /** Earned specialization certificates. `openId` (a credential id) opens
   *  that certificate on arrival — a small certificate tapped on Progress
   *  (owner 2026-10-26). */
  Certificates: { openId?: string } | undefined;
  /** Earned program certificates. */
  Programs: undefined;
  /** The labs the learner has completed (owner 2026-10-29) — no total. */
  Labs: undefined;
};

/** S7 route params — the client-held question texts back the review list. */
export type ResultsParams = {
  result: import('../features/quiz/api').SubmitResult;
  topicName: string;
  achievementId: string;
  isPractice: boolean;
  questions: { slot: number; text: string }[];
  /** My Custom List only: the length the learner chose, for Retake. */
  customCount?: number;
  /** server = phone + this (from the attempt's start answer); 0/absent → phone clock. */
  clockOffsetMs?: number;
};

export type TrophyEntrySource = 'quiz_win' | 'gallery' | 'achievements_grid';

export type MainTabParamList = {
  // Tab → landing screen (seed brief §2 nav map). Real screens land per milestone.
  Home: undefined; // → Course Selection (S3*)
  Study: NavigatorScreenParams<StudyStackParamList> | undefined; // → Dashboard (S4*) + study methods
  Achievements: NavigatorScreenParams<AchievementsStackParamList> | undefined; // → S5* grid + S9 gallery
  Profile: undefined; // → Profile / Digital ID (S10)
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined; // S1 two-step register + sign-in (Milestone 2)
  /** Anonymous glossary route (commercial browse path). `query` = a term to
   *  open on (deep link `/glossary/<slug>`, 2026-09-05). */
  PublicGlossary: { query?: string } | undefined;
  /** CM7: academy membership paywall. `plan` pre-selects a plan — set only by
   *  the guest sign-up return (owner H9/H-E, 2026-10-22); it never buys. */
  Paywall: { plan?: import('../features/commercial/iapProducts').PlanId } | undefined;
  /** Exit flow (2026-10-15, EXIT_FLOW_ENABLED — ON 2026-10-24): Settings › Membership and billing. */
  MembershipBilling: undefined;
  /** Exit flow: cancel a store subscription (C1→C4). The provider is the VERIFIED billing source. */
  CancelMembership: { provider: 'apple' | 'google'; endsAt: string | null };
  /** Exit flow: Settings › Account and privacy › Delete account and personal data (D1→D3). */
  DeleteAccountFlow: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  // Root-level (bottom nav hidden — S7 is modal per the locked spec):
  Results: ResultsParams;
  // TrophyAnim (animated reveal) removed — no award animation is used
  // (user request 2026-07-18); quiz wins route straight to Trophy.
  Trophy: {
    topicName: string;
    achievementId: string;
    entrySource: TrophyEntrySource;
  };
  /**
   * A full-screen celebration (owner 2026-09-17). Carries an ID and the values
   * to fill it with, NEVER rendered copy — the wording lives in
   * features/celebration/catalog.ts so it can be edited in one place, and a
   * deep link, the dev menu and the quiz all produce the same screen.
   *
   * `context` is what the celebration's buttons need in order to go somewhere
   * real: the graded quiz result for REVIEW RESULTS, the award identity for
   * VIEW CREDENTIAL. Absent context degrades to the Dashboard rather than
   * dead-ending.
   */
  Celebration: {
    id: import('../features/celebration/types').CelebrationId;
    values: import('../features/celebration/types').CelebrationValues;
    context?: {
      results?: ResultsParams;
      award?: {
        awardType: import('../features/finalExam/api').AwardType;
        awardId: string;
        awardName: string;
      };
    };
  };
  /** Award earn path (R6b, A4) — required-topic checklist, Final Exam gate,
   *  and the earned-credential panel for one certificate or program. */
  AwardProgress: {
    awardType: import('../features/finalExam/api').AwardType;
    awardId: string;
    awardName: string;
  };
  /** Final Exam (R6b capstone) — the award-level examination. One sitting,
   *  10-minute limit, pass = size − 2. Bottom nav hidden; no back gesture. */
  FinalExam: {
    awardType: import('../features/finalExam/api').AwardType;
    awardId: string;
    awardName: string;
  };
  /** Final Exam result — renders submit_final_exam's payload verbatim.
   *  Carries the award identity so a no_pass/timed_out result can offer an
   *  immediate Retake back into FinalExam (M13, 2026-09-07). */
  FinalExamResult: {
    result: import('../features/finalExam/api').ExamResult;
    awardName: string;
    awardType: import('../features/finalExam/api').AwardType;
    awardId: string;
    /** server = phone + this (from the exam's start answer); 0/absent → phone clock. */
    clockOffsetMs?: number;
  };
  Settings: undefined; // S11 — modal, bottom nav hidden
  /** Help hub (Pillar C) — modal; from Settings or a screen's "?" key.
   *  `search` pre-fills the FAQ filter so that screen's answers surface first. */
  Help: { search?: string } | undefined;
  /** Weekly misunderstood-concept card, opened from a push tap. */
  WeeklyConcept: {
    concept_id: number;
    category?: string;
    subdomain?: string;
    concept?: string;
    what_it_is?: string;
    misconception?: string;
    correction?: string;
    why_it_matters?: string;
    confidence?: string;
  };
  AcademyMessage: undefined; // the academy's message from the main menu's New Messages (owner 2026-11-17) [MD:D68]
  About: undefined; // Credits/About/Contact — Dashboard logo tap (Booth 2026-07-08)
  /** Awards + Curriculum pager (Curriculum · Specialization · Program ·
   *  Directory · Enrollment), five side-by-side pages. `category` is the landing
   *  page (user request 2026-07-18; Directory + Enrollment added 2026-07-22).
   *  Bottom nav hidden. */
  Awards: {
    category: 'curriculum' | 'directory' | 'enrollment' | import('../screens/awards/awardsData').AwardCategory;
    /** Onboarding landing (owner 2026-10-09): open Explore on its TOPICS list, or
     *  Enrollment scrolled to its open browser. Read once, at mount. */
    focus?: 'topics' | 'browse';
  };
  /** Audio Community Directory (spec 2026-08-31 §5) — Explore · My Profile ·
   *  Requests. (The old standalone `Directory` "Get Discovered" modal route was
   *  unreachable and removed 2026-09-10; that content lives as DirectoryView in
   *  the Awards pager.) */
  /** `tab: 'requests'` + `thread` (a request uuid) open that conversation —
   *  how a tapped member alert lands (2026-10-04). Validated on arrival
   *  (communityRules.directoryParams): a link can carry anything. */
  AudioCommunityDirectory: { tab?: string; thread?: string } | undefined;
  /** The Audio Community Forum (next store build only). */
  ForumCategory: { slug?: string; lounge?: boolean } | undefined;
  ForumThread: { topicId?: string; welcome?: boolean; jumpTo?: string; unread?: boolean } | undefined;
  ForumAsk:
    | {
        slug?: string;
        edit?: { postId: string; isOpening: boolean; body: string; title?: string; partial?: boolean; suggestion?: string };
        labThread?: { key: string; title: string };
      }
    | undefined;
  ForumIdeas: undefined;
  ForumNotices: undefined;
  ForumMine: undefined;
  /** Admin-only: the employer application queue. Guarded by is_admin() in the DB. */
  EmployerAdmin: undefined;
  /** Must-do E3: a verified instructor's class (students who shared with them). */
  InstructorStudents: undefined;
  /** One student's progress. `name` only titles the screen while it loads. */
  InstructorStudent: { shareId: string; name?: string };
  /** Admin-only: the abuse-report queue. Guarded by is_admin() in the DB.
   *  Deliberately NOT in linking.ts — an admin deep link is a URL worth guessing. */
  ReportsAdmin: { tab?: 'forum' } | undefined;
  // Measurement & Analysis tools module (Booth 2026-07-09; MVP = hub + info
  // screens — the native DSP engine is Spike 0, a separate ruling/build).
  ToolsHub: undefined;
  ToolInfo: { toolKey: import('../screens/tools/toolsData').ToolKey };
  /** Frequency Counter & Tuner tool — its own modes + results screen (user
   *  request 2026-07-18; tuner merged in 2026-07-23). Tap mode is live;
   *  Sound/Light/Tuner need the engine. */
  FrequencyCounter: undefined;
  /** Pro Audio MultiMeter (Mono) — the all-in-one live meter (owner spec
   *  2026-07-29): status bar + spectrum/FFT overlay + spectrogram +
   *  oscilloscope + frequency/note + smart detection + snapshot. Its own full
   *  screen (skips ToolInfo, like FrequencyCounter); gates itself honestly via
   *  EngineGate when the engine isn't in the build. */
  MultiMeter: undefined;
  /** Tool Learn mode — per-tool guided tutorial (Phase 1, spec of record
   *  2026-07-23). Academy-gated (tools stay free to open; tutorials are the
   *  academy unlock per the ratified marketing copy). */
  ToolLearn: { toolKey: import('../screens/tools/toolsData').ToolKey };
  /** Tool Demo mode — labeled visual training demos ("Training Demo — Not a
   *  Live Measurement"), no audio until an output path ships (ruling 2026-07-23). */
  ToolDemo: { toolKey: import('../screens/tools/toolsData').ToolKey };
  /** Professional-measurement concept module (Smaart concepts, spec §15). */
  ConceptModule: { conceptKey: import('../features/tools/learn/types').ConceptKey };
  /** Saved Measurement Library (Phase 2, spec §7) + A/B compare (§8).
   *  Device-local records; optional per-tool filter. Free to use. */
  ToolLibrary: { toolKey?: import('../screens/tools/toolsData').ToolKey } | undefined;
  /** LIVE measurement screens (engine build 2026-07-23) — each gates itself
   *  honestly via EngineGate when the engine isn't in the build. */
  /** Start Here: Your First Steps in Audio (owner 2026-09-29) — the FREE
   *  beginner experience from its own Home card. Not a lab-catalog entry, not
   *  membership-gated, no certificate credit. */
  /** Onboarding video (owner 2026-10-09): first Academy menu visit, or a replay. */
  IntroVideo: { replay?: boolean; returnTo?: 'landing' } | undefined;
  /** The one-time page the onboarding video ends on. */
  OnboardingLanding: undefined;
  StartHere: undefined;
  /** Its 24 starter words — list, flip cards, quiz (pushed over StartHere). */
  StartHereTerms: undefined;
  SplMeter: undefined;
  Rta: undefined;
  WaveformLive: undefined;
  SignalGen: undefined;
  SpectrogramLive: undefined;
  Rt60Live: undefined;
  /** Spike-0 dev-only debug screen (ape-dsp proof) — __DEV__ entry on ToolsHub. */
  DspDebug: undefined;
  /** AUDIO LEARNING fork (owner 2026-08-02): the two-way landing that separates
   *  the free Audio Fundamentals from the members-only Training Labs BEFORE the
   *  combined lab list. The HOME "Audio Fundamentals & Training Lab" card opens
   *  this; each card routes into EarLab with the matching `section`. */
  AudioLearning: undefined;
  /** AUDIO LEARNING LAB landing menu (v4 MASTER §13). `section` filters the list
   *  to one side of the fork (owner 2026-08-02): 'fundamentals' (free) or
   *  'training' (members). Omitted = the full combined list (deep links / legacy).
   *  Menu into the audio labs + Signal Chain Builder + Wave Physics Lab. Its own
   *  card/route (NOT a ToolsHub tile). */
  EarLab: { section?: 'fundamentals' | 'training' } | undefined;
  /** Second level of the Audio Learning Lab hierarchy (owner IA restructure
   *  2026-07-29): the labs inside one category. `id` = labCatalog category id. */
  LabCategory: { id: string };
  /** Lab 13 "Harmonic" (v4 MASTER §7) — the hear-see-control harmonics
   *  centerpiece (additive synthesis · spectrum · distortion), with
   *  Learn/Explore/Practice/Test modes. Opened from the EarLab landing menu. */
  HarmonicLab: undefined;
  /** Lab 14 "Oscillator" (v4 §7, T1) — classic waveforms as real band-limited
   *  additive audio + analytic waveform/harmonic displays. LabShell-based. */
  OscillatorLab: undefined;
  /** Lab 11 "Noise" (v4 §7, T1) — the five native noise colors (real audio) +
   *  the idealized slope chart. LabShell-based. */
  NoiseLab: undefined;
  /** Lab 16 "Harmonograph" (v4 §7, T1) — ratio-locked interval figures with
   *  real additive interval audio. LabShell-based. */
  HarmonographLab: undefined;
  /** The 12 EFFECT labs (v4 §7 Labs 1–10/12/15) — FxLabScreen configs over the
   *  native effects path (engineVersion 6): generator → EffectChain → output,
   *  analytic teaching visuals + live GR meters. */
  EqLab: undefined;
  DelayLab: undefined;
  ReverbLab: undefined;
  ChorusLab: undefined;
  FlangerLab: undefined;
  PhaserLab: undefined;
  CompressionLab: undefined;
  GateLab: undefined;
  LimiterLab: undefined;
  DistortionLab: undefined;
  PhaseLab: undefined;
  StereoLab: undefined;
  /** Pillar B CAPSTONE (v4 §8) — the Signal Chain Builder: the full effect
   *  chain as one instrument; scenario presets teach the interactions. */
  SignalChainLab: undefined;
  /** EXPANSION lab (owner 2026-07-26) — 4-string fretted bass: string division,
   *  wavelength, natural harmonics, fraction ↔︎ interval. LabShell-based. */
  BassLab: undefined;
  /** EXPANSION lab (owner 2026-07-26) — pitch correction on the cents grid:
   *  correction amount + retune speed on a generator melody (no mic). */
  AutotuneLab: undefined;
  /** WAVE-2 expansion labs (owner 2026-07-26) — audio needs engineVersion ≥ 7
   *  (visuals + lessons work on any build, gated honestly). */
  FmLab: undefined;
  BinauralLab: undefined;
  ModularLab: undefined;
  /** Mic & Speaker labs (owner 2026-07-29) — visual-first, no audio playback. */
  MicLab: undefined;
  SpeakerLab: undefined;
  /** Vacuum Tube Fundamentals (owner 2026-07-29) — visual-first, no audio playback. */
  TubeLab: undefined;
  /** Tube Reference library (owner 2026-08-09) — 30 full-screen spec cards from
   *  Storage; Academy-gated. Spec: docs/APE_TUBE_REFERENCE_SPEC_2026_08_09.md. */
  TubeReference: undefined;
  TubeCard: { id: string };
  /** Audio Calculator Laboratory (owner 2026-07-29) — unified calc workspaces. */
  CalcLab: undefined;
  /** `fn` (optional, CA-04 2026-11-15): open on that calculator of the page, not its first. */
  CalcWorkspace: { id: string; fn?: string };
  CalcSymbolsKey: undefined;
  CalcWorkflows: undefined;
  CalcWorkflowEdit: { id?: string } | undefined;
  CalcWorkflowRun: { id: string };
  CalcProjects: undefined;
  CalcResults: undefined;
  /** Digital Audio Sampling & Conversion Lab (owner 2026-07-29) — standalone
   *  laboratory with its own home + 8 modules. */
  DigitalLab: undefined;
  DigitalModule: { id: import('../screens/lab/digital/modules/registry').DigitalModuleId };
  /** Cymatics Lab: Sound Made Visible (owner GO 2026-09-16) — standalone
   *  home + the Chladni Plate Studio (optional experiment preset) + modules. */
  CymaticsLab: undefined;
  /**
   * Production Workflow labs (plan: docs/APE_PRODUCTION_LABS_PLAN_2026_09_17.md).
   *
   * Two labs, three screens. The `lab` param is what makes that possible: the
   * stage and activity screens are lab-agnostic and read everything else from
   * `features/production/labs.ts`. The two home entries exist so each lab has
   * its own route to link and deep-link to.
   */
  ProductionLab: { lab: import('../features/production/types').LabKind };
  PreProdLab: { lab: import('../features/production/types').LabKind };
  PostProdLab: { lab: import('../features/production/types').LabKind };
  ProductionStage: {
    lab: import('../features/production/types').LabKind;
    projectId: string;
    stageId: string;
    /** Optional (2026-10-04, WHAT'S LEFT): a fieldId to scroll to, or
     *  'findings' for the stage's list of findings. */
    focus?: string;
  };
  ProductionActivity: {
    lab: import('../features/production/types').LabKind;
    activityId: string;
    pathway: import('../features/production/types').PathwayId;
  };
  /** The project's packet, drawn in the app, with WHAT'S LEFT (2026-10-04).
   *  No deep link: projects are device-local. */
  ProductionPacket: {
    lab: import('../features/production/types').LabKind;
    projectId: string;
  };
  CymaticsModule: { id: import('../screens/lab/cymatics/modules/registry').CymaticsModuleId };
  CymaticsPlateStudio: { preset?: string; saved?: string } | undefined;
  /** Phase 2 (2026-09-16): the Liquid / Faraday-wave studio (optional experiment preset). */
  CymaticsLiquidStudio: { preset?: string; saved?: string } | undefined;
  /** Phase 3 (2026-09-17): the Membrane & Loudspeaker studio (optional experiment preset). */
  CymaticsMembraneStudio: { preset?: string; saved?: string } | undefined;
  /** Phase 4 (2026-09-17): the Pattern Gallery & Art Studio — one route, the
   *  art board is a mode inside it. `id` opens a saved pattern directly;
   *  `saved` on a studio route reopens a pattern's exact configuration. */
  CymaticsGallery: { id?: string } | undefined;
  /** Wave Physics Laboratory (v4 Pillar C, launch 2026-07-29) — Room Builder
   *  engine + 15 preset modules, geometric/analytic launch path. */
  WaveLab: undefined;
  WaveModule: { id: import('../screens/lab/wave/modules/registry').WaveModuleId };
  /** Grounding & Electrical Fundamentals and Professional Audio Safety (must-do D89).
   *  Phase 6 step 1 (owner's go 2026-12-15): a route and a deep link only, so the
   *  dev build on a phone can open them. The Labs-menu rows and credit are wired
   *  behind the hidden switch (screens/lab/safetyElectricalGate.ts). */
  GroundingElectricalLab: undefined;
  ProAudioSafetyLab: undefined;
  /** Electronics Workbench (must-do D89; Phase 6, owner's go 2026-12-20): members-only Training lab,
   *  credit tr_electronics_bench. The Labs-menu row is behind its own hidden switch
   *  (screens/lab/electronicsBenchGate.ts). */
  ElectronicsWorkbenchLab: undefined;
  /** Ear Training Lab (owner brief 2026-09-02) — offline-rendered critical
   *  listening drills; modules land in waves. Route name avoids the existing
   *  'EarLab' (the Audio Learning landing menu). */
  EarTrainingLab: undefined;
  EarModule: { id: import('../features/ear/earTypes').EarModuleId };
  /** Amplifier Principles Lab (owner build spec 2026-09-02) — 8 modules on
   *  one synchronized amplifier model. */
  AmpLab: undefined;
  AmpModule: { id: import('../features/amp/ampContent').AmpModuleId };
  /** Tuning & Temperament Lab (owner build spec 2026-09-02) — 14 paced
   *  chapters on one screen, chapter index in lab state. */
  TuningLab: undefined;
  /** Sound Envelope & Transients Lab (owner brief 2026-09-02) — visual, paged. */
  EnvelopeLab: undefined;
  /** Patchbay Signal Flow & Normalling (owner brief 2026-09-10) — paged
   *  visual lab; member-only via the catalog leaf. */
  PatchbayLab: undefined;
  /** Audio Connectors & Cable Selection (owner brief 2026-09-11) — paged
   *  visual lab; member-only via the catalog leaf. */
  ConnectorSelectLab: undefined;
  /** Sound Systems Lab (owner brief 2026-09-25) — live sound reinforcement.
   *  The hub plus five mode screens, each its own PagedLab. Member-only via
   *  the catalog leaf; the five children via MEMBER_ONLY_EXTRA_ROUTES. */
  SoundSystemsLab: undefined;
  /** Room Design & Monitoring Lab (owner spec 2026-10-01) — the room planner
   *  built on the Wave lab's room work. Member-only via the catalog leaf. */
  RoomDesignLab: undefined;
  SoundSystemsLearn: undefined;
  SoundSystemsBuild: undefined;
  SoundSystemsRoute: undefined;
  SoundSystemsOperate: undefined;
  SoundSystemsTroubleshoot: undefined;
  BeginningMixingLab: undefined;
  AdvancedMixingLab: undefined;
  /** Mastering Lab: From Final Mix to Release (owner build order 2026-10-01)
   *  — one screen, eight modules in sub-step mode; member-only via the
   *  catalog leaf (Mixing category, training section). */
  MasteringLab: undefined;
  /** Drum Tuning Lab (owner spec 2026-10-01) — one screen, seven chapters
   *  in sub-step mode; member-only via the catalog leaf (Instruments &
   *  Recording, training section). */
  DrumTuningLab: undefined;
  // DJ Systems Lab (2026-10-18): members-only, Stage 1 (twelve screens).
  DJSystemsLab: undefined;
  /** Game Audio Lab (owner plan 2026-11-12, listed 2026-11-13 [MD:D60]):
   *  members-only, its own Game Audio subject; 24 pages on the PagedLab shell. */
  GameAudioLab: undefined;
  /** Stage Plot and Channel Designer (owner GO 2026-11-12, listed 2026-11-13
   *  [MD:D60]): members-only, under Live Sound Reinforcement; a working tool. */
  StagePlotLab: undefined;
  /** Miking Labs (owner GO 2026-10-04): the hub lists the ready lessons of a
   *  lab; the lesson host runs one lesson's eight pages. Silent labs — the
   *  route names do not end in `Lab` (blueprint D9: kept out of the audio
   *  exposure check-in). Members-only (catalog + MEMBER_ONLY_EXTRA_ROUTES). */
  MikingHub: { lab?: import('../screens/lab/miking/engine/model/types').MikingLabId } | undefined;
  MikingLesson: { id: string; page?: string };
  /** Mixing Guides (owner 2026-10-07): a written reference — the 50-style hub
   *  and one style's guide. Silent; the route names do not end in `Lab`.
   *  Members-only (catalog leaf + MEMBER_ONLY_EXTRA_ROUTES). */
  MixingGuides: undefined;
  MixingGuide: { id: string };
  /** Speech & Voice Lab (owner brief 2026-09-02) — visual, paged. */
  SpeechLab: undefined;
  /** Smart Processors family hub (owner brief 2026-09-02) and its V1 member. */
  SmartProcessorsLab: undefined;
  DeEsserLab: undefined;
  /** Visual Audio Analysis (Meter Interpretation) Lab (owner 2026-07-29). */
  MeterLab: undefined;
  MeterModule: { id: import('../screens/lab/meter/modules/registry').MeterModuleId };
  /** EQ Lab (owner spec 2026-08-07) — see/hear/manipulate/diagnose frequency
   *  content; own home (LEARN/EXPLORE/TRAIN/CHALLENGE) + modules. Distinct from
   *  the audible `EqLab` effect lab above. */
  EqLabHome: undefined;
  EqModule: { id: import('../screens/lab/eq/modules/registry').EqModuleId };
  /** Gain Staging Lab (owner spec 2026-08-07) — hands-on signal-flow: keep the
   *  signal healthy at every stage; Signal X-Ray reveals the whole chain. */
  GainLabHome: undefined;
  GainModule: { id: import('../screens/lab/gain/modules/registry').GainModuleId };
  /** FOUNDATIONS OF SOUND (owner 2026-07-26) — the FIRST module in the Ear
   *  Training & Audio Lab: a stepped teaching course (Modules 1–4 MVP) + the
   *  free Playground sandbox. Skia-animated (pre-Skia clients degrade
   *  honestly); freely open, nothing gated or graded. */
  FoundationsCourse: undefined;
  FoundationsPlayground: undefined;
  /** Understanding Level & Amplitude — the app-wide blue→red magnitude color
   *  language orientation (owner 2026-08-12). The FIRST lab in Audio
   *  Fundamentals, and the shared body behind the first-use orientation gate. */
  AmplitudeLab: undefined;
  /** Microphone Selection Lab (owner spec 2026-08-12) — types, characteristics
   *  & applications: 9 lessons + Choose-the-Mic challenge + optional locker. */
  MicSelectLab: undefined;
  /** Cable & Connector Fundamentals (owner spec 2026-08-15) — the flagship
   *  free Audio Fundamentals connector lab: 9 lessons + virtual cable tester +
   *  final system challenge + safety-gated final check. Safety-critical
   *  content area — see docs/APE_CABLE_LAB_PLAN_2026_08_15.md. */
  CableLab: undefined;
  /** Cable Dressing & Installation — professional install-decision lab (2026-08-24). */
  CableInstallLab: undefined;
  /** Listening Exposure Monitor (owner spec 2026-08-12) — the app-wide audio
   *  dosimeter: session/today/history, check-in settings, privacy controls.
   *  UNGATED: hearing-safety information is never locked. */
  ExposureMonitor: undefined;
  /** Audio Career Finder (owner brief 2026-09-03) — Career Discovery Lab, Beta.
   *  28 activity questions → 14 dimensions → 42 career families over the
   *  bundled 1,902-title index. Free for everyone, no account (owner ruling):
   *  the record is device-local. Intro / questions / results / one family /
   *  all families / methodology. */
  CareerFinder: undefined;
  CareerFinderQuiz: undefined;
  CareerFinderResults: undefined;
  CareerFamily: { id: string; from?: 'results' | 'browse' };
  CareerFamilyList: undefined;
  CareerFinderAbout: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
