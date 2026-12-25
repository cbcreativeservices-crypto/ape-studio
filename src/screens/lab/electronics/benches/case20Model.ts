/**
 * Electronics Workbench Lab: Lesson 20's service bench, the PURE half
 * (data/case20.ts CASE_20, run on pages/CasePage.tsx with LESSON_20).
 * Builder BENCH-E2 (TAG BENCHE2), 2026-12-14. No React, no art: the drawing
 * half (benches/case20.tsx) only turns `Scene20` into panels.
 *
 * settings (tool, probes, power) + the job on the bench + repaired
 *   ──model20()──▶ the readouts, the spoken summary, the ONE reading the
 *   learner can log (or the bench's refusal in words), and the scene.
 *
 * Every number comes from engine/case20.ts (network.ts solveDc, signal.ts,
 * scope.ts, meter.ts readMeter), printed through fmt.ts. The only words this
 * file writes are readout keys, option labels and the spoken summary; the
 * refusals are the engine's and the lesson's own sentences.
 *
 * THE PAGE (pages/CasePage.tsx) around this model:
 *   • nothing on the bench can be touched until the job's HAZARD CHECK is
 *     answered correctly, so on JOB 3 (the stop-work job) the bench never
 *     leaves START (the model still answers every setting: a stop job never
 *     gives a reading, only the scope's flat line with POWER OFF);
 *   • JOB is locked while POWER is ON, and picking a job returns the bench to
 *     START_20.
 *
 * NO GIVE-AWAY: the scene always draws the unit AS DESIGNED (the same parts
 * on every job); jobs differ only in what an instrument reads at a spot that
 * shows the fault, plus JOB 3's scorch mark beside the power inlet, which is
 * the visible hazard its symptom names and its HAZARD CHECK asks the learner
 * to look for (figure key "Heat mark at INLET").
 *
 * THE DRAWING (pass 2): `scene.sheet` is the unit as a kit Sheet (benches/case20Layout.ts sheet20: the same parts on
 * every job; POWER, the probes and JOB 3's scorch mark are what change), and `scene.instrument` carries everything the
 * one instrument panel draws (ScopePanel for SCOPE, MeterPanel for METER Ω), so case20.tsx decides nothing.
 */
import { NO_READING } from '../engine/fmt.ts';
import {
  CASE20_SCHEMATIC,
  CASE20_SCOPE,
  CASE20_TRACE_POINTS,
  METER_ACROSS,
  SCOPE_NET,
  case20Reading,
  type Case20Fault,
  type Case20Reading,
  type Case20Tool,
  type MeterPoint,
  type ScopePoint,
} from '../engine/case20.ts';
import type { Part } from '../engine/network.ts';
import type { MeterMode, RedJack } from '../engine/meter.ts';
import type { Sheet } from '../art/schematic/sheet.ts';
import { sheet20, type Sheet20Probes } from './case20Layout.ts';
import type { Refusal } from '../engine/signal.ts';
import { isPowered, pick, type BenchValues, type CaseMoment, type CaseReading, type DockControl, type KeyOption } from '../bench/benchTypes.ts';
import type { BezelItem } from '../../rack/rackTypes.ts';
import { CASE_20, STOP_CHOICE_ID } from '../data/case20.ts';
import { CASE_PART_ACTIONS } from '../data/caseParts.ts';
import { LESSON_20 } from '../data/lesson20.ts';

/* ── the dock (the case page adds JOB before these and LOG READING after) ── */

export const START_20: BenchValues = { tool: 'scope', probes: 'tp4', power: 'off' };

const SCOPE_OPTIONS: readonly KeyOption[] = [
  { id: 'tp1', label: 'TP1' },
  { id: 'tp2', label: 'TP2' },
  { id: 'tp3', label: 'TP3' },
  { id: 'tp4', label: 'TP4' },
];
// `short` = the value as the narrow PROBES key shows it (five keys share the dock: about six characters fit whole;
// "WIPER TO TRACK" was cut to "WIPER …" there, seen in the browser 2026-12-15). The lane above the dock and the
// PROBES readout on the display keep the full name.
const METER_OPTIONS: readonly KeyOption[] = [
  { id: 'pot_track', label: 'POT TRACK', short: 'TRACK' },
  { id: 'wiper_track', label: 'WIPER TO TRACK', short: 'WIPER' },
  { id: 'tp3_0v', label: 'TP3 TO 0 V', short: 'TP3-0V' },
];
const PROBE_OPTIONS: readonly KeyOption[] = [...SCOPE_OPTIONS, ...METER_OPTIONS];
const TOOL_LABEL: Readonly<Record<Case20Tool, string>> = { scope: 'SCOPE', meter_ohms: 'METER Ω' };

