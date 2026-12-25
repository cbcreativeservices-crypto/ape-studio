/**
 * Patchbay lab — Phase B exercise data (owner go 2026-09-10): the 8-pair
 * studio bay (§16), what's-wrong-with-this-patch (§20), design-your-own-bay
 * judgments (§25), and the final proficiency assessment (§26). Pure data.
 *
 * HONESTY WIRING, same contract as Phase A: every case that renders a pair
 * carries a machine-checkable `expected` claim asserted by
 * test/patchbayEngine.test.ts, and the one hard design rule (a processor's
 * own loop must be THRU) is machine-guarded there too. Wrong-answer feedback
 * points at evidence and never names the verdict.
 */
import type { BreakSide, NormalConfig, PairFlow, PairKind, PairState } from './patchbay';

/* ── the 8-pair studio bay (§16) ───────────────────────────────────────── */

export type StudioPair = {
  n: number;
  sourceLabel: string;
  destLabel: string;
  config: NormalConfig;
  breakSide?: BreakSide;
};

/** The teaching studio: pairs 01–06 are the common half-normal defaults;
 *  07–08 (the processors) are deliberately THRU — a processor's output must
 *  never be normalled toward its own input (§20 explains the feedback risk). */
export const STUDIO_PAIRS: StudioPair[] = [
  { n: 1, sourceLabel: 'CONSOLE OUT 1', destLabel: 'INTERFACE IN 1', config: 'half', breakSide: 'bottom' },
  { n: 2, sourceLabel: 'CONSOLE OUT 2', destLabel: 'INTERFACE IN 2', config: 'half', breakSide: 'bottom' },
  { n: 3, sourceLabel: 'MIC PRE 1 OUT', destLabel: 'CONSOLE LINE 1', config: 'half', breakSide: 'bottom' },
  { n: 4, sourceLabel: 'MIC PRE 2 OUT', destLabel: 'CONSOLE LINE 2', config: 'half', breakSide: 'bottom' },
  { n: 5, sourceLabel: 'INTERFACE OUT 1', destLabel: 'MONITOR CTRL L', config: 'half', breakSide: 'bottom' },
  { n: 6, sourceLabel: 'INTERFACE OUT 2', destLabel: 'MONITOR CTRL R', config: 'half', breakSide: 'bottom' },
  { n: 7, sourceLabel: 'COMPRESSOR OUT', destLabel: 'COMPRESSOR IN', config: 'thru' },
  { n: 8, sourceLabel: 'EQ OUT', destLabel: 'EQ IN', config: 'thru' },
];

/* ── what's wrong with this patch? (§20) ───────────────────────────────── */

export type WrongPatchCase = {
  id: string;
  title: string;
  situation: string;
  /** When present, the pair rendered above the question — and a machine-
   *  checkable claim about it that the test suite asserts. */
  render?: {
    state: PairState;
    sourceLabel: string;
    destLabel: string;
    expected: Partial<Pick<PairFlow, 'normalActive' | 'destinationHears' | 'normalBroken'>>;
  };
  question: string;
  options: string[];
  correct: number;
  explain: string;
  wrong: (string | undefined)[];
};

