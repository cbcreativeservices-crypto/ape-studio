/**
 * Electronics Workbench Lab: final Case A's service bench, the PURE half
 * (data/caseA.ts CASE_A, run on pages/CasePage.tsx). Builder BENCH-E5
 * (TAG BENCHE5), 2026-12-14. No React, no art: the drawing half
 * (benches/caseA.tsx, pass 2) only turns `SceneA` into panels.
 *
 * settings (meter, probes, flex) + the job on the bench + repaired
 *   ──modelA()──▶ the readouts, the spoken summary, the ONE reading the
 *   learner can log (or the bench's refusal in words), and the scene.
 *
 * Every reading comes from engine/caseA.ts (cable.ts `cableCircuit` with this
 * case's 0.3 Ω conductors and 0.2 Ω strand, meter.ts `readMeter`), printed
 * through fmt.ts. The only words this file writes are readout keys, option
 * labels and the spoken summary.
 *
 * THE PAGE (pages/CasePage.tsx) around this model:
 *   • This bench has NO POWER key (the cable is unplugged at both ends; the
 *     HAZARD CHECK is where that is confirmed). `isPowered(v)` is therefore
 *     always false: JOB is never locked, and no action is refused for POWER.
 *     CASE_PART_ACTIONS.case_a_cable is [] (data/caseParts.ts).
 *   • Nothing on the bench moves until the job's HAZARD CHECK is answered
 *     correctly (ca_hz_go on every job: Case A has no stop-work job); picking a
 *     job returns the bench to START_A.
 *   • LOG READING writes `reading.display` under `reading.evidenceId`. A BEEP
 *     reading has no evidence id (the record takes the Ω number); its
 *     `reading.note` (BEEP_NOTE) says why, in place of the page's general line.
 *
 * NO GIVE-AWAY: the scene always draws the same cable (two connectors, three
 * pins each, both clamps); jobs differ only in what the meter reads at a probe
 * position that shows the fault, and in the look at a clamp (METER OFF with
 * the cable bent at that end). Where a repair was done is drawn only after it.
 */
import { NO_READING } from '../engine/fmt.ts';
import {
  BENT_END,
  CASEA_FAULTS,
  PROBE_POINTS,
  REPAIR_SITE,
  caseAReading,
  type CaseAFault,
  type CaseAFlex,
  type CaseAMeter,
  type CaseAProbes,
  type CaseAReading,
} from '../engine/caseA.ts';
import type { CableEnd, CablePin, CablePoint } from '../engine/cable.ts';
import { pick, type BenchValues, type CaseReading, type DockControl, type KeyOption } from '../bench/benchTypes.ts';
import type { BezelItem } from '../../rack/rackTypes.ts';
import { CASE_A, STOP_CHOICE_ID } from '../data/caseA.ts';
import { CASE_PART_ACTIONS } from '../data/caseParts.ts';

/* ── the dock (the case page adds JOB before these and LOG READING after) ── */

/** The header's START (job is the page's own state: the first job). */
export const START_A: BenchValues = { meter: 'off', probes: 'a1_b1', flex: 'still' };

const METER_OPTIONS: readonly KeyOption[] = [
  { id: 'off', label: 'OFF' },
  { id: 'ohms', label: 'Ω' },
  { id: 'beep', label: 'BEEP' },
];
// `short` = the value as the narrow PROBES key shows it (about six characters fit whole beside the other keys). The
// lane above the dock and the PROBES readout on the display keep the full name.
const PROBE_OPTIONS: readonly KeyOption[] = [
  { id: 'a1_b1', label: 'A1 TO B1', short: 'A1-B1' },
  { id: 'a2_b2', label: 'A2 TO B2', short: 'A2-B2' },
  { id: 'a3_b3', label: 'A3 TO B3', short: 'A3-B3' },
  { id: 'a1_a2', label: 'A1 TO A2', short: 'A1-A2' },
  { id: 'a1_a3', label: 'A1 TO A3', short: 'A1-A3' },
  { id: 'a2_a3', label: 'A2 TO A3', short: 'A2-A3' },
];
const FLEX_OPTIONS: readonly KeyOption[] = [
  { id: 'still', label: 'STILL' },
  { id: 'bend_a', label: 'BEND AT A' },
  { id: 'bend_b', label: 'BEND AT B' },
];

