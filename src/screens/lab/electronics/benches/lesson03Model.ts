/**
 * Electronics Workbench lab, Lesson 3 ("Ohm's law, power and ratings"): the
 * PURE half of the bench. Settings → what the page shows.
 *
 * PURE TypeScript, zero React. Node-loadable (`.ts` on every relative import).
 * No formula lives here. The numbers come from the engines and are printed by
 * engine/fmt.ts:
 *   • engine/supply.ts `benchSupply`: the 12 V bench supply (setpoint fixed at
 *     12 V) into ONE load resistor, with LIMIT OFF (no limit) or 20 mA: mode
 *     OFF / CV / CC, the output volts, the current and the power in the load.
 *     `ohmsLawCalc` gives the current the load WOULD draw at 12 V (what the
 *     CC caption compares with the LIMIT).
 *   • engine/resistors.ts `ratingCheck`: the load's power against the PART's
 *     rating (¼ W = 250 mW, 2 W); `decodeFourBand` + `BAND_COLORS`: the COLOR
 *     BANDS view (1 kΩ = brown, black, red, gold; 100 Ω = brown, black, brown,
 *     gold).
 * An OVER RATING result keeps the ideal numbers on the readouts, always with
 * the words OVER RATING (tinted) and the lesson's alert state e03_r100_quarter.
 *
 * LOAD and PART change the circuit (locked while POWER is ON). LIMIT and VIEW
 * work with POWER ON.
 *
 * THE DRAWINGS (pass 2), built here from the same settings:
 *   • the supply's FACE, a strip over the drawing in both views (`scene.face`,
 *     drawn by lesson03Layout.ts): SET, the CV and CC lamps, the LIMIT knob and its
 *     words, the output posts, OUTPUT now, and in CC what the load would draw;
 *   • CIRCUIT view: a schematic-kit Sheet (`scene.sheet`): the bench supply wired
 *     to R1 (its value and rating), the output voltage on the + wire, the current
 *     arrows, and when over its rating R1 drawn hot with the words OVER RATING.
 *     toCircuit(sheet, sheetValues, '') solves to the supply's numbers (tested);
 *   • COLOR BANDS view: the resistor close up at its true size (`scene.closeUp`,
 *     art/resistorBands), each band named in words.
 */
import type { BezelItem } from '../../rack/rackTypes';
import type { BenchValues, DockControl } from '../bench/benchTypes.ts';
import { isPowered, pick } from '../bench/benchTypes.ts';
import type { Circuit } from '../engine/network.ts';
import { benchSupply, ohmsLawCalc } from '../engine/supply.ts';
import type { SupplyMode } from '../engine/supply.ts';
import { BAND_COLORS, decodeFourBand, ratingCheck } from '../engine/resistors.ts';
import type { BandColor } from '../engine/resistors.ts';
import { NO_READING, fmtAmps, fmtOhms, fmtVolts, fmtWatts, sig } from '../engine/fmt.ts';
import type { ElectricalValues, Sheet, SheetTag } from '../art/schematic/sheet.ts';
import type { BandsInput } from '../art/resistorBands/geometry.ts';
import type { FaceInput } from './lesson03Layout.ts';

/* ── settings ─────────────────────────────────────────────────────────────── */

export const START_03: BenchValues = { load: 'r_1k', part: 'quarter_w', limit: 'off', view: 'circuit', power: 'off' };

/* Option labels are ALL CAPS except a unit symbol after a number, which keeps its own case (benchTypes.isCapsLabel). */
export const CONTROLS_03: readonly DockControl[] = [
  {
    id: 'load',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'r_100', label: '100 Ω' },
      { id: 'r_1k', label: '1 kΩ' },
    ],
  },
  {
    id: 'part',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'quarter_w', label: '¼ W' },
      { id: 'two_w', label: '2 W' },
    ],
  },
  {
    id: 'limit',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'ma_20', label: '20 mA' },
    ],
  },
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'circuit', label: 'CIRCUIT' },
      { id: 'bands', label: 'COLOR BANDS' },
    ],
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

