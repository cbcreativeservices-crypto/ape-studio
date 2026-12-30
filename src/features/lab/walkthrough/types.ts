/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * Guided walkthrough — the data model (owner plan 2026-11-29, sections 3–4 and
 * the ten decisions of section 13; wave 0 = the engine + the Delay pilot).
 *
 * A lab PAGE declares a WALK: a short Tour (name the parts), then Try (the
 * lab's own GUIDED STEPS from content.ts, each pointing at its real control
 * and moving on when the student really does it), then Free play.
 *
 * Pure data, no React, no React Native: the node tests import it directly,
 * and a "done" rule is data (never code inside content) so a test can check
 * every rule against the screen's real controls and ranges.
 */

/**
 * A named spot on the screen the walkthrough can light up.
 *   display · readouts · dock · lane · tray · play · tabs — the Rack Unit /
 *     LabShell parts (screenGuide/guideRegions.ts);
 *   key:<name>    — one dock key (DockButton registers it);
 *   lane:<name>   — the shared fader lane WHILE it is bound to <name>; when it
 *     is bound to something else, the <name> key lights instead (tap it to put
 *     it on the fader);
 *   bezel:<name>  — one readout cell on the bezel strip;
 *   chip:<name>   — the chips of one control inside an open group tray;
 *   well:<name>   — a named part of the reading area (WalkAnchor);
 *   glass:<name>  — a box INSIDE the display drawing, declared by the walk in
 *     the drawing's own proportions (Walk.glass);
 *   a.b.c         — a free-form named spot on a page with no Rack Unit (a
 *     scene page: 'ge.08.scenario'), wrapped in <WalkAnchor id="…"> (adapt.ts);
 *   box:<name>    — a part of a spot tip's control, as shares of it
 *     (spotTip.ts SpotTip.boxes: one half of a two-part switch);
 *   guideMe       — the big ▶ GUIDE ME STEP BY STEP button (GuideMeKey.tsx);
 *   info          — the header ⓘ (ScreenGuideKey).
 */
export type AnchorId =
  | 'display'
  | 'readouts'
  | 'dock'
  | 'lane'
  | 'tray'
  | 'play'
  | 'guideMe'
  | 'info'
  | `key:${string}`
  | `lane:${string}`
  | `bezel:${string}`
  | `chip:${string}`
  | `well:${string}`
  | `glass:${string}`
  | `box:${string}`
  | `${string}.${string}`;

/** A value the page reports in real units (ms, a 0–1 ratio, Hz, on/off, a source name). */
export type WalkValue = number | string | boolean;

/** What the page reports to the walkthrough after every change: its controls
 *  by name in real units, plus `playing`, `source`, `tray` (the open tray's
 *  key name) and `event:<name>` counters. */
export type WalkState = Readonly<Record<string, WalkValue | undefined>>;

/**
 * When the DO part of a step counts as done. Missing = a NEXT step.
 *   { param, near }        within ±tolPct % of `near` (default 4 %, owner H4)
 *                          or ±tol in the param's own units;
 *   { param, eq }          exactly (choice keys, toggles: H4 "counted controls
 *                          must be exact");
 *   { param, min / max }   at least / at most (a slider pushed to its end);
 *   { param, lt }          strictly under ("With FDBK under 75%");
 *   { all: [...] }         every rule true at once;
 *   { seq: [...] }         one after the other, while the rules beside it in
 *                          an `all` hold (Delay step 4: FDBK 25 %, then 75 %);
 *   { state: 'playing' }   a reported flag is true; with `eq`, equals it
 *                          ({ state: 'source', eq: 'click' });
 *   { tray: 'color' }      that key's tray is open;
 *   { event: 'answered' }  the page counted that event since the step began.
 * `show` (range / lt rules): the value "Show me" sets (H10); without it a
 * range rule cannot be shown, only done.
 */
export type DoneRule =
  | { param: string; near: number; tolPct?: number; tol?: number }
  | { param: string; eq: WalkValue }
  | { param: string; min: number; max?: number; show?: number }
  | { param: string; max: number; min?: undefined; show?: number }
  | { param: string; lt: number; show?: number }
  | { all: DoneRule[] }
  | { seq: DoneRule[] }
  | { state: string; eq?: WalkValue }
  | { tray: string }
  | { event: string };

/**
 * What a NOTICE (or a Tour line) depends on being so on screen (owner
 * 2026-11-29: "it says each gray click — but there isn't any shown"). While
 * `rule` does not hold, the card shows `restore` instead of the NOTICE — the
 * plain words that bring it back — and `tap` (tapTargets.ts) light and pulse.
 * Once it holds again the NOTICE shows. Free experimenting never makes the
 * guide say something the screen does not show.
 */