/** TOOL · PROBES (7 named positions on the lane: the scope's four test points, then the meter's three pairs) · POWER.
 *  None is a circuit change (instrument settings and POWER itself, EW_BRIEF_ART B). */
export const CONTROLS_20: readonly DockControl[] = [
  {
    id: 'tool',
    kind: 'keys',
    options: [
      { id: 'scope', label: TOOL_LABEL.scope },
      { id: 'meter_ohms', label: TOOL_LABEL.meter_ohms },
    ],
  },
  { id: 'probes', kind: 'steps', options: PROBE_OPTIONS },
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
];

/** The lane opens on PROBES, the bench's one stepped control. */
export const INITIAL_PARAM_20 = 'probes';

const SCOPE_IDS = SCOPE_OPTIONS.map((o) => o.id);
const METER_IDS = METER_OPTIONS.map((o) => o.id);

/** When TOOL changes, PROBES moves to the first point of the new tool's list (TP1 or POT TRACK); a point that already
 *  belongs to the tool stays where it is (picking the same TOOL again moves nothing). */
export function settle20(next: BenchValues, changed: string): BenchValues {
  if (changed !== 'tool') return next;
  const tool = pick(next, 'tool');
  const point = pick(next, 'probes');
  if (tool === 'scope' && !SCOPE_IDS.includes(point)) return { ...next, probes: 'tp1' };
  if (tool === 'meter_ohms' && !METER_IDS.includes(point)) return { ...next, probes: 'pot_track' };
  return next;
}

/* ── the scene (plain data for the drawing half) ─────────────────────────── */

export type Scene20 = {
  /** The unit AS DESIGNED (engine/case20.ts parts, GEN included), identical on every job: the drawing never marks a
   *  fault. RV1 = rv1_top + rv1_bottom with its wiper contact rv1_wiper; C1 = c1; R1 = r1; U1 drives TP4 from TP3. */
  schematic: readonly Part[];
  /** The net each test point sits on. */
  testPoints: Readonly<Record<ScopePoint, string>>;
  /** POWER ON: U1 powered and GEN plugged into TP1 (POWER OFF: the sheet draws GEN and U1 gray, look 'off'). */
  powered: boolean;
  tool: Case20Tool;
  /** Where the leads are. `placed` false = parked beside the unit (PROBES is on a position of the other tool). */
  probes: {
    point: string;
    label: string;
    placed: boolean;
    /** Scope: the probe tip's net and the reference clip's net (always 0 V). */
    tip?: string;
    clip?: string;
    /** Meter: the red and black leads' nets. */
    red?: string;
    black?: string;
  };
  /** The one instrument panel's content (≤ 3 panels on a bench: the sheet and this one). */
  instrument:
    | {
        kind: 'scope';
        display: string;
        flat: boolean;
        rolling: boolean;
        xDiv: readonly number[];
        yDiv: readonly number[];
        voltsPerDiv: number;
        timePerDiv: number;
        /** ScopePanel: the trace's end tag ("CH1 TP2"; "CH1" with the probe parked), its samples in volts evenly over
         *  the 10 divisions, 0 V on the center line, the trigger (armed unless the line is flat and rolls), the note. */
        label: string;
        samples: readonly number[];
        zeroDiv: number;
        trigger: { levelDiv: number; armed: boolean };
        note?: string;
      }
    | { kind: 'meter'; display: string; open: boolean; mode: MeterMode; redJack: RedJack; refused: boolean; sub: string };
  /** The unit as a schematic sheet for these settings (case20Layout.ts). */
  sheet: Sheet;
  /** The bench refuses this setting (the instrument shows NO_READING). */
  refused: boolean;
  /** JOB 3's dark scorch mark beside the power inlet (the visible hazard its symptom names). */
  scorch: boolean;
  /** The part fitted by the job's repair, once it is done (drawn as new), else null. */
  replaced: 'rv1' | 'c1' | null;
};

