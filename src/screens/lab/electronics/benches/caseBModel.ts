/**
 * Electronics Workbench Lab: final Case B's service bench, the PURE half
 * (data/caseB.ts CASE_B, "Preamp with the wrong output", run on
 * pages/CasePage.tsx). Builder BENCH-E3 (TAG BENCHE3), 2026-12-14. No React,
 * no art: the drawing half (benches/caseB.tsx, pass 2) only turns `SceneB`
 * into panels.
 *
 * settings (TOOL, TEST POINT, CLIP, POWER) + the job on the bench + repaired
 *   ──modelB()──▶ the readouts, the spoken summary, the ONE reading the
 *   learner can log (or the bench's refusal in words), and the scene.
 *
 * Every number comes from engine/caseB.ts (on top of opamp.ts caseBReadings
 * with CASE_B_PARAMS, network.ts through meter.ts readMeter, scope.ts), printed
 * through fmt.ts. The only words this file writes are readout keys, option
 * labels, CLIP's lock reason and the spoken summary; the refusals are the
 * engines' own sentences.
 *
 * THE DOCK (the case page adds JOB before these and LOG READING after):
 *   TOOL (keys) · TEST POINT (steps: five named probe positions) · CLIP (keys)
 *   · POWER (keys). None is a circuit change (instrument settings, probe
 *   positions and POWER itself, EW_BRIEF_ART B), so none is locked by POWER.
 *   CLIP is locked while TOOL is on a meter: the scope's leads are parked, so
 *   CLIP does nothing then. CLIP OUTPUT stays selectable with the scope: the
 *   bench shows the refusal (scope.ts CLIP_NOT_ON_REFERENCE_MESSAGE) and logs
 *   nothing.
 *
 * HOW EACH JOB'S READINGS ARE REACHED UNDER THE PAGE'S LOCKS (JOB locked while
 *   POWER is ON; part-changing actions refused while POWER is ON; no control
 *   here is `circuit`):
 *   cb_tp1, cb_tp2, cb_tp3  TOOL SCOPE, CLIP REF, POWER ON, TEST POINT
 *                           TP1 / TP2 / TP3 (TEST POINT moves freely with POWER ON).
 *   cb_rails                TOOL METER V DC, TEST POINT RAILS, POWER ON.
 *   cb_rf                   POWER OFF first, then TOOL METER Ω, TEST POINT RF
 *                           (Ω with POWER ON is refused in meter.ts's words).
 *   The action is picked with POWER OFF (a part action with POWER ON is refused
 *   by caseFlow); the verify readings are then taken the same way again.
 *
 * NO GIVE-AWAY: the scene always draws the preamp AS DESIGNED (the same
 * sheet on every job, benches/caseBLayout.ts, the generator with no level
 * shown); jobs differ only in what an instrument reads at a spot that shows the
 * fault, and after a repair, in the part that was fitted (or the source turned
 * down). The scope's VOLTS / DIV is set per test point, the same on every job
 * (engine/caseB.ts CASEB_VOLTS_PER_DIV), and the summary says it.
 *
 * THE DRAWING (benches/caseB.tsx, pass 2) reads only the scene: `sheet` (the
 * schematic with the leads), and `instrument` (the scope's trace, label, VOLTS
 * / DIV, trigger, the words under the screen and the ±4 V limit at TP3; or the meter's mode, display,
 * sub line and REFUSED). The KEY lines for the probes and the limit lines are
 * marked here (keyHere) only when the drawing shows them.
 */
import { NO_READING, fmtFarads, fmtOhms, fmtVolts } from '../engine/fmt.ts';
import {
  CASEB_CIN_FARADS,
  CASEB_RB_OHMS,
  CASEB_SCHEMATIC,
  CASEB_SCOPE,
  CASEB_VOLTS_PER_DIV,
  CLIP_NET_B,
  METER_LEADS_B,
  NET_B,
  SCOPE_TIP_B,
  caseBBench,
  signedVolts,
  type CaseBBenchReading,
  type CaseBPoint,
  type CaseBTool,
  type CaseBVariant,
  type Refusal,
} from '../engine/caseB.ts';
import { CASE_B_PARAMS, caseBReadings } from '../engine/opamp.ts';
import type { Part } from '../engine/network.ts';
import type { Sheet } from '../art/schematic/sheet.ts';
import { isPowered, pick, type BenchValues, type CaseReading, type DockControl, type KeyOption } from '../bench/benchTypes.ts';
import type { BezelItem } from '../../rack/rackTypes.ts';
import { CASE_B, STOP_CHOICE_ID } from '../data/caseB.ts';
import { CASE_PART_ACTIONS } from '../data/caseParts.ts';
import { sheetB } from './caseBLayout.ts';