export const WRONG_PATCH_CASES: WrongPatchCase[] = [
  {
    id: 'w1-feedback',
    title: 'The re-wired compressor',
    situation:
      'A helpful tech re-wired pair 07 so COMPRESSOR OUT is FULL-NORMALLED to COMPRESSOR IN. No cables are patched anywhere.',
    render: {
      state: { config: 'full', topPlugged: false, bottomPlugged: false },
      sourceLabel: 'COMPRESSOR OUT',
      destLabel: 'COMPRESSOR IN',
      expected: { normalActive: true },
    },
    question: 'Look at the diagram. Why is this wiring dangerous?',
    options: [
      'The compressor’s output now feeds its own input',
      'Nothing is dangerous — no cables are patched',
      'The compressor will run out of headroom',
      'The normal will wear out the jack contacts',
    ],
    correct: 0,
    explain:
      'The normal connects the device’s output straight back to its own input with no cable in sight. That is why manufacturers warn against normalling a processor’s output to its own input — processor pairs are wired THRU.',
    wrong: [
      undefined,
      'That is exactly the trap: a NORMAL is a connection that exists with no cables. Read the green path in the diagram.',
      'Headroom isn’t the issue — trace where the output arrives.',
      'Contacts don’t wear out from carrying signal. Trace the path: where does the output arrive?',
    ],
  },
  {
    id: 'w2-direction',
    title: 'Nothing happens',
    situation:
      'An engineer patches a cord from the INTERFACE IN 1 front jack (bottom row) to the CONSOLE LINE 1 front jack (also bottom row) and waits for signal.',
    question: 'Why is there no signal anywhere?',
    options: [
      'Both jacks are destinations — no source feeds the cord',
      'The cord must be broken',
      'Bottom jacks only work with the top jack patched too',
      'The interface needs to be restarted',
    ],
    correct: 0,
    explain:
      'A patch runs from a SOURCE (an output) to a DESTINATION (an input). Two bottom-row jacks are two inputs, so nothing is sending signal into that cord. Signal falls downhill — a patch must start at a top-row source. And both bottom plugs broke their normals: Interface In 1 and Console Line 1 have lost their normal sources too.',
    wrong: [
      undefined,
      'The cord is fine. Check what KIND of jack each end is plugged into.',
      'A bottom jack works without its top jack, as long as the other end of the cord is in a source. Which row is the other end in?',
      'No gear is misbehaving. Check the direction rule from page one.',
    ],
  },
  {
    id: 'w3-disappeared',
    title: 'Why did my signal disappear?',
    situation:
      'On a FULL-NORMAL bay, an engineer patches the TOP jack of a working pair out to a meter — expecting the original route to keep running underneath.',
    render: {
      state: { config: 'full', topPlugged: true, bottomPlugged: false },
      sourceLabel: 'CONSOLE OUT 1',
      destLabel: 'INTERFACE IN 1',
      expected: { destinationHears: 'nothing', normalBroken: true },
    },
    question: 'What went wrong here?',
    options: [
      'The top insertion broke the normal',
      'The meter is loading down the signal',
      'The patch cord is wired backwards',
      'The interface input failed',
    ],
    correct: 0,
    explain:
      'Full-normal breaks on EITHER insertion. The engineer expected half-normal tap behavior from a full-normal bay — the diagram shows the opened contact and the silent destination.',
    wrong: [
      undefined,
      'A meter has a high input impedance, so it takes almost nothing from the signal. What did the insertion do to the internal contact?',
      'Cords aren’t directional. The break happened inside the bay, not in the cable.',
      'The input is fine — nothing is arriving at it. Trace the path to find out why.',
    ],
  },
  {
    id: 'w4-vanished',
    title: 'The vanished synth',
    situation:
      'The synth normally feeds MIXER INPUT 1 on a common half-normal pair. Someone patches a drum machine into the BOTTOM front jack. The synth is gone from the mix.',
    render: {
      state: { config: 'half', breakSide: 'bottom', topPlugged: false, bottomPlugged: true },
      sourceLabel: 'SYNTH OUT',
      destLabel: 'MIXER INPUT 1',
      expected: { destinationHears: 'patch', normalBroken: true },
    },
    question: 'What happened to the synth?',
    options: [
      'Its normal broke — the drum machine replaced it',
      'The drum machine and synth should be mixing together — something is faulty',
      'The synth’s top jack must also be patched somewhere',
      'Half-normal bays mute the top row while the bottom is patched',
    ],
    correct: 0,
    explain:
      'On half-normal the top does not break, but the BOTTOM still does. The patched source takes over the destination; the original source keeps running — into an open contact.',
    wrong: [
      undefined,
      'The common bay never ties two sources into one input — the plug in the bottom jack opens the normal contact as it goes in. (Two outputs wired together are not a mix.)',
      'The top jack is empty; nothing routed the synth away. The change happened at the BOTTOM contact.',
      '“Mute” isn’t a patchbay concept — a specific contact opened. Which one?',
    ],
  },
];

/* ── design your own bay (§25) ─────────────────────────────────────────── */

export type DesignVerdict = { ok: boolean; note: string };

export type DesignRow = {
  id: string;
  pair: string;
  context: string;
  verdicts: Record<PairKind, DesignVerdict>;
};