/** The PROBES readout's share of the bezel strip (the other two cells take 1 each). */
export const PROBES_FLEX = 1.5;

export type Model20 = { bezel: BezelItem[]; summary: string; reading: CaseReading; keyHere: boolean[]; scene: Scene20 };

/* ── words ───────────────────────────────────────────────────────────────── */

const stateText = (id: string, field: 'alert' | 'caption'): string => {
  const ia = LESSON_20.interaction;
  const s = ia.kind === 'simulator' ? ia.states.find((x) => x.id === id) : undefined;
  return (s?.[field] as string | undefined) ?? '';
};
/** The bench's refusal on the stop-work job (the page keeps that bench locked at START after the right HAZARD CHECK
 *  answer, so the learner never reaches a setting that shows it: the model still answers every setting). */
export const STOP_JOB_REFUSAL = 'This unit smells of burning and has a scorch mark. Powering it or taking readings is not part of the job: stop work, label the unit out of service and report it.';
const NO_JOB = 'No unit is on the bench. Pick a JOB.';

/** A readout's value in words for a screen reader. */
export function spoken(display: string): string {
  if (display === NO_READING) return 'no reading';
  if (display === 'OL') return 'OL, over limit: no connection';
  // One volt is singular (WK2-D-20-03, FX7 round 4).
  if (/^−?1 V$/.test(display)) return `${display.startsWith('−') ? 'minus ' : ''}1 volt`;
  return display
    .replace(/ mV$/, ' millivolts')
    .replace(/ V$/, ' volts')
    .replace(/ kΩ$/, ' kilohms')
    .replace(/^1 MΩ$/, '1 megohm')
    .replace(/ MΩ$/, ' megohms')
    .replace(/ Ω$/, ' ohms')
    .replace('−', 'minus ');
}

const POINT_WORDS: Readonly<Record<MeterPoint, string>> = {
  pot_track: 'across RV1’s whole track (from TP1 to the 0 V end)',
  wiper_track: 'from the wiper, TP2, to the 0 V end of RV1’s track',
  tp3_0v: 'from TP3 to the 0 V point',
};

/* ── the drawing's content ───────────────────────────────────────────────── */

/** How each KEY line that comes and goes starts (data/case20.ts figure.key). */
export const KEY_SCOPE_LEADS = 'CH1 and CLIP';
export const KEY_METER_LEADS = 'RED and BLACK';
export const KEY_HEAT = 'Heat mark';

/** The scope's flat line: 0 V at every one of the trace's points. */
const FLAT: readonly number[] = new Array<number>(CASE20_TRACE_POINTS).fill(0);

function sheetProbes(tool: Case20Tool, point: string, placed: boolean): Sheet20Probes {
  if (!placed) return null;
  if (tool === 'scope' && isScopePoint(point)) return { tool, point };
  if (tool === 'meter_ohms' && isMeterPoint(point)) return { tool, point };
  return null;
}

/** ScopePanel's content. The samples are the engine's own trace (divisions) times the volts per division. */
function scopeContent(r: Case20Reading | Refusal, display: string, placed: boolean, label: string, stop: boolean): Scene20['instrument'] {
  const tag = placed ? `CH1 ${label}` : 'CH1';
  if (r.ok && r.tool === 'scope') {
    const vpd = r.voltsPerDiv;
    return {
      kind: 'scope',
      display,
      flat: r.flat,
      rolling: r.trace.rolling,
      xDiv: r.trace.xDiv,
      yDiv: r.trace.yDiv,
      voltsPerDiv: vpd,
      timePerDiv: r.timePerDiv,
      label: tag,
      samples: r.trace.yDiv.map((y) => y * vpd),
      zeroDiv: 0,
      trigger: { levelDiv: CASE20_SCOPE.trigger.level / vpd, armed: !r.trace.rolling },
    };
  }
  const vpd = CASE20_SCOPE.channel.voltsPerDiv;
  return {
    kind: 'scope',
    display,
    flat: true,
    rolling: true,
    xDiv: [],
    yDiv: [],
    voltsPerDiv: vpd,
    timePerDiv: CASE20_SCOPE.timePerDiv,
    label: tag,
    samples: FLAT,
    zeroDiv: 0,
    trigger: { levelDiv: CASE20_SCOPE.trigger.level / vpd, armed: false },
    note: stop ? SCOPE_NOTE.stop : placed ? SCOPE_NOTE.refused : SCOPE_NOTE.parked,
  };
}