/* ── the dock (the case page adds JOB before these and LOG READING after) ── */

/** The header's START (job is the page's own state). */
export const START_B: BenchValues = { tool: 'scope', point: 'tp1', clip: 'reference', power: 'off' };

const TOOL_OPTIONS: readonly KeyOption[] = [
  { id: 'scope', label: 'SCOPE' },
  { id: 'meter_vdc', label: 'METER V DC' },
  { id: 'meter_ohms', label: 'METER Ω' },
];
const POINT_OPTIONS: readonly KeyOption[] = [
  { id: 'tp1', label: 'TP1' },
  { id: 'tp2', label: 'TP2' },
  { id: 'tp3', label: 'TP3' },
  { id: 'rails', label: 'RAILS' },
  { id: 'rf', label: 'RF' },
];

/** What CLIP says when it is tapped while TOOL is on a meter. */
export const CLIP_LOCK_B = 'CLIP is the scope’s reference clip, and TOOL is on a meter, so the scope’s leads are parked. Tap TOOL and pick SCOPE first.';

export const CONTROLS_B: readonly DockControl[] = [
  { id: 'tool', kind: 'keys', options: TOOL_OPTIONS },
  { id: 'point', kind: 'steps', options: POINT_OPTIONS },
  {
    id: 'clip',
    kind: 'keys',
    options: [
      // REF: the name the drawing and the hazard card give the reference point. It also shortens the widest key of a
      // six-key dock, where LOG READING was cut to "LOG RE…" at 375 wide (WK3-D-B-01, FX7 round 5).
      { id: 'reference', label: 'REF' },
      { id: 'output', label: 'OUTPUT' },
    ],
    lockedWhen: (v) => (pick(v, 'tool') === 'scope' ? null : CLIP_LOCK_B),
  },
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
];

/** The lane opens on TEST POINT, the bench's one stepped control. */
export const INITIAL_PARAM_B = 'point';

/* ── the case page's other inputs ────────────────────────────────────────── */

export const PART_ACTIONS_B: readonly string[] = CASE_PART_ACTIONS.case_b_preamp ?? [];
export const STOP_B = STOP_CHOICE_ID;

/* ── the scene (plain data for the drawing half) ─────────────────────────── */

export type SceneB = {
  /** The preamp as a schematic sheet with the leads where the settings put them (benches/caseBLayout.ts sheetB). */
  sheet: Sheet;
  /** The preamp AS DESIGNED as engine/caseB.ts's DC network (POWER ON, healthy), identical on every job: cin (open for
   *  DC), rb, rg, rf, the sources gen / u1_out / rail_pos / rail_neg, U1's supply pins u1_vpos / u1_vneg. The op-amp
   *  triangle joins TP2 (+), in_minus (−) and TP3 (output). The drawing never marks a fault. */
  circuit: readonly Part[];
  /** Value labels as designed, printed through fmt.ts: Cin 1 µF, Rb 100 kΩ, Rg 10 kΩ, Rf 10 kΩ, rails, output limit. */
  values: { cin: string; rb: string; rg: string; rf: string; railPos: string; railNeg: string; limitHigh: string; limitLow: string };
  /** The net each test point sits on, and the marked reference point. */
  testPoints: Readonly<Record<'tp1' | 'tp2' | 'tp3', string>>;
  reference: string;
  /** POWER ON: the ±5 V supply, the op-amp and the generator are on. */
  powered: boolean;
  tool: CaseBTool;
  point: string;
  pointLabel: string;
  /** Where the leads are. Scope: the probe tip's net (null = parked: RAILS and RF are not scope positions) and the
   *  reference clip's net (REF, or TP3 when CLIP is OUTPUT). Meter: each [red, black] pair (RAILS: one per rail). */
  leads: { kind: 'scope'; tip: string | null; clip: string } | { kind: 'meter'; pairs: readonly (readonly [string, string])[] };
  instrument:
    | {
        kind: 'scope';
        display: string;
        shape: 'clean' | 'flattened' | 'no_signal';
        /** False on a flat line: the trace rolls. */
        triggered: boolean;
        /** The trace's tag ("CH1 TP3"; "CH1" with the probe parked). */
        label: string;
        /** Volts, sample i at i ÷ samples.length of the screen, 0 V on the center line ([] when refused). */
        samples: readonly number[];
        /** VOLTS / DIV at this test point (the same on every job); TP1's with the probe parked. */
        voltsPerDiv: number;
        timePerDiv: number;
        /** The trigger level in divisions above the center, and whether the wave crosses it. */
        trigger: { levelDiv: number; armed: boolean };
        /** Words on the row under the screen, after the time base, when the bench gives no trace ("" when it does). */
        caption: string;
        /** The dashed output-limit lines (±4 V), drawn only at TP3. */
        limitVolts: number | null;
      }
    | {
        kind: 'meter';
        mode: 'vdc' | 'ohms';
        /** The meter's display: one value (at RAILS the + rail's; the − rail is read the same way, in the readouts). */
        display: string;
        /** The line under the value: where the leads are, or why the reading is refused. */
        sub: string;
        refused: boolean;
      };
  /** The bench refuses this setting (the instrument shows NO_READING). */
  refused: boolean;
  /** What the job's right action changed, once it is done: a new Rf, a new Cin, or the source turned down. */
  repair: 'rf' | 'cin' | 'level' | null;
};