/** Panels the lesson's tour and walkthrough point at (`ew.03.<local>`). */
export const ANCHORS_03: readonly string[] = ['drawing'];

/* ── the bench's values ───────────────────────────────────────────────────── */

export const SET_VOLTS_03 = 12;
export const LIMIT_AMPS_03 = 0.02;
export const LOAD_OHMS_03 = { r_100: 100, r_1k: 1000 } as const;
export const RATED_WATTS_03 = { quarter_w: 0.25, two_w: 2 } as const;
/** The part's rating as its label prints it (a part family name, not a computed number). */
export const RATING_LABEL_03 = { quarter_w: '¼ W', two_w: '2 W' } as const;
export const BANDS_03: Readonly<Record<'r_100' | 'r_1k', readonly [BandColor, BandColor, BandColor, BandColor]>> = {
  r_1k: ['brown', 'black', 'red', 'gold'],
  r_100: ['brown', 'black', 'brown', 'gold'],
};

/* ── the scene ────────────────────────────────────────────────────────────── */

export type Band03 = { color: BandColor; word: string; role: 'DIGIT 1' | 'DIGIT 2' | 'MULTIPLIER' | 'TOLERANCE'; meaning: string };

export type Scene03 = {
  view: 'circuit' | 'bands';
  powered: boolean;
  /** CIRCUIT view: the supply (V1, drawn as the bench supply) wired to the load R1; V1's volts = the output now. */
  circuit: Circuit;
  supply: {
    mode: SupplyMode;
    /** OFF / CV / CC as the supply's display prints it. */
    modeText: string;
    cvLit: boolean;
    ccLit: boolean;
    /** The setpoint and the limit, printed on the supply's face. */
    setText: string;
    limitText: string;
    /** The output voltage now. */
    outText: string;
    /** The current the load would draw at the setpoint with no limit (shown beside the LIMIT when the supply is in CC). */
    demandText: string;
  };
  resistor: {
    valueText: string;
    ratingText: string;
    /** The rating in milliwatts or watts ("250 mW"), printed beside the rating label. */
    ratedText: string;
    powerText: string;
    /** The words drawn on the resistor when it is over its rating, else null. */
    overRating: 'OVER RATING' | null;
  };
  /** COLOR BANDS view: the load resistor close up, each band named in words. */
  bands: {
    items: Band03[];
    /** "Brown, Black, Red, Gold". */
    words: string;
    valueText: string;
    /** The value in plain ohms ("1000 Ω"). */
    plainOhms: string;
    toleranceText: string;
    minText: string;
    maxText: string;
  };
  /** Conventional current on the two parts, CIRCUIT view, only while current flows. For V1 'a_to_b' = out of +. */
  arrows: { part: 'V1' | 'R1'; label: string; dir: 'a_to_b' }[];
  /** The supply's face strip (both views). */
  face: FaceInput;
  /** CIRCUIT view: the drawing (schematic kit) and the values its parts solve with. */
  sheet: Sheet;
  sheetValues: ElectricalValues;
  /** COLOR BANDS view: the resistor close up (art/resistorBands). */
  closeUp: BandsInput;
};

/** The bezel cells' widths (BezelItem.flex): MODE (3 characters) and V (4) give the six-character I, P and
 *  RATING values the room to stay whole at 338 and 353 wide (test/electronicsBenchAPass2). */
/** The CIRCUIT view's schematic least height under the face (px at text scale 1): the TRUE least height at 338 wide, clean at every height up to 300 at 338 and 353 (EW width ruling 2026-12-15; test/electronicsBenchAPass2 proves it, and that one less clashes). */
export const SHEET_MIN_H_03 = 135;

export const BEZEL_FLEX_03 = { MODE: 0.75, V: 0.8, I: 1.05, P: 1.05, RATING: 1.05 } as const;

export type Model03 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene03 };

/* ── helpers ──────────────────────────────────────────────────────────────── */