/** Routing DESIGN judgments (not raw electronics): several rows accept more
 *  than one configuration with different tradeoffs — the notes explain the
 *  trade either way. The one hard rule (a processor's own loop must be THRU)
 *  is machine-guarded in the test suite. */
export const DESIGN_ROWS: DesignRow[] = [
  {
    id: 'g1',
    pair: 'CONSOLE DIRECT OUT 1 → INTERFACE INPUT 1',
    context: 'Your main recording path. Mid-take you often feed a tuner or analyzer.',
    verdicts: {
      half: { ok: true, note: 'The classic choice: recording runs by default, and the top jack taps a copy to the analyzer without interrupting a take.' },
      full: { ok: true, note: 'This works, because recording runs by default, but every tap now costs you the take. With half-normal, a tap would leave the take running.' },
      thru: { ok: false, note: 'Your primary path would need a patch cord every single session. Default routes are what normals are for.' },
    },
  },
  {
    id: 'g2',
    pair: 'STEREO PLAYBACK L → MONITOR CONTROLLER L',
    context: 'Playback should reach the monitors with an empty bay; sometimes you meter it.',
    verdicts: {
      half: { ok: true, note: 'Playback runs by default and the top tap feeds meters without dropping the monitors.' },
      full: { ok: true, note: 'The default route works — just remember a top tap will silence your monitors on this bay.' },
      thru: { ok: false, note: 'Silent monitors until someone patches — the opposite of a sensible default.' },
    },
  },
  {
    id: 'g3',
    pair: 'COMPRESSOR OUT → COMPRESSOR IN',
    context: 'The insert pair for your outboard compressor.',
    verdicts: {
      half: { ok: false, note: 'Any normal here points the compressor’s output at its own input — a feedback loop with no cables patched. Processor pairs stay THRU.' },
      full: { ok: false, note: 'Any normal here points the compressor’s output at its own input — a feedback loop with no cables patched. Processor pairs stay THRU.' },
      thru: { ok: true, note: 'Exactly. A processor’s own OUT → IN pair stays THRU. It joins a chain by cable, or through other pairs that were wired for that job. (Many studios normal their outboard gear into a console insert on purpose.)' },
    },
  },
  {
    id: 'g4',
    pair: 'MIC PRE 1 OUT → CONSOLE LINE 1',
    context: 'The pre feeds the console daily; you occasionally borrow the pre for other destinations.',
    verdicts: {
      half: { ok: true, note: 'Daily route by default, and a top tap lends the pre’s signal elsewhere while the console keeps it.' },
      full: { ok: true, note: 'Works for the daily route; borrowing the pre via the top will interrupt the console — acceptable if that is your intent.' },
      thru: { ok: false, note: 'You’d re-patch the same daily route forever.' },
    },
  },
  {
    id: 'g5',
    pair: 'SPARE PAIR (future gear)',
    context: 'Nothing is connected to the rear jacks yet.',
    verdicts: {
      half: { ok: false, note: 'A normal between two unused rear jacks can surprise whoever wires gear there later. Keep spare pairs neutral.' },
      full: { ok: false, note: 'A normal between two unused rear jacks can surprise whoever wires gear there later. Keep spare pairs neutral.' },
      thru: { ok: true, note: 'Neutral and predictable — the pair does nothing until you decide what it should do.' },
    },
  },
  {
    id: 'g6',
    pair: 'INTERFACE OUT 1 → MONITOR CTRL INPUT',
    context: 'Your mix bus must reach the monitor controller whenever the studio powers on.',
    verdicts: {
      half: { ok: true, note: 'Monitoring by default, plus a top tap for a meter or a second feed.' },
      full: { ok: true, note: 'Monitoring by default, but a top tap will silence the monitors. Some rooms accept that to keep things simple.' },
      thru: { ok: false, note: 'No sound until someone patches the monitor path — a daily annoyance with no upside.' },
    },
  },
];

/* ── final proficiency assessment (§26) ────────────────────────────────── */

export type AssessmentItem = {
  id: string;
  eyebrow: string;
  question: string;
  options: string[];
  correct: number;
  explain: string;
  wrong: (string | undefined)[];
  /** Optional rendered pair + machine-checkable claim (test-enforced). */
  render?: {
    state: PairState;
    sourceLabel: string;
    destLabel: string;
    expected: Partial<Pick<PairFlow, 'normalActive' | 'destinationHears' | 'isSplit' | 'normalBroken'>>;
  };
};

