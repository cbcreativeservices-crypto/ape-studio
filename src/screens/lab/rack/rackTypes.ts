/**
 * rackTypes — the Rack Unit's typed control grammar (APE_LAB_UX_PROPOSAL
 * 2026-08-23, "The Rack Unit", owner-approved).
 *
 * A lab module hands the frame a DECLARATION of its controls; the frame owns
 * the layout law: *reading may scroll; operating may not*. Two button verbs
 * only (judge-panel coherence rule): a `fader` param BINDS the shared lane
 * (▪ glyph); `options`/`group` params OPEN a tray (▸ glyph). Toggles and
 * actions render visually distinct so the value-button skin keeps exactly one
 * meaning per surface.
 */
import type { ReactNode } from 'react';

/** Stage glass heights. Auto-drops one size on short viewports (<~700dp). */
export type StageSize = 'S' | 'M' | 'L';
export const STAGE_HEIGHTS: Record<StageSize, number> = { S: 160, M: 200, L: 250 };

/** One bezel legend window — readouts printed ON the display (ReadoutGrid's
 *  {k,v,helpKey} contract, rendered as the glass's bezel strip). */
export type BezelItem = {
  k: string;
  /** ADDITIVE (held frame item 4, 2026-11-13): a shorter key drawn when `k`
   *  does not fit its cell whole ("DIST." for DISTANCE). Without it, or when
   *  it does not fit either, the key line is dropped and the value stays
   *  whole: a key is never cut to "…" (dockFit bezelKeyFit). Read aloud is
   *  always `k`. */
  kNarrow?: string;
  v: string;
  /** A value that changes many times a second (the dynamics labs' live GR,
   *  owner 2026-12-08): the cell reads it itself, so a new value redraws this
   *  cell only, never the lab that built the strip. `v` is its value when the
   *  strip was built. Ignored while the cell shows its sound-off words. */
  live?: { subscribe(listener: () => void): () => void; get(): string };
  /** The value in full for the accessibility label when `v` is a short form
   *  (Miking owner decision X3, 2026-10-08). Defaults to `v`. */
  vA11y?: string;
  /** Optional second value line in the unit style (e.g. the imperial
   *  "(9.8 in)" under "≈ 25 cm"), so a dual-unit value fits its cell and the
   *  cell keeps its key (D36 drops the key of a value too wide to fit). Read
   *  aloud after the value unless `vA11y` already says it (the "−8.4 dBFS
   *  dBFS" fix, 2026-11-14). */
  sub?: string;
  /** Value tint (e.g. levelColor ramp); default amber. */
  tint?: string;
  /** Optional coloured frame round the cell (e.g. the level colour, owner
   *  2026-10-23 — RTA LEVEL / PK HOLD, as on the Multimeter). */
  frame?: string;
  /** Long-press → this guided-lesson entry (via RackUnit.onHelp). */
  helpKey?: string;
  /** Tap action (PK-HOLD-style tap-to-reset cells). */
  onPress?: () => void;
  /** `onPress` opens something OUTSIDE the rack (a Modal, a navigation): in
   *  full screen the rack leaves full screen first and runs it once the
   *  dismissal has finished (hunt 13, 2026-10-04 — like `help`). Opt-in: a
   *  tap-to-reset cell stays in full screen. */
  leavesFull?: boolean;
  /** Relative width of this cell (default 1). */
  flex?: number;
  /** ADDITIVE (lab fix round 1, 2026-11-14, row 7): 1-3 plain words under the
   *  value saying what the number MEANS ("where", "how much", "how wide"),
   *  shown on the learner's FIRST visit to this stage only (RackStage
   *  `captionsId`; BezelReadouts). At most 14 characters. */
  caption?: string;
  /** ADDITIVE (2026-11-14, row 3, the silent learner): what this cell reads
   *  while SOUND IS OFF — a stored, last-heard or modelled value instead of a
   *  bare "—". Swapped in automatically while the app's sound output is off;
   *  read aloud with "(not heard: sound is off)". `sub` = an optional short
   *  tag (MODEL, LAST). */
  silent?: { v: string; sub?: string; vA11y?: string };
};