/** The words under the scope screen when it gives no reading, and under the meter's reading. */
export const SCOPE_NOTE = { stop: 'STOP WORK', refused: 'NO READING', parked: 'PROBE PARKED' } as const;
export const METER_SUB = { ok: 'RESISTANCE', open: 'NO CONNECTION', powered: 'POWER IS ON', parked: 'LEADS PARKED', stop: 'STOP WORK', noJob: 'NO UNIT' } as const;

/** MeterPanel's content: the dial on Ω, the red lead in VΩ, the reading or REFUSED with the reason in two words. */
function meterContent(r: Case20Reading | Refusal, display: string, placed: boolean, stop: boolean, hasJob: boolean): Scene20['instrument'] {
  const open = r.ok && r.tool === 'meter_ohms' && r.kind === 'open';
  const sub = r.ok ? (open ? METER_SUB.open : METER_SUB.ok) : !hasJob ? METER_SUB.noJob : stop ? METER_SUB.stop : !placed ? METER_SUB.parked : r.reason === 'ohms_on_powered' ? METER_SUB.powered : METER_SUB.parked;
  return { kind: 'meter', display, open, mode: 'ohms', redJack: 'v_ohm', refused: !r.ok, sub };
}

/* ── the model ───────────────────────────────────────────────────────────── */

const isScopePoint = (x: string): x is ScopePoint => SCOPE_IDS.includes(x);
const isMeterPoint = (x: string): x is MeterPoint => METER_IDS.includes(x);
const FAULTS: readonly string[] = ['none', 'open_wiper', 'open_c1'];

/** The evidence item these settings ARE (the case data's `at`), or null. */
export function evidenceAt(v: BenchValues): string | null {
  const e = CASE_20.evidence.find((x) => Object.entries(x.at).every(([k, val]) => pick(v, k) === val));
  return e ? e.id : null;
}

/** What a working unit reads at this position: the scope with POWER ON, the meter with POWER OFF. */
function shouldRead(tool: Case20Tool, point: string): string {
  if (tool === 'scope' && isScopePoint(point)) {
    const r = case20Reading({ fault: 'none', tool, point, powered: true });
    return r.ok ? r.display : NO_READING;
  }
  if (tool === 'meter_ohms' && isMeterPoint(point)) {
    const r = case20Reading({ fault: 'none', tool, point, powered: false });
    return r.ok ? r.display : NO_READING;
  }
  return NO_READING;
}

/**
 * The bench for the present settings, the job on the bench and whether the job's repair is done. Total and pure.
 */