export const ASSESSMENT_ITEMS: AssessmentItem[] = [
  {
    id: 'a1',
    eyebrow: 'IDENTIFY THE CONFIGURATION',
    question:
      'With no cables anywhere, a pair carries signal from top to bottom. You patch the TOP; the destination keeps playing and your cable carries a copy. Which configuration is it?',
    options: ['Full-normal', 'Half-normal (common bay)', 'Thru'],
    correct: 1,
    explain: 'The pair has a default path, and its top jack takes a copy without breaking that path. That is half-normal.',
    wrong: [
      'A full-normal bay would have silenced the destination as soon as the top plug went in.',
      undefined,
      'Thru has no default path — yet this pair carried signal with an empty bay.',
    ],
  },
  {
    id: 'a2',
    eyebrow: 'IDENTIFY THE CONFIGURATION',
    question:
      'A pair passes nothing with an empty bay, no matter what the source does. Patching from top to bottom with one cord completes the route. Which configuration is it?',
    options: ['Full-normal', 'Half-normal (common bay)', 'Thru'],
    correct: 2,
    explain: 'There is no default connection, and every route needs a cord. That is thru.',
    wrong: [
      'A full-normal pair already has its route connected, but this pair passed nothing.',
      'A half-normal pair is also connected by default. This pair needed a cord for its FIRST route.',
      undefined,
    ],
  },
  {
    id: 'a3',
    eyebrow: 'PREDICT — TOP JACK',
    question: 'A FULL-NORMAL pair is carrying signal. You patch the TOP to a tuner. What does the destination receive?',
    options: ['Nothing at all', 'The source, unchanged', 'The tuner’s output'],
    correct: 0,
    explain: 'Either insertion on a full-normal pair opens the contact; the destination loses its feed.',
    wrong: [undefined, 'That is the HALF-normal tap. A full-normal pair breaks on EITHER jack, the top included.', 'A tuner is a destination at the far end of your cord — it sends nothing back.'],
    render: {
      state: { config: 'full', topPlugged: true, bottomPlugged: false },
      sourceLabel: 'CONSOLE OUT 1',
      destLabel: 'INTERFACE IN 1',
      expected: { destinationHears: 'nothing', normalBroken: true },
    },
  },
  {
    id: 'a4',
    eyebrow: 'PREDICT — TOP JACK',
    question: 'A HALF-NORMAL (common) pair is carrying signal. You patch the TOP to a meter. What does the destination receive?',
    options: ['Nothing — the tap silenced it', 'The source — and the meter reads a copy', 'The meter’s output'],
    correct: 1,
    explain: 'The top jack does not break the normal, so the original route keeps running and the meter gets a copy.',
    wrong: ['That is full-normal behavior — on the common half-normal bay the top does not break.', undefined, 'A meter only reads signal; it doesn’t send any back.'],
    render: {
      state: { config: 'half', breakSide: 'bottom', topPlugged: true, bottomPlugged: false },
      sourceLabel: 'CONSOLE OUT 2',
      destLabel: 'INTERFACE IN 2',
      expected: { isSplit: true, destinationHears: 'normal' },
    },
  },
  {
    id: 'a5',
    eyebrow: 'PREDICT — BOTTOM JACK',
    question: 'On a HALF-NORMAL (common) pair, you patch a sampler into the BOTTOM front jack. What happens?',
    options: [
      'The sampler and the original source arrive mixed together',
      'The sampler replaces the original source at the destination',
      'Nothing — the bottom is only a tap',
    ],
    correct: 1,
    explain: 'The bottom is the breaking side: your patch takes over the destination; the original dead-ends.',
    wrong: [
      'The plug opens the bottom contact as it goes in — the common bay never ties two outputs into one input.',
      undefined,
      'The top jack is the tap. A plug in the bottom jack replaces the source.',
    ],
    render: {
      state: { config: 'half', breakSide: 'bottom', topPlugged: false, bottomPlugged: true },
      sourceLabel: 'MIC PRE 2 OUT',
      destLabel: 'CONSOLE LINE 2',
      expected: { destinationHears: 'patch', normalBroken: true },
    },
  },
  {
    id: 'a6',
    eyebrow: 'FIND THE BROKEN NORMAL',
    question:
      'On a full-normal bay, Interface In 1 went silent mid-session. One cord runs from the TOP jack of its pair to an analyzer that someone left connected. What is the fix?',
    options: [
      'Pull the forgotten top cord',
      'Replace the interface input',
      'Patch a second cord into the bottom',
      'Power-cycle the console',
    ],
    correct: 0,
    explain: 'The forgotten tap broke the normal on this full-normal bay. Remove it and the contact closes — the default route returns.',
    wrong: [
      undefined,
      'The input is healthy — it is receiving nothing. Look at the bay.',
      'That routes something NEW into the input; the question is why the DEFAULT route stopped.',
      'No gear failed. A metal contact is being held open — by what?',
    ],
  },
  {
    id: 'a7',
    eyebrow: 'ROUTE WITHOUT INTERRUPTING',
    question:
      'You must feed a spectrum analyzer a copy of Console Out 1 WITHOUT touching the recording. On the studio bay (pair 01 is common half-normal), you…',
    options: [
      'Patch pair 01’s TOP front jack to the analyzer',
      'Patch pair 01’s BOTTOM front jack to the analyzer',
      'Re-plug the console output directly into the analyzer',
    ],
    correct: 0,
    explain: 'The half-normal top is a tap: the recording continues, and the analyzer gets a copy.',
    wrong: [
      undefined,
      'The bottom insertion BREAKS the normal — that kills the recording you were protecting.',
      'That removes the recording feed entirely — the patchbay exists so you never have to re-plug rear connections mid-session.',
    ],
  },
  {
    id: 'a8',
    eyebrow: 'REPLACE THE DEFAULT SOURCE',
    question:
      'The client wants the DRUM MACHINE — not the console — feeding Interface In 2 for one song. What is the fastest correct move on the common half-normal bay?',
    options: [
      'Patch the drum machine into pair 02’s BOTTOM front jack',
      'Patch the drum machine into pair 02’s TOP front jack',
      'Unscrew the rear connections and swap them',
    ],
    correct: 0,
    explain: 'This is what the bottom jack is for: your patch breaks the normal and replaces the source for as long as the cord stays in.',
    wrong: [
      undefined,
      'The TOP jack sends the console’s signal out — it doesn’t accept a new source for the destination.',
      'Rear rewiring for a one-song change is what patch cords were invented to avoid.',
    ],
  },
  {
    id: 'a9',
    eyebrow: 'SPOT THE HAZARD',
    question: 'Which wiring choice creates a feedback loop with ZERO cables patched?',
    options: [
      'Normalling a compressor’s OUT to its own IN',
      'Wiring a compressor pair thru',
      'Half-normalling console out → interface in',
      'Leaving a spare pair thru',
    ],
    correct: 0,
    explain:
      'A normal is a connection that exists by default. When an output feeds its own input, that is a feedback loop, and it starts as soon as there is enough gain. Processor pairs stay thru.',
    wrong: [
      undefined,
      'Thru is the SAFE choice for a processor pair — no default connection at all.',
      'That is the ordinary recording default — no loop; the two devices are different boxes.',
      'A spare thru pair connects nothing, so nothing can loop.',
    ],
  },
  {
    id: 'a10',
    eyebrow: 'CHOOSE THE CONFIGURATION',
    question:
      'A broadcast room wants its air chain (the path to the transmitter) to keep running with an empty bay. Engineers must also be able to monitor the live feed without ever interrupting it. The air-chain pairs should be…',
    options: ['Half-normal (common: top taps, bottom breaks)', 'Full-normal', 'Thru'],
    correct: 0,
    explain:
      'Half-normal gives you both: a default route, and a top tap that does not interrupt it. (On an unfamiliar bay, still verify which side breaks before trusting it on air.)',
    wrong: [
      undefined,
      'Full-normal survives the empty bay, but the first monitoring tap takes you off the air.',
      'A thru pair passes nothing when the bay is empty — it has no default route at all.',
    ],
  },
];