const UNIT_WORDS: Readonly<Record<string, string>> = {
  mA: 'milliamps',
  A: 'amps',
  V: 'volts',
  mV: 'millivolts',
  W: 'watts',
  mW: 'milliwatts',
  Ω: 'ohms',
  kΩ: 'kilohms',
};
function spoken(v: string): string {
  if (v === NO_READING) return 'no reading';
  const parts = v.replace('−', 'minus ').split(' ');
  return parts.map((t, i) => (UNIT_WORDS[t] ? (parts[i - 1] === '1' ? UNIT_WORDS[t]!.replace(/s$/, '') : UNIT_WORDS[t]) : t)).join(' ');
}

const ALERT_RED = '#ff6b5e';
const MODE_WORDS: Readonly<Record<SupplyMode, string>> = { off: 'output off', cv: 'constant voltage', cc: 'constant current' };
const ROLES: Band03['role'][] = ['DIGIT 1', 'DIGIT 2', 'MULTIPLIER', 'TOLERANCE'];
/** The second line under each band in the close up, before its meaning. */
const SUB_WORDS: Readonly<Record<Band03['role'], string>> = { 'DIGIT 1': 'FIRST DIGIT', 'DIGIT 2': 'SECOND DIGIT', MULTIPLIER: 'MULTIPLIER', TOLERANCE: 'TOLERANCE' };

/**
 * THE SCHEMATIC (grid units, y down; 13 × 7): the bench supply on the left (+ post at (5, 3), − post at (5, 5)),
 * R1 standing on the right, the return along the bottom with REF on it. The output voltage sits on the + wire;
 * OVER RATING hangs under the return beside the hot resistor.
 */
export function sheet03(q: { setText: string; outText: string; valueText: string; ratingText: string; amps: string | null; over: boolean }): Sheet {
  const live = q.amps ? ('live' as const) : ('normal' as const);
  const tags: SheetTag[] = [{ at: { x: 7.5, y: 3 }, text: q.outText, kind: 'volts', side: 'above' }];
  if (q.over) tags.push({ at: { x: 9.5, y: 5 }, text: 'OVER RATING', kind: 'note', side: 'below' });
  return {
    cols: 13,
    rows: 7,
    parts: [
      { id: 'psu', kind: 'supply', at: { x: 3, y: 4 }, name: 'SUPPLY', value: q.setText },
      { id: 'r1', kind: 'resistor', at: { x: 10, y: 4 }, rot: 90, name: `R1 ${q.valueText}`, value: q.ratingText, look: q.over ? 'over' : 'normal' },
      { id: 'ref', kind: 'reference', at: { x: 6, y: 6 } },
    ],
    wires: [
      { id: 'w_out', net: 'OUT', look: live, pts: [{ x: 5, y: 3 }, { x: 10, y: 3 }] },
      { id: 'w_ret', net: 'REF', look: live, pts: [{ x: 10, y: 5 }, { x: 5, y: 5 }] },
    ],
    tags,
    arrows: q.amps
      ? [
          { wire: 'w_out', dir: 1, label: q.amps },
          { wire: 'w_ret', dir: 1 },
        ]
      : [],
  };
}

/* ── the model ────────────────────────────────────────────────────────────── */