export type ModelB = { bezel: BezelItem[]; summary: string; reading: CaseReading; keyHere: boolean[]; scene: SceneB };

/* ── words ───────────────────────────────────────────────────────────────── */

const NO_JOB = 'No unit is on the bench. Pick a JOB.';

/** A readout's words for a screen reader ("4 V peak, flattened at +4 V and −4 V" → "4 volts peak, flattened at plus 4
 *  volts and minus 4 volts"). */
export function sayB(text: string): string {
  if (text === NO_READING) return 'no reading';
  return text
    .replace(/(\d) mV\b/g, '$1 millivolts')
    .replace(/(^|[^\d.])1 V\b/g, (_m, before: string) => `${before}1 volt`)
    .replace(/(\d) V\b/g, '$1 volts')
    .replace(/(\d) kΩ/g, '$1 kilohms')
    .replace(/(\d) Ω/g, '$1 ohms')
    .replace(/(\d) µF/g, '$1 microfarads')
    .replace(/\+(?=\d)/g, 'plus ')
    .replace(/−(?=\d)/g, 'minus ');
}

/* ── the model ───────────────────────────────────────────────────────────── */

const VARIANT_OF: Readonly<Record<string, CaseBVariant>> = {
  cb_rf_30k: 'rf_30k',
  cb_cin_open: 'input_coupling_open',
  cb_source_hot: 'input_overdriven',
};
const REPAIR_OF: Readonly<Record<string, SceneB['repair']>> = { cb_act_rf: 'rf', cb_act_cin: 'cin', cb_act_level: 'level' };
const TOOLS: readonly string[] = TOOL_OPTIONS.map((o) => o.id);

/** The evidence item these settings ARE (the case data's `at`), or null. */
export function evidenceAtB(v: BenchValues): string | null {
  const e = CASE_B.evidence.find((x) => Object.entries(x.at).every(([k, val]) => pick(v, k) === val));
  return e ? e.id : null;
}

/** What a preamp with every part right, fed the level it is meant to get, shows at this position (the scope and
 *  V DC with POWER ON, Ω with POWER OFF), or null where the bench gives no reading. */
function shouldAt(tool: string, point: string, clip: string): CaseBBenchReading | null {
  if (!TOOLS.includes(tool)) return null;
  const r = caseBBench({ variant: 'correct', tool: tool as CaseBTool, point: point as CaseBPoint, clip: clip as 'reference', powered: tool !== 'meter_ohms' });
  return r.ok ? r : null;
}