/** The pinned display. `render` receives the glass's inner width/height —
 *  existing height-param'd viz components drop straight in. */
export type RackStage = {
  render: (w: number, h: number) => ReactNode;
  size?: StageSize;
  /** A phone glass height in place of the size's fixed one (opt-in, added
   *  2026-10-07 for the Miking Labs: "make the display taller where the
   *  screen allows"). The lab sizes it from the window height with its own
   *  cap; the rack still drops a step on a short phone (it is ignored below
   *  700 pt tall) and still clamps it so the dock and the well keep their
   *  room. Labs that do not pass it look exactly as before. */
  phoneHeight?: number;
  /** The least WELL height (dp) the rack keeps while the display shows
   *  (opt-in, follow-up 2026-10-15, Modular Synth on a 411 × 731 phone: a
   *  five-key dock, a five-window bezel and a two-line badge under the tall
   *  glass left a ~50 dp well, so FINISH · SEE WHAT'S LEFT was reachable only
   *  after HIDE DISPLAY). Measured, not estimated: the rack reads its own
   *  chrome and dock heights and lowers the glass just enough — never below
   *  the S height — to leave this much well. Labs that do not pass it look
   *  exactly as before. */
  minWell?: number;
  /** Readouts on the bezel strip under the glass. */
  bezel?: BezelItem[];
  /** Honesty micro-badge over the glass (must stay per-display). */
  badge?: string;
  /** ⓘ display-guide slot on the bezel (opens the display lesson). */
  onGuide?: () => void;
  /** Suppress the floating drag tag over the glass (owner 2026-08-28): set on
   *  stages whose BEZEL already prints the bound parameter live, so the tag is
   *  pure redundancy sitting on top of the drawing. */
  hideDragTag?: boolean;
  /** Opt-in FULL SCREEN control beside HIDE DISPLAY (owner 2026-09-25, Sound
   *  Systems: "text too small to read … these displays may need to be
   *  enlarged"). Labs that do not pass it look exactly as before. */
  onEnlarge?: () => void;
  /** Let the RACK own FULL SCREEN (2026-09-25, eleven-lab legibility pass):
   *  the frame shows the button, opens the shared StageFullScreen with this
   *  same `render`, publishes StageAspectReport so a StageFit drawing zooms
   *  in its own shape (and a StageBox stage hides the button), and publishes
   *  StageTextScale so overlay labels grow with the picture. Opt-in: labs
   *  that do not set it look exactly as before. `onEnlarge` still works for
   *  a host that wants its own modal. */
  fullScreen?: boolean;
  /** ADDITIVE (lab fix round 1, 2026-11-14, row 3): while SOUND IS OFF the
   *  rack prints a line at the top of its well. `true` = the shared words
   *  (silentPath SOUND_OFF_LINE: "Sound off? You can still do every step. The
   *  readouts show what you would hear."); a string = the lab's own. Only for
   *  a stage where that is true. Omitted = nothing, as before. */
  soundOffLine?: boolean | string;
  /** ADDITIVE (phase 3, 2026-11-14, owner's decision 3): the honesty note as
   *  ONE plain sentence in sentence case ("This picture is a model of the
   *  EQ, not a meter."), drawn where `badge` is, inline and in full screen.
   *  Wins over `badge` when both are set. Never empty: it is a disclosure. */
  modelNote?: string;
  /** ADDITIVE (phase 3): true while the lab's own drawing is not painted yet
   *  (a scene still loading): the glass shows "drawing…" instead of an empty
   *  black box. The glass also shows it before its first measure. */
  drawing?: boolean;
  /** ADDITIVE (2026-11-14, row 7): the id under which this stage's bezel
   *  captions (BezelItem.caption) count as seen. Default: the captions
   *  joined. Two stages that teach the same strip may share one id. */
  captionsId?: string;
};