/** METER (a tap key) · PROBES (6 named positions on the lane) · FLEX (a tap key). None changes the circuit: they are
 *  instrument settings, probe positions and a hand on the cable (EW_BRIEF_ART B), and the cable is never powered. No
 *  `lockedWhen`: every control changes what the drawing shows in every view (PROBES moves the leads even with the
 *  meter OFF; FLEX bends the cable even where the reading does not change). */
export const CONTROLS_A: readonly DockControl[] = [
  { id: 'meter', kind: 'keys', options: METER_OPTIONS },
  { id: 'probes', kind: 'steps', options: PROBE_OPTIONS },
  { id: 'flex', kind: 'keys', options: FLEX_OPTIONS },
];

/** The lane opens on PROBES, the bench's one stepped control. */
export const INITIAL_PARAM_A = 'probes';

/* ── the scene (plain data for the drawing half) ─────────────────────────── */

export type SceneConnector = {
  end: CableEnd;
  /** End A is the female XLR, end B the male XLR (figure key). The female face is the male face's mirror image. */
  gender: 'female' | 'male';
  /** The pins by number: 1 = the shield, 2 and 3 = the pair. */
  pins: readonly CablePin[];
};

export type SceneA = {
  /** The cable, unplugged at both ends: end A on the left, end B on the right. The same on every job. */
  ends: readonly [SceneConnector, SceneConnector];
  /** Where the probes touch (always on two pins; the meter may be OFF). */
  probes: { id: string; label: string; red: CablePoint; black: CablePoint };
  /** FLEX: the end the cable is bent next to, or null when it is held still (the curved line of the key). */
  bent: CableEnd | null;
  /** The meter, as the panels kit's MeterPanel takes it (red lead always in the VΩ jack). */
  meter: { mode: CaseAMeter; display: string; beep: boolean; redJack: 'v_ohm'; refused: boolean };
  /** METER OFF with the cable bent at one end: the close look at that end's clamp. Otherwise null (both clamps are
   *  drawn alike: the drawing never shows a loose clamp before it is looked at). */
  look: { end: CableEnd; grips: boolean; words: string } | null;
  /** After the job's repair: where the work was done (drawn as new solder / a tightened clamp), else null. */
  reworked: { end: CableEnd; pins: readonly CablePin[]; clampTightened: boolean } | null;
};

export type ModelA = { bezel: BezelItem[]; summary: string; reading: CaseReading; keyHere: boolean[]; scene: SceneA };

/* ── words ───────────────────────────────────────────────────────────────── */

const NO_JOB = 'No cable is on the bench. Pick a JOB.';
/** The bezel cells' widths (flex), set by each cell's widest value (A1 TO B1; BEND over AT A, or STILL; 0.3 Ω; GRIPS;
 *  SLIDES) so every value is whole on the 338 dp panel. During a look the meter shows only OFF. */
const BEZEL_FLEX = { probes: 8.5, flex: 6, meter: 6, should: 6 } as const;
const BEZEL_FLEX_LOOK = { probes: 8.5, flex: 5.2, meter: 4.4, should: 6, clamp: 6.8 } as const;
/** Why a BEEP reading is not one for the service record (CaseReading.note; the page shows it in place of its general
 *  line). One plain sentence in the case's own words (data/caseA.ts header: the record takes the Ω number). */
export const BEEP_NOTE =
  'The service record takes each number from the Ω setting. BEEP gives no number, and the point where a meter starts to beep differs from one meter to another.';

/** A readout's value in words for a screen reader. */
export function spokenA(display: string): string {
  if (display === NO_READING) return 'no reading';
  if (display === 'OL') return 'O L (over limit: no path between the probes)';
  if (display === 'BEEP') return 'the continuity mark and beeps';
  if (display === 'OFF') return 'off';
  return display.replace(/ Ω$/, ' ohms');
}

const pointWords = (p: CablePoint): string => `end ${p.end} pin ${p.pin}`;
const FLEX_WORDS: Readonly<Record<CaseAFlex, string>> = {
  still: 'held still',
  // The words carry the readout's own "AT A" / "AT B", so the spoken label does not add it again (WK2-D-21-01).
  bend_a: 'bent at A, next to end A’s connector',
  bend_b: 'bent at B, next to end B’s connector',
};

/* ── the model ───────────────────────────────────────────────────────────── */

const METER_IDS = METER_OPTIONS.map((o) => o.id);
const PROBE_IDS = PROBE_OPTIONS.map((o) => o.id);
const FLEX_IDS = FLEX_OPTIONS.map((o) => o.id);