export function model03(v: BenchValues): Model03 {
  const load: 'r_100' | 'r_1k' = pick(v, 'load') === 'r_100' ? 'r_100' : 'r_1k';
  const part: 'quarter_w' | 'two_w' = pick(v, 'part') === 'two_w' ? 'two_w' : 'quarter_w';
  const limited = pick(v, 'limit') === 'ma_20';
  const view: 'circuit' | 'bands' = pick(v, 'view') === 'bands' ? 'bands' : 'circuit';
  const powered = isPowered(v);
  const ohms = LOAD_OHMS_03[load];
  const ratedW = RATED_WATTS_03[part];

  const s = benchSupply({ on: powered, setVolts: SET_VOLTS_03, limitAmps: limited ? LIMIT_AMPS_03 : null, loadOhms: ohms });
  const rating = s.ok ? ratingCheck(s.watts, ratedW) : null;
  const over = !!rating && rating.ok && rating.verdict === 'over';
  const demand = ohmsLawCalc(SET_VOLTS_03, ohms);
  const code = decodeFourBand(...BANDS_03[load]);

  const vTxt = s.ok ? s.display.volts : NO_READING;
  const iTxt = s.ok ? s.display.amps : NO_READING;
  const pTxt = s.ok ? s.display.watts : NO_READING;
  const modeTxt = s.ok ? s.display.mode : NO_READING;
  const valueText = fmtOhms(ohms);
  const ratingText = RATING_LABEL_03[part];
  const ratedText = fmtWatts(ratedW);

  // ── states: the bands first in the COLOR BANDS view, then what the supply is doing.
  const main: string[] = [];
  if (s.ok) {
    const partState =
      load === 'r_1k'
        ? part === 'quarter_w'
          ? 'e03_r1k_quarter'
          : 'e03_r1k_two'
        : over
          ? 'e03_r100_quarter'
          : 'e03_r100_two';
    if (s.mode === 'off') main.push('e03_off');
    else if (s.mode === 'cc') main.push('e03_limit_r100');
    else if (limited && load === 'r_1k') main.push('e03_limit_r1k', partState);
    else main.push(partState);
  }
  const bandsState = load === 'r_1k' ? 'e03_bands_1k' : 'e03_bands_100';
  const states = view === 'bands' ? [bandsState, ...main] : main.length ? main : [bandsState];

  // RATING reads INSIDE or OVER: "INSIDE RATING" was cut to "INSIDE RAT…" in a fifth of 359 (coordinator,
  // 2026-12-15); the key already says RATING, and the CIRCUIT view still sets OVER RATING beside a hot R1.
  const bezel: BezelItem[] = [
    { k: 'MODE', v: modeTxt, vA11y: s.ok ? `Supply mode: ${MODE_WORDS[s.mode]}` : 'no reading', flex: BEZEL_FLEX_03.MODE },
    { k: 'V', v: vTxt, vA11y: `${spoken(vTxt)} across the resistor`, flex: BEZEL_FLEX_03.V },
    { k: 'I', v: iTxt, vA11y: `${spoken(iTxt)} through the resistor`, flex: BEZEL_FLEX_03.I },
    { k: 'P', v: pTxt, vA11y: `${spoken(pTxt)} turned to heat in the resistor`, flex: BEZEL_FLEX_03.P },
    over
      ? { k: 'RATING', v: 'OVER', vA11y: `Over rating: ${spoken(pTxt)} in a part rated ${spoken(ratedText)}`, tint: ALERT_RED, flex: BEZEL_FLEX_03.RATING }
      : { k: 'RATING', v: 'INSIDE', vA11y: `Inside rating: ${spoken(pTxt)} in a part rated ${spoken(ratedText)}`, flex: BEZEL_FLEX_03.RATING },
  ];

  const items: Band03[] = code.ok
    ? code.bands.map((c, i) => {
        const def = BAND_COLORS.find((b) => b.id === c)!;
        const meaning = i < 2 ? String(def.digit) : i === 2 ? `× ${sig(def.multiplier)}` : code.display.tolerance;
        return { color: c, word: def.label, role: ROLES[i]!, meaning };
      })
    : [];

  const scene: Scene03 = {
    view,
    powered,
    circuit: {
      parts: [
        { kind: 'source', id: 'V1', plus: 'OUT', minus: 'REF', volts: s.ok ? s.volts : 0 },
        { kind: 'resistor', id: 'R1', a: 'OUT', b: 'REF', ohms },
      ],
      reference: 'REF',
    },
    supply: {
      mode: s.ok ? s.mode : 'off',
      modeText: modeTxt,
      cvLit: s.ok && s.mode === 'cv',
      ccLit: s.ok && s.mode === 'cc',
      setText: fmtVolts(SET_VOLTS_03),
      limitText: limited ? fmtAmps(LIMIT_AMPS_03) : 'OFF',
      outText: vTxt,
      demandText: fmtAmps(demand.amps),
    },
    resistor: { valueText, ratingText, ratedText, powerText: pTxt, overRating: over ? 'OVER RATING' : null },
    bands: {
      items,
      words: code.ok ? code.words : '',
      valueText: code.ok ? code.display.ohms : NO_READING,
      plainOhms: code.ok ? `${sig(code.ohms)} Ω` : NO_READING,
      toleranceText: code.ok ? code.display.tolerance : NO_READING,
      minText: code.ok ? code.display.min : NO_READING,
      maxText: code.ok ? code.display.max : NO_READING,
    },
    arrows:
      s.ok && s.amps > 0
        ? [
            { part: 'V1', label: iTxt, dir: 'a_to_b' },
            { part: 'R1', label: iTxt, dir: 'a_to_b' },
          ]
        : [],
    face: {
      setText: `SET ${fmtVolts(SET_VOLTS_03)}`,
      cvLit: s.ok && s.mode === 'cv',
      ccLit: s.ok && s.mode === 'cc',
      limitWords: `LIMIT ${limited ? fmtAmps(LIMIT_AMPS_03) : 'OFF'}`,
      limitOn: limited,
      outputWords: `OUTPUT ${vTxt}`,
      demandWords: s.ok && s.mode === 'cc' ? `AT ${fmtVolts(SET_VOLTS_03)} THE LOAD WOULD DRAW ${fmtAmps(demand.amps)}` : '',
    },
    // WK3-A-3-01: the drawing's supply says what its 12 V is (the SET voltage, not always the output): SET 12 V
    sheet: sheet03({ setText: `SET ${fmtVolts(SET_VOLTS_03)}`, outText: vTxt, valueText, ratingText, amps: s.ok && s.amps > 0 ? iTxt : null, over }),
    sheetValues: { psu: { volts: s.ok ? s.volts : 0 }, r1: { ohms } },
    closeUp: {
      part,
      partText: `${ratingText} PART`,
      bands: items.map((b, i) => ({ ink: b.color, head: `BAND ${i + 1}: ${b.word.toUpperCase()}`, sub: `${SUB_WORDS[b.role]} ${b.meaning}` })),
      valueText: code.ok ? `${code.display.ohms} ${code.display.tolerance}: ${code.display.min} TO ${code.display.max}` : NO_READING,
    },
  };

  // KEY lines (lesson03 figure.key order): ± terminals, zigzag, CV, CC, LIMIT, OVER RATING, arrow, REF, the voltage on
  // a wire, bands 1–2, band 3, band 4. The supply's face (± posts, CV, CC, LIMIT) is drawn in both views; the zigzag,
  // the hot mark, the arrows, REF and the output voltage tag only in the CIRCUIT view; the bands only in COLOR BANDS.
  const c = view === 'circuit';
  const keyHere = [true, c, true, true, true, over && c, c && scene.arrows.length > 0, c, c, !c, !c, !c];

  const first =
    view === 'bands'
      ? `Color bands view: the ${valueText} resistor close up, bands ${scene.bands.words}: ${scene.bands.valueText} ${scene.bands.toleranceText}, so a good part measures ${scene.bands.minText} to ${scene.bands.maxText}.`
      : `Circuit view: a ${scene.supply.setText} bench supply drives a ${valueText} resistor rated ${ratingText}, with LIMIT ${limited ? scene.supply.limitText : 'OFF'}.`;
  const second = !s.ok
    ? 'The supply shows no reading.'
    : s.mode === 'off'
      ? `POWER is OFF: ${vTxt}, ${iTxt} and ${pTxt} at the resistor.`
      : `POWER is ON: ${modeTxt}, ${vTxt}, ${iTxt}, ${pTxt}, ${over ? 'OVER RATING' : 'inside its rating'}.`;
  const summary = `${first} ${second}`;

  return { states, bezel, summary, keyHere, scene };
}