export type Requirement = { rule: DoneRule; restore: string; tap?: AnchorId[] };

/** The walkthrough fields a guided step may carry (guidedLessons/types.ts
 *  GuidedStep). All optional and additive: the LEARN tab ignores them. */
export type StepWiring = {
  /** A stable name for the step (e.g. `delay.slapback`): saved progress and
   *  the jump list use it, never the number. */
  id?: string;
  /** What lights up for the DO part: the control(s) AND the exact part of the
   *  display to watch while moving them (owner dimming ruling 2026-11-29). */
  anchor?: AnchorId | AnchorId[];
  /** What lights up for the NOTICE part, when it is somewhere else. */
  noticeAnchor?: AnchorId | AnchorId[];
  /** When the DO part counts as done; missing = NEXT. */
  done?: DoneRule;
  /** Values the step needs to STAY where an earlier step left them (owner
   *  2026-11-29, step 4: never ask to "keep" a value the student cannot see).
   *  The step's DO says they are already there; while one is not, the card
   *  shows its `hint` and the step does not count. Its readout is lit. */
  keep?: { rule: DoneRule; hint: string }[];
  /** The DO's opening sentence that says those kept values are there ("TIME
   *  is already at 500 ms and MIX at 50%: …"). The DO starts with it; the
   *  walk shows it only while every `keep` rule holds — otherwise the keep
   *  hints lead, in order, then the rest of the DO (owner 2026-11-29: no
   *  card text asserts a value the screen contradicts). */
  given?: string;
  /** The DO as the WALK says it, when the LEARN tab's words carry a fix-it
   *  clause the walk asks for only when needed (a `keep`): owner 2026-11-29,
   *  "never show a fix-it line whose condition is already met". */
  walkDo?: string;
  /** TAP TARGETS (owner 2026-11-29, tapTargets.ts): the controls the DO tells
   *  the student to tap / press / open / pick / switch / slide, in the order
   *  its words name them. Each pulses in turn until it is done. Required (a
   *  ratchet) wherever the DO uses one of those words. */
  tapTargets?: AnchorId[];
  /** What its NOTICE assumes is on screen (Requirement). An empty list =
   *  checked, assumes nothing. A ratchet makes every NOTICE that names a
   *  click, an echo, a lane or a stem declare it. */
  requires?: Requirement[];
  /** DONE (segue.ts): one plain line saying what the student just did, shown
   *  in green under "✓ STEP n DONE" (≤ 60 characters, the student's own
   *  words: "You set TIME to 80 ms…"). */
  doneLine?: string;
};

/** One Tour card: the element it explains, a heading and one line (≤ 120
 *  characters). `introduces` = the controls / readouts this card names (H7). */
export type TourCard = {
  id: string;
  anchor: AnchorId | AnchorId[];
  title: string;
  line: string;
  introduces?: AnchorId[];
  /** The controls its line tells the student to tap / slide (tapTargets.ts). */
  tapTargets?: AnchorId[];
  /** What its line assumes is on screen (Requirement): while unmet, the
   *  card says what is showing instead and how to bring it back. */
  requires?: Requirement[];
  /** Parts covered completely (not just dimmed) while this card is up, so the
   *  student sees only what the card explains (owner 2026-12-01: "hide the eq
   *  curve when explaining the 1kHz tone call out"). A control is hidden only
   *  when the card is not about it and a card before left it on screen (owner
   *  2026-12-05, Compression's HARD KNEE card: "should hide ratio - it is
   *  confusing that it is still available"); a hidden part takes no touches. */
  hide?: AnchorId[];
  /** THE SETTING THE NEXT CARD NEEDS (owner 2026-12-03, rule 57: "When the
   *  next step in the guide needs a previous setting ... have user set
   *  previous setting to desired setting for next before allowing [NEXT]").
   *  While one is unmet, its restore line shows under the card's line, its
   *  controls light and pulse, and NEXT is locked. */
  nextRequires?: Requirement[];
  /** THE DISPLAY PART COMES FIRST (EQ's TYPE card, 2026-12-05; rule 10: the
   *  card never covers what it talks about). With this card's own row of
   *  settings open and no room for the whole card beside the display part it
   *  names, the card shrinks and its words scroll inside (▾ SCROLL FOR MORE)
   *  rather than sit on that part: the student has read the card to open the
   *  row, and now watches the display while picking. Opt-in: set only on a
   *  card whose row of settings is tall enough to need it. */
  shrinkBeforeDisplay?: true;
};

/** A box inside the display drawing, as shares (0–1) of the glass's width and
 *  height (plan 4.3): the engine turns it into a screen rectangle from the
 *  measured glass, so it stays right on every phone, tablet and fold. */
export type GlassBox = { x: number; y: number; w: number; h: number };