/** The evidence item these settings ARE (the case data's `at`), or null. */
export function evidenceAtA(v: BenchValues): string | null {
  const e = CASE_A.evidence.find((x) => Object.entries(x.at).every(([k, val]) => pick(v, k) === val));
  return e ? e.id : null;
}

/** What a good cable shows at these settings (the SHOULD readout), or NO_READING with the meter OFF and the cable still. */
function shouldShow(meter: CaseAMeter, probes: CaseAProbes, flex: CaseAFlex): CaseAReading | null {
  const r = caseAReading({ fault: 'none', meter, probes, flex });
  if (!r.ok) return null;
  if (r.kind === 'meter' && r.result === 'none') return null;
  return r;
}

const shortOf = (r: CaseAReading | null): string => (r === null ? NO_READING : r.kind === 'look' ? r.short : r.display);

/**
 * The bench for the present settings, the job on the bench and whether the job's repair is done. Total and pure.
 */
export function modelA(v: BenchValues, jobId: string, repaired: boolean): ModelA {
  const job = CASE_A.jobs.find((j) => j.id === jobId);
  const meterRaw = pick(v, 'meter');
  const probesRaw = pick(v, 'probes');
  const flexRaw = pick(v, 'flex');
  const meter: CaseAMeter = METER_IDS.includes(meterRaw) ? (meterRaw as CaseAMeter) : 'off';
  const probes: CaseAProbes = PROBE_IDS.includes(probesRaw) ? (probesRaw as CaseAProbes) : 'a1_b1';
  const flex: CaseAFlex = FLEX_IDS.includes(flexRaw) ? (flexRaw as CaseAFlex) : 'still';
  const jobFault = job && CASEA_FAULTS.includes(job.faultId as CaseAFault) ? (job.faultId as CaseAFault) : 'none';
  const fault: CaseAFault = repaired ? 'none' : jobFault;

  // The reading (an unknown job or a setting off the lists is refused in words).
  const r = job
    ? caseAReading({ fault, meter: meterRaw as CaseAMeter, probes: probesRaw as CaseAProbes, flex: flexRaw as CaseAFlex })
    : ({ ok: false, reason: 'no_job', message: NO_JOB } as const);
  const refusal = r.ok ? null : r.message;
  const display = r.ok ? r.display : NO_READING;
  // BEEP never logs: no evidence item is taken in BEEP (every `at` names METER Ω or OFF). The page shows the note in
  // place of its general line (lead ruling 2026-12-14).
  const beepMode = r.ok && r.kind === 'meter' && r.mode === 'beep';
  const reading: CaseReading = { evidenceId: r.ok ? evidenceAtA(v) : null, display, refusal, ...(beepMode ? { note: BEEP_NOTE } : {}) };

  // Readouts: where the probes are, the flex, what the meter shows, what a good cable shows, and the clamp look.
  const probeLabel = PROBE_OPTIONS.find((o) => o.id === probes)!.label;
  const flexLabel = FLEX_OPTIONS.find((o) => o.id === flex)!.label;
  const [red, black] = PROBE_POINTS[probes];
  const look = r.ok && r.kind === 'look' ? r : null;
  const meterShows = r.ok ? (r.kind === 'look' ? 'OFF' : r.display) : NO_READING;
  const should = shouldShow(meter, probes, flex);
  const shouldText = shortOf(should);
  // Whole on a 338 dp panel (EW_WIDTH_RULING 2026-12-15, five cells about 64 dp): BEND AT A in two lines (BEND, and AT A
  // under it in the unit style), and each cell a width for its widest value (the CLAMP cell only during a look).
  const bend = flexLabel.startsWith('BEND ') ? { v: 'BEND', sub: flexLabel.slice('BEND '.length) } : { v: flexLabel };
  const w = look ? BEZEL_FLEX_LOOK : BEZEL_FLEX;
  const bezel: BezelItem[] = [
    { k: 'PROBES', v: probeLabel, vA11y: `red probe on ${pointWords(red)}, black probe on ${pointWords(black)}`, flex: w.probes },
    { k: 'FLEX', ...bend, vA11y: `the cable is ${FLEX_WORDS[flex]}`, flex: w.flex },
    { k: 'METER', v: meterShows, vA11y: meterShows === 'OFF' ? 'the meter is off' : `the meter shows ${spokenA(meterShows)}`, flex: w.meter },
    {
      k: 'SHOULD',
      v: shouldText,
      vA11y:
        should === null
          ? 'the meter is off, so there is nothing to compare'
          : should.kind === 'look'
            ? `on a good cable the clamp ${should.grips ? 'grips the jacket' : 'lets the jacket slide'}`
            : `a good cable shows ${spokenA(should.display)} here`,
      flex: w.should,
    },
  ];
  if (look) bezel.push({ k: `CLAMP ${look.end}`, v: look.short, vA11y: `end ${look.end}’s clamp: ${look.grips ? 'it grips the jacket' : 'the jacket slides in it'}`, flex: BEZEL_FLEX_LOOK.clamp });

  // The scene.
  const site = repaired && jobFault !== 'none' ? REPAIR_SITE[jobFault] : null;
  const scene: SceneA = {
    ends: [
      { end: 'A', gender: 'female', pins: [1, 2, 3] },
      { end: 'B', gender: 'male', pins: [1, 2, 3] },
    ],
    probes: { id: probes, label: probeLabel, red, black },
    bent: BENT_END[flex],
    // BEEP (lead ruling 2026-12-14): with a path the kit draws the sounding mark and the word BEEP itself, so the value
    // line is empty; with none the value line shows OL. The bezel keeps BEEP / OL.
    meter: {
      mode: meter,
      display: beepMode && r.ok && r.kind === 'meter' ? (r.beep ? '' : r.display) : meterShows,
      beep: r.ok && r.kind === 'meter' && r.beep,
      redJack: 'v_ohm',
      refused: !r.ok,
    },
    look: look ? { end: look.end, grips: look.grips, words: look.display } : null,
    reworked: site ? { end: site.end, pins: site.pins, clampTightened: site.clampTightened } : null,
  };

  // The summary (one to three sentences): the cable and the probes, what the meter or the look shows, what a good
  // cable shows.
  const cable = job ? (repaired ? 'The repaired cable' : 'The cable') : 'No cable';
  const s1 = job
    ? `${cable} is unplugged at both ends and ${FLEX_WORDS[flex]}, with the red probe on ${pointWords(red)} and the black probe on ${pointWords(black)}.`
    : 'No cable is on the bench.';
  let s2: string;
  if (!r.ok) s2 = 'The meter shows no reading.';
  else if (r.kind === 'look') s2 = `The meter is off, and you look at end ${r.end}’s clamp: ${r.grips ? 'it grips the jacket' : 'the jacket slides in it'}.`;
  else if (r.mode === 'off') s2 = 'The meter is off.';
  else if (r.mode === 'ohms') s2 = `The meter, set to ohms, reads ${spokenA(r.display)}.`;
  else s2 = r.beep ? 'The meter on BEEP beeps: it shows the continuity mark.' : `The meter on BEEP stays silent and shows ${spokenA(r.display)}.`;
  let s3 = '';
  if (job && should !== null) {
    if (should.kind === 'look') s3 = 'On a good cable the clamp grips the jacket.';
    else if (should.mode === 'beep') s3 = should.beep ? 'A good cable beeps here.' : `A good cable shows ${spokenA(should.display)} here.`;
    else s3 = `A good cable reads ${spokenA(should.display)} here.`;
  }
  const summary = [s1, s2, s3].filter(Boolean).join(' ');

  // KEY lines (data figure.key order): END A FRONT, END B FRONT, pin numbers, pin 1, pins 2 and 3, probes, Ω, OL,
  // Clamp, Arch, Close-up box, REWORKED.
  const keyHere = CASE_A.figure.key.map((line) => {
    if (line.startsWith('OL:')) return meterShows === 'OL';
    if (line.startsWith('Arch in the cable')) return BENT_END[flex] !== null;
    if (line.startsWith('Close-up box')) return scene.look !== null;
    if (line.startsWith('REWORKED')) return scene.reworked !== null;
    return true;
  });

  return { bezel, summary, reading, keyHere, scene };
}

/* ── the case page's other inputs ────────────────────────────────────────── */

/** data/caseParts.ts lists none for Case A: the bench has no POWER key (the cable is unplugged), so nothing is ever
 *  refused for power (lead ruling 2026-12-14; the case header says so). */
export const PART_ACTIONS_A: readonly string[] = CASE_PART_ACTIONS.case_a_cable ?? [];
export const STOP_A = STOP_CHOICE_ID;