/** One option inside an options tray. LabChip semantics preserved
 *  (photoHint 📷, long-press lesson via helpKey). */
export type TrayOption = {
  id: string;
  label: string;
  photoHint?: boolean;
  /** Long-press override for this option (e.g. open a material photo). */
  onLongPress?: () => void;
  /** One–two sentences: what this option IS / what picking it does (owner
   *  2026-08-28). Shown in the open tray for the SELECTED option, so the
   *  learner reads what they just changed WITHOUT the lab's prose — which the
   *  tray is covering at that moment. Updates live as they A/B. Optional:
   *  self-evident values (frequencies, on/off) don't need one, and a tray with
   *  no blurbs renders exactly as before. */
  blurb?: string;
};

/** The dock grammar. */
/** One fine-step button under the bound lane (see the fader's `nudges`). */
export type LaneNudge = {
  label: string;
  onPress: () => void;
  /** Optional coarser step on a long-press. */
  onLongPress?: () => void;
  /** Spoken name, e.g. "Fine down 0.1 percent; hold for half a percent". */
  a11y: string;
};

export type DockParam =
  | {
      kind: 'fader';
      id: string;
      /** ADDITIVE (guided walkthrough 2026-11-29): the name the walkthrough
       *  lights this key by (`key:<anchor>`). Default: `id`. */
      anchor?: string;
      /** Dock-button label — keep SHORT (Oswald 12, one line). */
      label: string;
      /** 0..1 lane position; the lab owns its own value mapping/taper. */
      value: number;
      onChange: (v: number) => void;
      /** Opt-in (Miking Labs, 2026-10-06): the finger let go at `v`. With it,
       *  `onChange` is a cheap PREVIEW while the finger rides the lane (it may
       *  leave React state alone — a mic moved through shared values), the
       *  lane prints `format(v)` live itself, and this commits the result
       *  once. Without it nothing changes: every move is an onChange. */
      onCommit?: (v: number) => void;
      /** Formatted readout for the lane + drag tag (full detail). */
      format: (v: number) => string;
      /** Compact value for the dock BUTTON (~7 mono chars before truncation
       *  with 5 keys on a 375-wide phone). Defaults to `format`. */
      formatShort?: (v: number) => string;
      /** Lane/thumb tint (default amber) — e.g. levelColor ramp. */
      tint?: string;
      /** The param's neutral lane position (0..1): unity for a gain, centre
       *  for a pan. Double-tap on the lane returns here (owner ruling
       *  2026-09-11). Omit when the param has no honest home — a delay time
       *  has no unity, and inventing one would be a lie. */
      home?: number;
      /** This fader sets a LEVEL (level, input/drive, gain, amplitude…): the
       *  lane shows the amplitude ramp climbing from silence-blue to the
       *  level's colour and the thumb takes that colour (owner standard
       *  2026-09-05). Overrides `tint`. */
      level?: boolean;
      /** ONE key that is both a chooser and a slider (owner 2026-08-30 — two
       *  keys for one control was redundant): tapping opens this menu, and
       *  picking an option closes it and binds the lane, so the user lands on
       *  the slider for the thing they just chose. */
      chooser?: {
        /** Tray heading, e.g. "EQ FILTER". Defaults to the fader's label. */
        title?: string;
        options: TrayOption[];
        selectedId: string | null;
        onSelect: (id: string) => void;
        /** Sticky = the tray STAYS OPEN so the choices can be A/B'd while the
         *  glass reacts; the lane binds when the tray is closed instead of on
         *  each pick. Default = pick-and-go straight to the slider. */
        sticky?: boolean;
        /** ADDITIVE (owner 2026-11-28, click tempo): a STICKY chooser that
         *  also binds the lane on every pick, while the tray stays open. The
         *  learner sees the slider for what they just chose (CLICK → its
         *  TEMPO) without having to know that ✕ hands the lane over. A pick
         *  that leaves this key a non-fader simply falls back (effBoundId). */
        bindOnPick?: boolean;
        /** In-tray reset (reset-in-container rule) — e.g. "FLATTEN ALL BANDS"
         *  when each option carries its own value. */
        onReset?: { label: string; onPress: () => void };
      };
      /** Fine-step buttons shown in a slim row UNDER the lane while this
       *  fader is bound (owner rule 2026-10-10: every lab control lives in
       *  the bottom dock — the well's old "‹ −0.1% / +0.1% ›" nudges moved
       *  here). Keep the labels short; 2–4 buttons. */
      nudges?: LaneNudge[];
      /** The control exists but is LOCKED in this state (e.g. a FIXED EQ's
       *  camera cannot pan): the key shows LOCKED, dimmed, and never binds the
       *  lane; tapping it prints this reason under the keys. A locked fader
       *  WITH a `chooser` still opens its chooser on a tap (2026-10-18), so
       *  the learner can pick an option that is not locked. */
      locked?: string;
      /** ADDITIVE (beginner waves 2026-11-15, SN-1 from F8b TU-04 / SH-64):
       *  what a `locked` key reads instead of LOCKED, for a key that is only
       *  "not yet" (e.g. 'after 2 notes'). Set, the spoken label and the
       *  tapped reason say "not yet" instead of "locked". Unset: unchanged. */
      lockedValue?: string;
      /** Bind the lane to this fader the moment it APPEARS in the dock (opt-in,
       *  slider pass 2026-10-14). For a fader that a flip-through key reveals
       *  (Tuning: PART → Part C shows FIFTH): without it the lane stayed on
       *  PART, so the learner's next drag flipped the part instead of tuning —
       *  "the slider didn't change anything". Never rebinds mid-drag: the
       *  switch waits for the finger to lift. */
      autoBind?: boolean;
      /** ADDITIVE (2026-11-14, checker C4): how many positions the lane has
       *  (a 12-fret FRET lane: 12). The lane's + / − keys then move exactly
       *  one position per tap. Without it they step 5 % (laneStep.ts). */
      steps?: number;
      helpKey?: string;
    }
  | {
      /** With one option this is drawn as a plain label: no tray, no press
       *  (dockFit isLabelOnly). */
      kind: 'options';
      id: string;
      /** ADDITIVE (guided walkthrough 2026-11-29): the name the walkthrough
       *  lights this key by (`key:<anchor>`). Default: `id`. */
      anchor?: string;
      label: string;
      /** Current value shown on the button (mono amber). */
      valueLabel: string;
      /** The value in full for the accessibility label when `valueLabel` is a
       *  short form for the narrow key (Miking owner decision X3, 2026-10-08:
       *  "SUPER" on the key, "SUPERCARDIOID" read aloud). Defaults to valueLabel. */
      valueA11y?: string;
      options: TrayOption[];
      selectedId: string | null;
      onSelect: (id: string) => void;
      /** Sticky = teaching collection: pick applies and the tray STAYS OPEN
       *  for A/B while the glass reacts. Default = apply-and-close (tools
       *  parity, set-and-forget settings). */
      sticky?: boolean;
      /** In-tray reset (reset-in-container rule). */
      onReset?: { label: string; onPress: () => void };
      helpKey?: string;
      /** As for a toggle: not shown in FULL SCREEN, where it changes nothing. */
      hideInFull?: boolean;
      /** ADDITIVE (2026-10-18, DJ Systems Lab): the chooser exists but changes
       *  nothing in this state — the key shows LOCKED, dimmed, does not open,
       *  and a tap prints this reason under the keys (as a locked fader). */
      locked?: string;
      /** ADDITIVE (beginner waves 2026-11-15, SN-1 from F8b TU-04 / SH-64):
       *  what a `locked` key reads instead of LOCKED, for a key that is only
       *  "not yet" (e.g. 'after 2 notes'). Set, the spoken label and the
       *  tapped reason say "not yet" instead of "locked". Unset: unchanged. */
      lockedValue?: string;
    }
  | {
      kind: 'group';
      id: string;
      /** ADDITIVE (guided walkthrough 2026-11-29): the name the walkthrough
       *  lights this key by (`key:<anchor>`). Default: `id`. */
      anchor?: string;
      label: string;
      valueLabel: string;
      /** The value in full for the accessibility label when `valueLabel` is a
       *  short form for the narrow key (Miking owner decision X3, 2026-10-08:
       *  "SUPER" on the key, "SUPERCARDIOID" read aloud). Defaults to valueLabel. */
      valueA11y?: string;
      /** Custom tray content — 2–3 INTERACTING params co-visible in one sheet
       *  (the Meter Bridge graft). Compose LabChips/rows; long-press lessons
       *  keep working because the lab renders its own chips. Always sticky. */
      render: () => ReactNode;
      helpKey?: string;
      /** A WORKING-SURFACE tray (the Sound Systems console): while it is open
       *  the fader lane steps aside so the tray gets that height; the dock
       *  keys stay live (owner 2026-09-27: "hide the slider while the console
       *  tray is open"). */
      hideLane?: boolean;
    }
  | {
      kind: 'toggle';
      id: string;
      /** ADDITIVE (guided walkthrough 2026-11-29): the name the walkthrough
       *  lights this key by (`key:<anchor>`). Default: `id`. */
      anchor?: string;
      label: string;
      value: boolean;
      onToggle: () => void;
      helpKey?: string;
      /** The key changes nothing in FULL SCREEN, so it is not shown there
       *  (owner 2026-10-06: "useless buttons should just be hidden" — a
       *  SIDE / TOP VIEW key over a full screen that already shows both). */
      hideInFull?: boolean;
      /** Let the key's label WRAP to two lines instead of ellipsizing at one.
       *  Opt-in and rare: a dock key has ~10 characters of room at Oswald 12,
       *  so a longer name is normally the wrong name. Use it only when the
       *  longer name is what makes the control understood — Foundations'
       *  COLORIZED PRESSURE (owner 2026-09-13) is the case this exists for. */
      labelLines?: 1 | 2;
      /** ADDITIVE (2026-11-05): the key does nothing in this state, so it says
       *  so: it shows LOCKED, dimmed, never flips, and a tap prints this reason
       *  under the keys (as a locked options key). Foundations M7 before the
       *  TIME / SPACE call, Room Design's item key with no item. */
      locked?: string;
      /** ADDITIVE (beginner waves 2026-11-15, SN-1 from F8b TU-04 / SH-64):
       *  what a `locked` key reads instead of LOCKED, for a key that is only
       *  "not yet" (e.g. 'after 2 notes'). Set, the spoken label and the
       *  tapped reason say "not yet" instead of "locked". Unset: unchanged. */
      lockedValue?: string;
    }
  | {
      kind: 'action';
      id: string;
      /** ADDITIVE (guided walkthrough 2026-11-29): the name the walkthrough
       *  lights this key by (`key:<anchor>`). Default: `id`. */
      anchor?: string;
      label: string;
      onPress: () => void;
      /** Border tint for the key — e.g. green for a replay/reset. */
      tint?: string;
      /** `onPress` opens something OUTSIDE the rack (a Modal, a navigation):
       *  in full screen the rack leaves full screen first (hunt 13,
       *  2026-10-04). Opt-in: an in-rack action (replay, reset) stays put. */
      leavesFull?: boolean;
      /** ADDITIVE (toddler P2 2026-12-02): the action cannot run right now
       *  (e.g. the RTA's SAVE while the analyser is stopped). The key is drawn
       *  dimmed, a tap does nothing, and a screen reader hears "dimmed /
       *  disabled". Omitted = live, exactly as before. */
      disabled?: boolean;
    };