export function model20(v: BenchValues, jobId: string, repaired: boolean): Model20 {
  const job = CASE_20.jobs.find((j) => j.id === jobId);
  const toolRaw = pick(v, 'tool');
  const tool: Case20Tool = toolRaw === 'meter_ohms' ? 'meter_ohms' : 'scope';
  const point = pick(v, 'probes');
  const powered = isPowered(v);
  const stop = !!job?.stopWork;
  const fault: Case20Fault = repaired || !job || stop ? 'none' : FAULTS.includes(job.faultId) ? (job.faultId as Case20Fault) : 'none';

  // The reading: a stop job gives none (only the idle scope's flat line with POWER OFF); an unknown job gives none.
  let r: Case20Reading | Refusal;
  if (!job) r = { ok: false, reason: 'no_job', message: NO_JOB };
  else if (toolRaw !== 'scope' && toolRaw !== 'meter_ohms') r = case20Reading({ fault, tool: toolRaw as Case20Tool, point: point as ScopePoint, powered });
  else if (stop && (powered || tool !== 'scope')) r = { ok: false, reason: 'stop_job', message: STOP_JOB_REFUSAL };
  else r = case20Reading({ fault, tool, point: point as ScopePoint, powered });

  const refusal = r.ok ? null : r.message;
  const display = r.ok ? r.display : NO_READING;
  const reading: CaseReading = { evidenceId: r.ok && !stop ? evidenceAt(v) : null, display, refusal };

  // Readouts: where the probes are, what the instrument reads, what a working unit reads there. PROBES is the
  // widest value ("WIPER TO TRACK", 14 characters): flex PROBES_FLEX keeps it whole at 13.5 pt on a 338 wide panel
  // (EW width ruling 2026-12-15), and the two 8 character values still fit beside it (test pins both widths).
  const label = PROBE_OPTIONS.find((o) => o.id === point)?.label ?? NO_READING;
  const should = shouldRead(tool, point);
  const bezel: BezelItem[] = [
    { k: 'PROBES', flex: PROBES_FLEX, v: label, vA11y: label === NO_READING ? 'no probe position' : `probes on ${label}` },
    { k: TOOL_LABEL[tool], v: display, vA11y: `the ${tool === 'scope' ? 'scope' : 'meter'} ${display === NO_READING ? 'shows' : 'reads'} ${spoken(display)}${r.ok && r.tool === 'scope' ? ' RMS' : ''}` },
    {
      k: 'SHOULD',
      v: should,
      vA11y: should === NO_READING ? 'no working value for this position' : `a working unit reads ${spoken(should)}${tool === 'scope' ? ' RMS' : ''} here${tool === 'scope' ? ' with POWER ON' : ' with POWER OFF'}`,
    },
  ];

  // The scene.
  const placed = (tool === 'scope' && isScopePoint(point)) || (tool === 'meter_ohms' && isMeterPoint(point));
  const probes: Scene20['probes'] =
    tool === 'scope' && isScopePoint(point)
      ? { point, label, placed, tip: SCOPE_NET[point], clip: '0v' }
      : tool === 'meter_ohms' && isMeterPoint(point)
        ? { point, label, placed, red: METER_ACROSS[point][0], black: METER_ACROSS[point][1] }
        : { point, label, placed: false };
  const instrument: Scene20['instrument'] = tool === 'scope' ? scopeContent(r, display, placed, label, stop) : meterContent(r, display, placed, stop, !!job);
  const replaced: Scene20['replaced'] = repaired && job ? (job.actionId === 'act_replace_rv1' ? 'rv1' : job.actionId === 'act_replace_c1' ? 'c1' : null) : null;
  const scene: Scene20 = {
    schematic: CASE20_SCHEMATIC.parts,
    testPoints: SCOPE_NET,
    powered,
    tool,
    probes,
    instrument,
    refused: !r.ok,
    scorch: stop,
    replaced,
    sheet: sheet20({ powered, scorch: stop, probes: sheetProbes(tool, point, placed) }),
  };

  // The summary (one to three sentences): what is connected and the power, what a working unit reads there, then the
  // scorch mark (JOB 3) or the part a repair fitted.
  const pw = `With POWER ${powered ? 'ON' : 'OFF'}`;
  let where: string;
  if (!job) where = `${pw}, no unit is on the bench.`;
  else if (tool === 'scope' && isScopePoint(point)) {
    where = !r.ok
      ? `${pw}, the scope probe is on ${label} and the scope shows no reading.`
      : r.tool === 'scope' && r.flat
        ? `${pw}, the scope probe is on ${label} with its reference clip on 0 V, and the scope shows a flat line, ${spoken(display)}.`
        : `${pw}, the scope probe is on ${label} with its reference clip on 0 V, and the scope reads ${spoken(display)} RMS.`;
  } else if (tool === 'meter_ohms' && isMeterPoint(point)) {
    where = r.ok
      ? `${pw}, the meter on Ω has its leads ${POINT_WORDS[point]} and reads ${spoken(display)}.`
      : `${pw}, the meter on Ω has its leads ${POINT_WORDS[point]} and shows no reading.`;
  } else where = `${pw}, PROBES is on ${label}, which is not a ${tool === 'scope' ? 'scope' : 'meter'} position, so the leads are parked.`;
  const extra = [
    should !== NO_READING ? `A working unit reads ${spoken(should)}${tool === 'scope' ? ' RMS' : ''} at this position${tool === 'scope' ? ' with POWER ON' : ' with POWER OFF'}.` : '',
    stop ? 'A dark scorch mark shows beside the unit’s power inlet.' : '',
    replaced ? `A new ${replaced === 'rv1' ? 'RV1' : 'C1'} is fitted.` : '',
  ].filter(Boolean);
  const summary = [where, ...extra].join(' ');

  // KEY lines (data figure.key order): GEN, RV1, C1, R1, U1, TP1 to TP4, REF, OUT, INLET, then the marks that come
  // and go: CH1 and CLIP (the scope's leads placed), RED and BLACK (the meter's leads placed), the heat mark (JOB 3).
  const keyHere = CASE_20.figure.key.map((line) =>
    line.startsWith(KEY_SCOPE_LEADS) ? tool === 'scope' && placed : line.startsWith(KEY_METER_LEADS) ? tool === 'meter_ohms' && placed : line.startsWith(KEY_HEAT) ? stop : true,
  );

  return { bezel, summary, reading, keyHere, scene };
}