/** One Try step as the engine sees it: the lab's own words plus its wiring. */
export type WalkStep = StepWiring & {
  id: string;
  do: string;
  notice: string;
  why: string;
  needsSound?: true;
};

/** A page's walk. */
export type Walk = {
  /** Store key part (`delay.explore`). */
  id: string;
  /** Raise to re-run it for students who finished (a big change, owner's
   *  call). Rewording a step does NOT re-run it. */
  version: number;
  /** The page's title, as the header names it (the Guide me popup). */
  title: string;
  /** Tour card 1's words: today's first-visit intro card (owner H3). */
  intro?: { learning: string; start: string };
  /** What the intro card's words tell the student to tap (tapTargets.ts). */
  introTapTargets?: AnchorId[];
  /**
   * THE OPENING CARD (owner 2026-11-29: "the WHERE TO START instructions
   * (complicated) are intimidating and not understood before the start"): it
   * calms, it does not brief. ONE plain sentence on what they will learn (no
   * control or screen-part names, ≤ 90 characters) and ONE line on what
   * happens next. The screen's own intro (`intro`, the ⓘ guide) is unchanged.
   */
  walkIntro?: { learn: string; next: string };
  /**
   * ABBREVIATIONS (owner 2026-11-29: "It is important to explain abbreviations
   * for users"): every short form the walk's words use, with what it stands
   * for. The FIRST card that uses one writes it out, "FDBK (FEEDBACK)";
   * after that the short form is fine. A line that can show at any time (a
   * restore line) always writes it out. Rulebook rule 27; a ratchet checks it.
   */
  abbreviations?: Record<string, string>;
  /** What the Free play card's words tell the student to tap: its "run this
   *  guide again" line names the big button and the header ⓘ. */
  freeTapTargets?: AnchorId[];
  tour: TourCard[];
  steps: WalkStep[];
  /** The Free play card's line. */
  freePlay: string;
  /** The end card's "what next" line, after `freePlay` (owner 2026-12-04: the guide ended with "the user ...
   *  being dropped off on the starting screen again"): where to go now, by an on-screen name. */
  endNext?: string;
  /** Boxes inside the display drawing (`glass:<name>` anchors). */
  glass?: Record<string, GlassBox>;
  /** The on-screen names of the page's controls by walk name (`src` →
   *  'SOURCE'), for the card's own hints ("Tap TIME first…"). */
  labels?: Record<string, string>;
  /** Which control a page value belongs to, where it is not the value's own
   *  name (`pingpong` → `color`, the group key that holds it; `playing` →
   *  `play`). Touch lights (touch.ts) use it for a change made in a tray. */
  paramControls?: Record<string, string>;
  /** Page values set on their control's SLIDER, never by one of its chips
   *  (the CLICK's `tempo` on SOURCE; Reverb, 2026-12-04): a chip never pulses
   *  for a rule about one of them (tapTargets.ts leafIsFor). */
  laneParams?: readonly string[];
  /** Everything new on this page that must get its own callout (H7): every
   *  dock key, every readout and the display. A test checks each one is
   *  named by a Tour card or a step on this page. */
  introduces: AnchorId[];
};

/** How a page tells the walkthrough to MOVE a control (owner H10, "Show me"):
 *  the page's own setter, in real units. `slider` = a continuous control the
 *  engine may glide (when motion is allowed). Never for ▶, a quiz answer or a
 *  safety pick: those have no setter, so they get no "Show me". */
export type WalkSetter = {
  set: (v: WalkValue) => void;
  slider?: boolean;
  /** Where a value sits on its slider, 0 to 1. With it, letting go close to the
   *  value the card asks for lands exactly on it (sliderLanding.ts). */
  pos?: (v: number) => number;
};
export type WalkSetters = Readonly<Record<string, WalkSetter>>;

/** What the page hands LabShell for its walk. `blocked`: a control that
 *  cannot be used right now, with the plain reason (▶ on the web): the card
 *  says it in words and shows NEXT, so the student is never stuck. */
export type WalkBinding = {
  walk: Walk;
  state: WalkState;
  setters: WalkSetters;
  blocked?: Readonly<Record<string, string>>;
};

/** Size budgets (plan 4.9), pinned by a test. DO and Tour lines raised to 200
 *  (owner 2026-11-29: an instruction says what to tap, what opens, what to
 *  pick and what changes — never compressed until it is unclear). */
export const WALK_BUDGET = { do: 200, notice: 200, why: 240, tourLine: 200 } as const;

/** H9 / H10: after this long with no action on a DO step, "Skip this step ›"
 *  (and "Show me", where the rule can be set) appear. */
export const WALK_IDLE_MS = 20_000;

/** H4: "about ±4 %" for a slider target. */
export const WALK_NEAR_PCT = 4;