const DESIGN = caseBReadings('correct');
const VALUES: SceneB['values'] = (() => {
  if (!DESIGN.ok) throw new Error('caseBModel: opamp.ts refused the case’s own design');
  const p = CASE_B_PARAMS.correct;
  return {
    cin: fmtFarads(CASEB_CIN_FARADS),
    rb: fmtOhms(CASEB_RB_OHMS),
    rg: fmtOhms(p.rg as number),
    rf: fmtOhms(p.rf as number),
    railPos: signedVolts(DESIGN.railVolts.high),
    railNeg: signedVolts(DESIGN.railVolts.low),
    limitHigh: signedVolts(DESIGN.outputLimitVolts),
    limitLow: signedVolts(-DESIGN.outputLimitVolts),
  };
})();
const SOURCE_LEVEL = `${fmtVolts(CASE_B_PARAMS.correct.inputPeak)} peak`;

/** The meter's line under the value when the bench refuses the reading (by the refusal's reason). */
const METER_REFUSED_SUB: Readonly<Record<string, string>> = { ohms_on_powered: 'POWER IS ON', ohms_only_across_rf: 'RF ONLY', no_job: 'NO UNIT' };
/** The scope's words on the row under the screen when the bench gives no trace (by the refusal's reason). On the
 *  time base's row (the kit's caption), so the screen keeps its size at the panel's least height. */
const SCOPE_REFUSED_WORDS: Readonly<Record<string, string>> = {
  clip_not_on_reference: 'NO READING: CLIP IS ON OUTPUT',
  point_not_for_scope: 'NO READING: PROBE PARKED',
  no_job: 'NO UNIT ON THE BENCH',
};

/** The scope's readout cells' shares of the strip (POINT, PEAK, SHAPE, SHOULD). */
export const BEZEL_FLEX_B = { POINT: 0.9, PEAK: 1, SHAPE: 1.4, SHOULD: 1 } as const;

/** "1 volt per division", "2 volts per division". */
const perDivWords = (vpd: number): string => `${sayB(fmtVolts(vpd))} per division`;

/**
 * The bench for the present settings, the job on the bench and whether the job's right action is done. Total and pure.
 */