/* ── the case page's other inputs ────────────────────────────────────────── */

export const PART_ACTIONS_20: readonly string[] = CASE_PART_ACTIONS.l20_troubleshooting ?? [];
export const STOP_20 = STOP_CHOICE_ID;

/**
 * Which of LESSON_20's states are true at this moment, most important first (the first is what the guide reads as
 * `state`), one to three:
 *   hazard stage                      e20_hazard
 *   the stop-work job (passed)        e20_stop only (a right answer never turns the panel red; the bench stays
 *                                     locked on that unit)
 *   otherwise, in this order          e20_repair_refused (a part action picked with POWER ON) ·
 *                                     e20_ohms_refused (METER Ω with POWER ON) ·
 *                                     e20_job_passed (stage passed) or e20_diagnosed (stage act: the right diagnosis
 *                                     picked; FX7 2026-12-15, the targets of the guide's last and card steps) ·
 *                                     e20_verified (stage verify: repair made, retest not yet logged) or e20_signal_lost (diagnose / act: the
 *                                     record now holds a point with the signal and the next one dead) ·
 *                                     e20_go_on (no warning signs: the work goes on)
 */
export function lessonStates20(m: CaseMoment): string[] {
  if (m.stage === 'hazard') return ['e20_hazard'];
  if (m.job.stopWork) return ['e20_stop'];
  const out: string[] = [];
  if (m.actionRefused) out.push('e20_repair_refused');
  if (pick(m.v, 'tool') === 'meter_ohms' && isPowered(m.v) && m.reading.refusal) out.push('e20_ohms_refused');
  if (m.stage === 'passed') out.push('e20_job_passed');
  if (m.stage === 'act') out.push('e20_diagnosed');
  // e20_verified ('Repair made') only until the retest is logged: at passed, e20_job_passed says it (EX2-B-18, FX7 round 3).
  if (m.repaired) {
    if (m.stage !== 'passed') out.push('e20_verified');
  } else if (m.stage === 'diagnose' || m.stage === 'act') out.push('e20_signal_lost');
  out.push('e20_go_on');
  return out.slice(0, 3);
}

/** The bench's own panel the lesson's tour points at (`ew.20.drawing`). The page itself registers `ew.20.key`,
 *  `ew.20.symptom` (the job box at the top of the page under the display: the one page anchor that is on screen
 *  before the student scrolls), `ew.20.record`, `ew.20.e20_hazard_check`, `ew.20.diagnosis` and `ew.20.action` (the
 *  DIAGNOSIS and ACTION sections, for the guide's two card steps: FX7 2026-12-15) and `ew.20.checks` (PAGE_ANCHORS_20). */
export const ANCHORS_20: readonly string[] = ['drawing'];
export const PAGE_ANCHORS_20: readonly string[] = ['key', 'symptom', 'record', 'e20_hazard_check', 'diagnosis', 'action', 'checks'];