export function modelB(v: BenchValues, jobId: string, repaired: boolean): ModelB {
  const job = CASE_B.jobs.find((j) => j.id === jobId);
  const toolRaw = pick(v, 'tool');
  const tool: CaseBTool = TOOLS.includes(toolRaw) ? (toolRaw as CaseBTool) : 'scope';
  const point = pick(v, 'point');
  const clip = pick(v, 'clip');
  const powered = isPowered(v);
  const variant: CaseBVariant = repaired || !job ? 'correct' : (VARIANT_OF[job.faultId] ?? 'correct');

  const r: CaseBBenchReading | Refusal = !job
    ? { ok: false, reason: 'no_job', message: NO_JOB }
    : caseBBench({ variant, tool: toolRaw as CaseBTool, point: point as CaseBPoint, clip: clip as 'reference', powered });
  const display = r.ok ? r.display : NO_READING;
  const reading: CaseReading = { evidenceId: r.ok ? evidenceAtB(v) : null, display, refusal: r.ok ? null : r.message };

  const label = POINT_OPTIONS.find((o) => o.id === point)?.label ?? NO_READING;
  const sh = r.ok && job ? shouldAt(tool, point, clip) : null;

  // ── readouts: where, what the instrument reads, what a preamp with every part right reads there ──
  const bezel: BezelItem[] = [{ k: 'POINT', v: label, vA11y: label === NO_READING ? 'no test point' : `test point ${label}` }];
  // With the scope, SHAPE carries the longest words (FLATTENED, NO SIGNAL): its cell is wider so every value fits whole
  // at 338 wide (width ruling 2026-12-15, BEZEL_FLEX_B).
  if (tool === 'scope') bezel[0]!.flex = BEZEL_FLEX_B.POINT;
  if (tool === 'scope') {
    const s = r.ok && r.tool === 'scope' ? r : null;
    const shapeWord = s ? (s.shape === 'flattened' ? 'FLATTENED' : s.shape === 'clean' ? 'CLEAN' : 'NO SIGNAL') : NO_READING;
    bezel.push(
      { k: 'PEAK', v: s ? s.peakDisplay : NO_READING, vA11y: s ? `the scope reads ${sayB(s.peakDisplay)} peak` : 'no reading', flex: BEZEL_FLEX_B.PEAK },
      { k: 'SHAPE', v: shapeWord, vA11y: s ? (s.shape === 'clean' || s.shape === 'flattened' ? `the wave is ${shapeWord.toLowerCase()}` : 'the scope shows no signal') : 'no reading', flex: BEZEL_FLEX_B.SHAPE },
    );
    const shs = sh && sh.tool === 'scope' ? sh : null;
    bezel.push({ k: 'SHOULD', v: shs ? shs.peakDisplay : NO_READING, vA11y: shs ? `with every part right, the scope shows ${sayB(shs.display)} here with POWER ON` : 'no working value for this position', flex: BEZEL_FLEX_B.SHOULD });
  } else if (tool === 'meter_vdc') {
    const m = r.ok && r.tool === 'meter_vdc' ? r : null;
    const shm = sh && sh.tool === 'meter_vdc' ? sh : null;
    if (point === 'rails') {
      bezel.push(
        { k: '+RAIL', v: m ? m.displays[0]! : NO_READING, vA11y: m ? `the plus rail reads ${sayB(m.displays[0]!)}` : 'no reading' },
        { k: '−RAIL', v: m ? m.displays[1]! : NO_READING, vA11y: m ? `the minus rail reads ${sayB(m.displays[1]!)}` : 'no reading' },
      );
      bezel.push(
        shm
          ? { k: 'SHOULD', v: shm.displays[0]!, sub: shm.displays[1]!, vA11y: `with every part right, the rails read ${sayB(shm.display)} with POWER ON` }
          : { k: 'SHOULD', v: NO_READING, vA11y: 'no working value for this position' },
      );
    } else {
      bezel.push({ k: 'V DC', v: m ? m.display : NO_READING, vA11y: m ? `the meter reads ${sayB(m.display)} DC` : 'no reading' });
      bezel.push({ k: 'SHOULD', v: shm ? shm.display : NO_READING, vA11y: shm ? `with every part right, the meter reads ${sayB(shm.display)} here with POWER ON` : 'no working value for this position' });
    }
  } else {
    const m = r.ok && r.tool === 'meter_ohms' ? r : null;
    bezel.push({ k: 'Ω', v: m ? m.display : NO_READING, vA11y: m ? `the meter reads ${sayB(m.display)}` : 'no reading' });
    bezel.push({ k: 'SHOULD', v: sh ? sh.display : NO_READING, vA11y: sh ? `with every part right, the meter reads ${sayB(sh.display)} here with POWER OFF` : 'no working value for this position' });
  }

  // ── the scene ──
  const testPoint = point === 'tp1' || point === 'tp2' || point === 'tp3' ? point : null;
  const vpd = CASEB_VOLTS_PER_DIV[testPoint ?? 'tp1'];
  const leads: SceneB['leads'] =
    tool === 'scope'
      ? { kind: 'scope', tip: testPoint ? SCOPE_TIP_B[testPoint] : null, clip: clip === 'output' ? CLIP_NET_B.output : CLIP_NET_B.reference }
      : { kind: 'meter', pairs: (METER_LEADS_B as Record<string, readonly (readonly [string, string])[]>)[point] ?? [] };
  const levelDiv = CASEB_SCOPE.trigger.level / vpd;
  let instrument: SceneB['instrument'];
  if (tool === 'scope') {
    instrument =
      r.ok && r.tool === 'scope'
        ? {
            kind: 'scope',
            display,
            shape: r.shape,
            triggered: r.triggered,
            label: `CH1 ${label}`,
            samples: r.samples,
            voltsPerDiv: r.voltsPerDiv,
            timePerDiv: r.timePerDiv,
            trigger: { levelDiv, armed: r.triggered },
            caption: '',
            limitVolts: point === 'tp3' ? r.limitVolts : null,
          }
        : {
            kind: 'scope',
            display,
            shape: 'no_signal',
            triggered: false,
            label: leads.kind === 'scope' && leads.tip ? `CH1 ${label}` : 'CH1',
            samples: [],
            voltsPerDiv: vpd,
            timePerDiv: CASEB_SCOPE.timePerDiv,
            trigger: { levelDiv, armed: false },
            caption: (!r.ok && SCOPE_REFUSED_WORDS[r.reason]) || 'NO READING',
            limitVolts: null,
          };
  } else {
    const mode = tool === 'meter_vdc' ? 'vdc' : 'ohms';
    if (!r.ok) instrument = { kind: 'meter', mode, display: NO_READING, sub: METER_REFUSED_SUB[r.reason] ?? 'NO READING', refused: true };
    else if (r.tool === 'meter_vdc' && point === 'rails') instrument = { kind: 'meter', mode, display: r.displays[0]!, sub: `${VALUES.railPos} RAIL`, refused: false };
    else instrument = { kind: 'meter', mode, display, sub: point === 'rf' ? 'ACROSS RF' : `${label} TO REF`, refused: false };
  }
  const repair: SceneB['repair'] = repaired && job ? (REPAIR_OF[job.actionId] ?? null) : null;
  const scene: SceneB = {
    sheet: sheetB({ powered, values: VALUES, leads }),
    circuit: CASEB_SCHEMATIC.parts,
    values: VALUES,
    testPoints: SCOPE_TIP_B,
    reference: NET_B.ref,
    powered,
    tool,
    point,
    pointLabel: label,
    leads,
    instrument,
    refused: !r.ok,
    repair,
  };

  // ── the summary (one to three sentences): where and what it reads · what a right preamp reads · the repair ──
  const pw = `With POWER ${powered ? 'ON' : 'OFF'}`;
  let where: string;
  if (!job) where = `${pw}, no unit is on the bench.`;
  else if (tool === 'scope') {
    if (!r.ok && r.reason === 'clip_not_on_reference') where = `${pw}, the scope’s reference clip is on the output, TP3, which the bench refuses, so the scope shows no reading.`;
    else if (!r.ok) where = `${pw}, TEST POINT is on ${label}, which is not a scope position, so the scope probe is parked and the scope shows no reading.`;
    else if (!powered) where = `${pw}, the preamp and the generator are off, so the scope probe on ${label}, with its reference clip on REF, shows a flat line at ${perDivWords(vpd)}: ${sayB(display)}.`;
    else where = `${pw}, the scope probe is on ${label} with its reference clip on REF, at ${perDivWords(vpd)}, and the scope shows ${sayB(display)}.`;
  } else if (tool === 'meter_vdc') {
    if (!r.ok) where = `${pw}, the meter on V DC shows no reading.`;
    else if (point === 'rails') where = `${pw}, the meter on V DC reads each supply rail against 0 volts: ${sayB(display)}.`;
    else if (point === 'rf') where = `${pw}, the meter on V DC has its leads across RF and reads ${sayB(display)}.`;
    else where = `${pw}, the meter on V DC has its red lead on ${label} and its black lead on 0 volts, and reads ${sayB(display)}.`;
  } else if (!r.ok) {
    where = powered
      ? `${pw}, the meter is set to Ω, which the bench refuses on a powered circuit, so the meter shows no reading.`
      : `${pw}, the meter on Ω is at ${label}, which is not an Ω position on this bench, so the meter shows no reading.`;
  } else where = `${pw}, the meter on Ω has its leads across RF and reads ${sayB(display)}.`;
  const extra = [
    sh
      ? tool === 'meter_ohms'
        ? `With every part right and POWER OFF, the meter here reads ${sayB(sh.display)}.`
        : `With every part right, the source at ${sayB(SOURCE_LEVEL)} and POWER ON, the ${tool === 'scope' ? 'scope here shows' : 'meter here reads'} ${sayB(sh.display)}.`
      : '',
    repair === 'rf'
      ? `A new Rf of ${sayB(VALUES.rf)} is fitted.`
      : repair === 'cin'
        ? 'A new input coupling capacitor is fitted.'
        : repair === 'level'
          ? `The source is now set to ${sayB(SOURCE_LEVEL)}.`
          : '',
  ].filter(Boolean);
  const summary = [where, ...extra].join(' ');

  // KEY lines (data figure.key order): the probe lines only while the sheet draws those leads, the dashed
  // output-limit lines only with the scope's trace at TP3; every other line is always drawn.
  const limitsShown = instrument.kind === 'scope' && instrument.limitVolts !== null;
  const leadsDrawn = new Set((scene.sheet.probes ?? []).map((p) => p.lead));
  const keyHere = CASE_B.figure.key.map((line) =>
    line.startsWith('Dashed lines') ? limitsShown : line.startsWith('CH1 and CLIP') ? leadsDrawn.has('scope') : line.startsWith('RED and BLACK') ? leadsDrawn.has('red') : true,
  );

  return { bezel, summary, reading, keyHere, scene };
}
