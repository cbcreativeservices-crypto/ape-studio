/**
 * Workspaces: SPL, exposure & the electrical chain — distance falloff,
 * level summing, exposure/dose, mic output & preamp gain, limiter thresholds.
 * Follows the wave.ts exemplar (owner spec 2026-07-29).
 */
import type { Workspace } from '../calcTypes';
import { AMP_GAIN_OUTSIDE_LIMIT, CALC_LIMITS, DBU_REF_V, LIMITER_MARGIN_OUTSIDE_LIMIT, MIC_SENS_FIELD, P_REF_PA, SPL_CEILING_WHY, SPL_FIELD_RANGE, SPL_FLOOR_WHY, SPL_OF_1_PA, fmt, fmtCount, fmtNotWhole, outsideLimit, overAirCeiling, snapWhole, underSplFloor } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);
const arr = (v: number | number[]) => (Array.isArray(v) ? v : [v]);

/** Energy-sum a list of dB levels: 10·log10(Σ 10^(Li/10)). */
const dbSum = (levels: number[]) =>
  10 * Math.log10(levels.reduce((acc, L) => acc + Math.pow(10, L / 10), 0));

/** Allowable exposure time in MINUTES for a criterion (Tc hours at Lc, ER exchange). */
const allowMin = (L: number, Lc: number, ER: number, TcH = 8) =>
  TcH * 60 * Math.pow(2, -(L - Lc) / ER);

/** OSHA 29 CFR 1910.95 dose thresholds: the PEL dose (Table G-16 / G-16a)
 *  counts only sound at 90 dBA or more; the hearing-conservation
 *  action-level dose (Appendix A) counts sound at 80 dBA or more. */
export const OSHA_PEL_THRESHOLD = 90;
export const OSHA_ACTION_THRESHOLD = 80;
/** OSHA daily dose in percent (90 dBA criterion, 5 dB exchange, 8 h), counting
 *  only the paired intervals at or above `threshold` dBA. */
export function oshaDose(levels: readonly number[], mins: readonly number[], threshold: number): number {
  const m = Math.min(levels.length, mins.length);
  let dose = 0;
  for (let i = 0; i < m; i++) if (levels[i]! >= threshold) dose += (mins[i]! / allowMin(levels[i]!, 90, 5)) * 100;
  return dose;
}

/** OSHA's continuous-noise ceiling: no exposure above 115 dBA is permitted. */
export const OSHA_CEILING_DBA = 115;
/** Where OSHA's Table G-16a ends. */
export const OSHA_TABLE_END_DBA = 130;
/**
 * HONEST ABOUT THE TABLE'S EDGES (owner ruling 2026-10-03: "yes, honesty is
 * preferred"). Intervals above 130 dBA are still COUNTED — by extending the
 * same 5 dB rule, which is what the formula does — but the result now says
 * so, and says that OSHA permits no continuous exposure above 115 dBA at all.
 * Only the paired intervals (the ones the dose counts) are looked at.
 */
export function oshaEdgeWarnings(levels: readonly number[], mins: readonly number[]): { label: string; text: string }[] {
  const m = Math.min(levels.length, mins.length);
  const paired = levels.slice(0, m);
  const out: { label: string; text: string }[] = [];
  if (paired.some((L) => L > OSHA_CEILING_DBA)) {
    out.push({
      label: 'ABOVE 115 dBA',
      text: 'A level here is above 115 dBA. OSHA allows no continuous exposure above 115 dBA, for any length of time — the result below is the formula’s answer, not a permitted exposure.',
    });
  }
  if (paired.some((L) => L > OSHA_TABLE_END_DBA)) {
    out.push({
      label: 'ABOVE 130 dBA',
      text: 'OSHA’s Table G-16a stops at 130 dBA. Levels above 130 dBA are counted here by extending the same 5 dB rule — OSHA publishes no figure for them.',
    });
  }
  return out;
}

/**
 * NIOSH Recommended Exposure Limit — DHHS (NIOSH) Publication No. 98-126
 * (1998), "Criteria for a Recommended Standard: Occupational Noise Exposure":
 * 85 dBA criterion, 3 dB exchange rate, 8 h, and the dose INTEGRATES ALL SOUND
 * FROM 80 TO 140 dBA. Until calc follow-up 2026-10-03 the NIOSH dose counted
 * intervals below 80 dBA too (40 dBA for 8 h added 0.1 %); the OSHA dose was
 * already exact to its thresholds (owner-approved 2026-10-02), so for
 * consistency the NIOSH dose now leaves out intervals below 80 dBA.
 */
export const NIOSH_THRESHOLD = 80;
/** NIOSH 98-126 permits no exposure above 140 dBA; its integration stops there. */
export const NIOSH_CEILING_DBA = 140;
/** NIOSH daily dose in percent, counting only the paired intervals ≥ 80 dBA. */
export function nioshDose(levels: readonly number[], mins: readonly number[]): number {
  const m = Math.min(levels.length, mins.length);
  let dose = 0;
  for (let i = 0; i < m; i++) if (levels[i]! >= NIOSH_THRESHOLD) dose += (mins[i]! / allowMin(levels[i]!, 85, 3)) * 100;
  return dose;
}
/** The OSHA >115/>130 honesty rule (owner 2026-10-03, "honesty is
 *  preferred") applied to NIOSH: above 140 dBA the interval is still COUNTED
 *  by extending the 3 dB rule, and the result says where the standard stops. */
export function nioshEdgeWarnings(levels: readonly number[], mins: readonly number[]): { label: string; text: string }[] {
  const m = Math.min(levels.length, mins.length);
  return levels.slice(0, m).some((L) => L > NIOSH_CEILING_DBA)
    ? [
        {
          label: 'ABOVE 140 dBA',
          text: 'A level here is above 140 dBA. NIOSH’s dose counts sound only from 80 to 140 dBA, and the NIOSH recommended exposure limit sets a ceiling: no exposure to continuous, varying, intermittent or impulsive noise should exceed 140 dBA. Levels above 140 dBA are counted here by extending the same 3 dB rule, so the result is the formula’s answer, not an allowed exposure.',
        },
      ]
    : [];
}

// 0 dBu reference voltage — the ONE shared √0.6 V (calc follow-up 2026-10-03:
// this was 0.775 here and 0.7746 in Mic Sensitivity).
const V_REF_DBU = DBU_REF_V;
/** Sound pressure in Pa from SPL — exact 20 µPa reference, never "94 dB = 1 Pa". */
const paFromSpl = (spl: number) => P_REF_PA * Math.pow(10, spl / 20);

/**
 * BELOW THE COUNTING THRESHOLD (calc accuracy audit, 2026-10-04). The single-
 * level allowable-time functions printed the formula's time for ANY level — 70
 * dBA "allowed 256 hours" under NIOSH, 75 dBA "allowed 128 hours" under OSHA —
 * while the dose functions beside them (rightly) count nothing below 80 dBA.
 * Below the threshold the criterion sets no limit at all; say that in words.
 * Between 80 and 90 dBA OSHA counts the time toward the action-level dose only.
 */
export function nioshNoLimit(L: number): string | null {
  return L < NIOSH_THRESHOLD
    ? `No limit: NIOSH counts no sound below 80 dBA toward the daily dose, so ${fmt(L)} dBA uses up none of the daily allowance, however long it lasts.`
    : null;
}
export function oshaNoLimit(L: number): string | null {
  return L < OSHA_ACTION_THRESHOLD
    ? `No limit: OSHA counts no sound below 80 dBA toward either of its two doses, the action-level dose or the permissible-exposure-limit (PEL) dose (29 CFR 1910.95), so ${fmt(L)} dBA uses up none of the daily allowance, however long it lasts.`
    : null;
}
export const OSHA_ACTION_ONLY_TEXT =
  'Between 80 and 90 dBA this time counts toward the hearing-conservation ACTION-LEVEL dose only. The permissible-exposure-limit (PEL) dose counts sound at 90 dBA or more, so this level alone never reaches the PEL.';

/**
 * A HOT MIC NEEDS A PAD, NOT NEGATIVE GAIN (R3-CA-02, wiring round 3; D53).
 * A 40 mV/Pa mic at 130 dB SPL is already above a +4 dBu target, and the
 * calculator printed a bare negative preamp gain. Most preamps cannot set
 * less than 0 dB of gain, so the answer is a pad — said in words.
 */
export function micNeedsPad(micDbu: number, target: number, headroom: number, spl: number): string | null {
  const required = target - micDbu;
  if (!(required < 0)) return null;
  return (
    `At ${fmt(spl)} dB SPL this mic already puts out about ${fmt(micDbu)} dBu, which is ${fmt(-required)} dB above your ` +
    `${fmt(target)} dBu target. That would take less than 0 dB of gain, and most preamps cannot go below 0 dB. ` +
    `Switch in a pad of about ${fmt(headroom - required)} dB on the mic or the preamp (that also keeps your ${fmt(headroom)} dB of headroom), ` +
    'or move the mic back from the source.'
  );
}
/** The target is reachable with gain, but leaving the headroom is not: a pad again. */
export function headroomNeedsPad(required: number, headroom: number): string | null {
  const rec = required - headroom;
  if (!(required >= 0 && rec < 0)) return null;
  return (
    `Leaving ${fmt(headroom)} dB of headroom would need the gain set ${fmt(-rec)} dB below 0 dB, and most preamps cannot go that low. ` +
    `Set the preamp to its lowest gain and add a pad of about ${fmt(-rec)} dB, or accept less headroom.`
  );
}

/** The limiter threshold trusts the amp's gain spec, which holds at one
 *  input-attenuator setting (R3-CA-03, wiring round 3). */
export const AMP_ATTENUATOR_NOTE =
  'This assumes the amp’s input knobs (attenuators) sit where its gain spec was measured, which on most amps is fully up. ' +
  'If they are turned down, the amp has less gain than the spec says, so measure the real gain again and redo the threshold.';

/** Leq when every paired duration is 0 min — an average over no time. */
/** D53 (audit R2, 2026-10-23): a level past the ceiling of air is refused in
 *  words, never printed (a card showed "1.000e8 dB SPL" and "196 dB SPL"). */
const pastCeiling = (db: number): string | null =>
  overAirCeiling(db) ? `${SPL_CEILING_WHY} Check the levels and distances you entered.` : null;
/** D53 (owner 2026-11-05, report item 3): a typed level under the SPL floor is
 *  refused in words. The ceiling of a typed level stays with SPL_FIELD_RANGE. */
const underFloor = (db: number): string | null =>
  underSplFloor(db) ? `${SPL_FLOOR_WHY} Check the level you entered.` : null;
/** A list of typed levels never meets a field range, so both ends are checked here. */
const levelListRefusal = (ls: number[]): string | null =>
  ls.some(overAirCeiling)
    ? `${SPL_CEILING_WHY} Check the levels you entered.`
    : ls.some(underSplFloor)
      ? `${SPL_FLOOR_WHY} Check the levels you entered.`
      : null;
/** Owner decision 2026-10-23 (item 7, D53): past 75 dB of gain there is no
 *  preamp setting to give — say what to do instead, print no number (a quiet
 *  source printed "GAIN TO HIT TARGET 102.7 dB"). */
export const PREAMP_MAX_GAIN_DB = 75;
export const PREAMP_GAIN_TOO_HIGH =
  'This needs more gain than most preamps have (about 75 dB at most). Move the mic closer, use a more sensitive (hotter) mic, or add an inline mic booster.';
/** Owner decision 2026-10-23 (item 7, D53): a processor output tops out
 *  around +20 to +28 dBu, so a limiter threshold above +24 dBu is out of reach
 *  (a 500,000,000 W rating printed "63.24 dBu", 1125 V). */
export const LIMITER_MAX_THRESHOLD_DBU = 24;
export const LIMITER_THRESHOLD_TOO_HIGH =
  'The processor cannot send that much — its output tops out around +20 to +28 dBu, so this threshold can never be reached. Set the limiter to the amp’s clip point instead.';
/** The mic's output can never reach the preamp's clip point. */
const MIC_NEVER_CLIPS =
  'This mic cannot put out enough to clip the preamp — no sound in air is loud enough (about 194 dB SPL is the limit). Watch the mic’s own max SPL instead.';
/** "1 level but 3 durations — only the first pair is counted" (singular at 1). */
const pairsMsg = (nl: number, nt: number, m: number) =>
  `You entered ${nl} level${nl === 1 ? '' : 's'} but ${nt} duration${nt === 1 ? '' : 's'} — only the first ${m === 1 ? 'pair is' : `${m} pairs are`} counted.`;

const LEQ_NO_TIME =
  'The durations add up to 0 minutes, so there is no time to average the levels over and no Leq to give. Enter how long each level lasted — at least one interval longer than 0 minutes.';

// ---------------------------------------------------------------------------
// 1 · SPL & Distance
// ---------------------------------------------------------------------------
const WS_SPL_DIST: Workspace = {
  id: 'spldist',
  name: 'SPL & Distance',
  tagline: 'Inverse square · line sources · custom falloff · required source level',
  section: 'spl',
  intro:
    'This workspace shows how level changes as you move toward or away from a source. Pick the falloff model, ' +
    'enter a known level at a known distance, and the calculator shows the level at the new distance — ' +
    'or, in reverse, how loud the source must be to hit a target.',
  whyItMatters:
    'Every coverage question — will the back row hear it, how loud is the front row, where do I ' +
    'measure — is a distance-falloff question. Knowing that a point source loses 6 dB per ' +
    'doubling (and a line source only ~3 dB) lets you work out the answer instead of guessing.',
  example:
    'A speaker measures 100 dB SPL at 2 m. At 16 m (three doublings) the point-source model ' +
    'predicts 100 − 20·log10(16/2) = 100 − 18.1 ≈ 81.9 dB SPL. An idealized line-source array ' +
    'over the same throw would lose only ~9 dB — half the falloff. That is why line ' +
    'arrays reach farther.',
  mistakes: [
    'Applying inverse-square indoors at distance — past critical distance the reverberant field takes over and level stops falling with the free-field law.',
    'Assuming doubling the distance halves the loudness — it drops the LEVEL 6 dB (point source), which is noticeably quieter but not "half" perceptually (≈ −10 dB is a halving of perceived loudness).',
    'Forgetting the reference distance: "the speaker does 100 dB" means nothing until you say at what distance it was measured.',
  ],
  warnings:
    'Free-field inverse-square is an idealization. Rooms, boundaries, source directivity, ' +
    'arrays, and limiting all change the falloff — in real venues it lands between the point and line ' +
    'models, and the level stops falling in the reverberant field. Treat these results as the classroom model, ' +
    'never as a venue prediction.',
  glossary: ['Sound Pressure Level', 'Decibel', 'Inverse Square Law', 'Free field', 'Critical distance'],
  fields: [
    { key: 'l1', name: 'KNOWN LEVEL L₁', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_FIELD_RANGE, placeholder: '100', help: 'The measured or specified level at the reference distance.' },
    { key: 'd1', name: 'REFERENCE DISTANCE d₁', quantity: 'length', meaning: 'length:path', placeholder: '1', help: 'The distance at which L₁ was measured (often 1 m on spec sheets).', positive: true, warn: { test: (x) => x <= 0, msg: 'Reference distance must be greater than zero.' } },
    { key: 'd2', name: 'NEW DISTANCE d₂', quantity: 'length', meaning: 'length:path', placeholder: '8', help: 'The distance where you want to know (or set) the level.', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
    { key: 'rate', name: 'FALLOFF PER DOUBLING', quantity: 'db', nonNegative: true, placeholder: '4.5', help: 'dB lost each time distance doubles: 6 = point source, 3 = ideal line source, real arrays land between.' },
    { key: 'lTarget', name: 'TARGET LEVEL AT d₂', quantity: 'spl', meaning: 'spl:target', signed: true, ...SPL_FIELD_RANGE, placeholder: '96', help: 'The level you want the listener at d₂ to receive.' },
  ],
  functions: [
    {
      key: 'point',
      name: 'SPL at a new distance — point source',
      inputs: ['l1', 'd1', 'd2'],
      formula: 'L₂ = L₁ − 20·log10(d₂/d₁)',
      plainFormula:
        'The new level equals the known level minus twenty times the base-ten log of the ratio of the two distances.',
      explain:
        'A free-field point source loses 6 dB every time the distance doubles. This predicts the level at a new distance from a known level at a known distance — the basis of every coverage question, from how well the back row hears to how loud the front row gets.',
      keySymbols: ['−', '·', 'log₁₀', '/', 'x₁'],
      note: 'Free-field point source: −6 dB per doubling of distance.',
      refuse: (v) => underFloor(n(v.l1)) ?? pastCeiling(n(v.l1) - 20 * Math.log10(n(v.d2) / n(v.d1))),
      compute: (v) => {
        const drop = 20 * Math.log10(n(v.d2) / n(v.d1));
        return [
          { label: 'LEVEL AT d₂', value: n(v.l1) - drop, quantity: 'spl', meaning: 'spl:level' },
          { label: 'CHANGE', value: -drop, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const r = n(v.d2) / n(v.d1);
        const drop = 20 * Math.log10(r);
        return [
          `Distance ratio d₂/d₁ = ${fmt(n(v.d2))} ÷ ${fmt(n(v.d1))} = ${fmt(r)}.`,
          `Point-source change = −20 × log10(${fmt(r)}) = ${fmt(-drop)} dB.`,
          `L₂ = ${fmt(n(v.l1))} + (${fmt(-drop)}) = ${fmt(n(v.l1) - drop)} dB SPL.`,
        ];
      },
    },
    {
      key: 'line',
      name: 'SPL at a new distance — idealized line source',
      inputs: ['l1', 'd1', 'd2'],
      formula: 'L₂ = L₁ − 10·log10(d₂/d₁)',
      plainFormula:
        'The new level equals the known level minus ten times the base-ten log of the ratio of the two distances.',
      explain:
        'An idealized (infinite) line source spreads cylindrically, so it loses only 3 dB per doubling of distance — half the falloff of a point source. Real line arrays only approximate this, and only in their near field; that slower falloff is why arrays throw farther.',
      keySymbols: ['−', '·', 'log₁₀', '/', 'x₁'],
      note: 'Idealized (infinite) line source: −3 dB per doubling. Real line arrays only approximate this, and only in their near field.',
      refuse: (v) => underFloor(n(v.l1)) ?? pastCeiling(n(v.l1) - 10 * Math.log10(n(v.d2) / n(v.d1))),
      compute: (v) => {
        const drop = 10 * Math.log10(n(v.d2) / n(v.d1));
        return [
          { label: 'LEVEL AT d₂ (idealized line source)', value: n(v.l1) - drop, quantity: 'spl', meaning: 'spl:level' },
          { label: 'CHANGE', value: -drop, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const r = n(v.d2) / n(v.d1);
        const drop = 10 * Math.log10(r);
        return [
          `Distance ratio = ${fmt(r)}; a line source spreads cylindrically, so level falls at 10·log10, not 20·log10.`,
          `L₂ = ${fmt(n(v.l1))} − 10 × log10(${fmt(r)}) = ${fmt(n(v.l1) - drop)} dB SPL — only ${fmt(drop)} dB lost vs ${fmt(2 * drop)} dB for a point source.`,
        ];
      },
    },
    {
      key: 'custom',
      name: 'SPL at a new distance — custom falloff rate',
      inputs: ['l1', 'd1', 'd2', 'rate'],
      formula: 'L₂ = L₁ − rate · log2(d₂/d₁)',
      plainFormula:
        'The new level equals the known level minus the per-doubling rate times the base-two log of the distance ratio (the number of doublings).',
      explain:
        'This uses a measured per-doubling falloff rate instead of the ideal 6 or 3 dB. Real arrays typically land between the two. The base-two log turns the distance ratio into a number of doublings, each costing the entered rate.',
      keySymbols: ['−', '·', '/', 'x₁'],
      note: 'Use a measured per-doubling rate — real arrays typically land between 3 and 6 dB per doubling.',
      refuse: (v) => underFloor(n(v.l1)) ?? pastCeiling(n(v.l1) - n(v.rate) * Math.log2(n(v.d2) / n(v.d1))),
      compute: (v) => {
        const drop = n(v.rate) * Math.log2(n(v.d2) / n(v.d1));
        return [
          { label: 'LEVEL AT d₂', value: n(v.l1) - drop, quantity: 'spl', meaning: 'spl:level' },
          { label: 'CHANGE', value: -drop, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const doublings = Math.log2(n(v.d2) / n(v.d1));
        const drop = n(v.rate) * doublings;
        return [
          `The number of distance doublings from ${fmt(n(v.d1))} m to ${fmt(n(v.d2))} m is ${fmt(doublings)}.`,
          `At ${fmt(n(v.rate))} dB per doubling: change = −${fmt(n(v.rate))} × ${fmt(doublings)} = ${fmt(-drop)} dB.`,
          `L₂ = ${fmt(n(v.l1))} + (${fmt(-drop)}) = ${fmt(n(v.l1) - drop)} dB SPL.`,
        ];
      },
    },
    {
      key: 'required',
      name: 'Required source SPL for a target (reverse)',
      inputs: ['lTarget', 'd1', 'd2'],
      formula: 'L₁ = L₂ + 20·log10(d₂/d₁)',
      plainFormula:
        'The required source level equals the target level plus twenty times the base-ten log of the distance ratio.',
      explain:
        'The reverse of the point-source law: how loud a source must be at the reference distance to deliver a target level farther away. It adds back the distance loss the source must overcome to reach the target, which gives you a first estimate when you plan a system.',
      keySymbols: ['·', 'log₁₀', '/', 'x₁'],
      note: 'Reverse of the point-source law: how loud the source must be at the reference distance to deliver the target level at d₂.',
      // A required level past the ceiling of air is no source at all (audit
      // R2, 2026-10-23): a 192 dB SPL target at 8 m asked for "210.1 dB SPL".
      refuse: (v) =>
        underFloor(n(v.lTarget)) ??
        (overAirCeiling(n(v.lTarget) + 20 * Math.log10(n(v.d2) / n(v.d1)))
          ? 'No source can do this — at d₁ it would need more than about 194 dB SPL, the loudest sound air can carry. Lower the target or move the listener closer.'
          : null),
      compute: (v) => {
        const gain = 20 * Math.log10(n(v.d2) / n(v.d1));
        return [
          { label: 'REQUIRED LEVEL AT d₁', value: n(v.lTarget) + gain, quantity: 'spl', meaning: 'spl:target' },
          { label: 'DISTANCE LOSS TO COVER', value: gain, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const gain = 20 * Math.log10(n(v.d2) / n(v.d1));
        return [
          `The point-source loss from ${fmt(n(v.d1))} m to ${fmt(n(v.d2))} m is 20 × log10(${fmt(n(v.d2) / n(v.d1))}) = ${fmt(gain)} dB.`,
          `To reach ${fmt(n(v.lTarget))} dB SPL at d₂, the source must produce ${fmt(n(v.lTarget))} + ${fmt(gain)} = ${fmt(n(v.lTarget) + gain)} dB SPL at d₁.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 2 · Adding Sound Sources
// ---------------------------------------------------------------------------
const WS_SPL_ADD: Workspace = {
  id: 'spladd',
  name: 'Adding Sound Sources',
  tagline: 'Energy summing · identical sources · sources for a target gain',
  section: 'spl',
  intro:
    'Decibels are logarithms, so levels never add arithmetically. This workspace converts ' +
    'levels back to energy ratios, sums the energy, and converts back — the right way ' +
    'to combine independent (uncorrelated) sources.',
  whyItMatters:
    'It answers everyday questions: how much louder are two sources than one, does a fourth source ' +
    'matter, and why did muting a quiet channel barely move the meter? Energy summing ' +
    'is also the backbone of exposure math and Leq.',
  example:
    'Two uncorrelated 95 dB SPL machines: 10·log10(10^9.5 + 10^9.5) = 95 + 10·log10(2) ' +
    '≈ 98 dB SPL — a 3 dB rise, not 190 dB. Add a third: ≈ 99.8 dB. Each new identical ' +
    'source buys less than the last.',
  mistakes: [
    'Adding decibels arithmetically — 95 + 95 = 190 is the classic mistake. Two equal uncorrelated sources give +3 dB, never a doubling of the numbers.',
    'Expecting two subs to give +6 dB everywhere. Coherent (in-phase, same-signal) coupling can reach +6 dB at some positions. Uncorrelated summing gives +3 dB, and partly correlated summing falls in between, while phase misalignment can give less or even cancel. This tool computes the uncorrelated (energy) sum.',
    'Removing a much quieter source and expecting an audible change — anything more than ~10 dB below the loudest contributes under half a dB to the total.',
  ],
  warnings:
    'These are UNCORRELATED (energy) sums — the right model for independent noise sources and ' +
    'crowd/machine noise. Identical signals from identical speakers can sum coherently ' +
    '(up to +6 dB for two) at positions where they arrive in phase, and cancel where they do ' +
    'not. Real multi-speaker systems live between the two models and vary by position.',
  glossary: ['Sound Pressure Level', 'Decibel', 'Incoherent Summation', 'Phase', 'Correlation'],
  fields: [
    { key: 'levels', name: 'SOURCE LEVELS', quantity: 'list', signed: true, placeholder: '95, 92, 88', help: 'The individual levels in dB SPL, comma-separated — one per source.' },
    { key: 'lvl', name: 'LEVEL OF ONE SOURCE', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_FIELD_RANGE, placeholder: '95', help: 'The level a single one of the identical sources produces at the listening position.' },
    { key: 'count', name: 'NUMBER OF SOURCES', quantity: 'number', nonNegative: true, integer: true, placeholder: '4', help: 'How many identical, uncorrelated sources are running.', warn: { test: (x) => x < 1, msg: 'Need at least one source.' } },
    { key: 'delta', name: 'TARGET INCREASE', quantity: 'db', nonNegative: true, placeholder: '6', help: 'How many dB louder than ONE source you want the combined total to be.' },
    { key: 'la', name: 'LOUDER SOURCE', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_FIELD_RANGE, placeholder: '95', help: 'Level of the first source at the listening position.' },
    { key: 'lb', name: 'QUIETER SOURCE', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_FIELD_RANGE, placeholder: '84', help: 'Level of the second source at the listening position.' },
  ],
  functions: [
    {
      key: 'combine',
      name: 'Combine any number of levels',
      inputs: ['levels'],
      formula: 'Ltot = 10·log10(Σ 10^(Lᵢ/10))',
      plainFormula:
        'The combined level equals ten times the base-ten log of the sum of each level converted to an energy ratio (ten raised to the level over ten).',
      explain:
        'Decibels are logarithms, so levels never add arithmetically. This converts each level back to an energy ratio, sums the energy, and converts back — the right way to combine independent (uncorrelated) sources. It shows how much the total sits above the loudest single source.',
      keySymbols: ['·', 'log₁₀', 'Σ', 'x²', 'x₁'],
      refuse: (v) => {
        const ls = arr(v.levels);
        return levelListRefusal(ls) ?? pastCeiling(dbSum(ls));
      },
      compute: (v) => {
        const ls = arr(v.levels);
        const tot = dbSum(ls);
        const loudest = Math.max(...ls);
        return [
          { label: 'COMBINED LEVEL', value: tot, quantity: 'spl', meaning: 'spl:level' },
          {
            label: 'INCREASE OVER LOUDEST',
            text: `The sum sits ${fmt(tot - loudest)} dB above the loudest single source (${fmt(loudest)} dB SPL).`,
          },
        ];
      },
      steps: (v) => {
        const ls = arr(v.levels);
        const energies = ls.map((L) => Math.pow(10, L / 10));
        const sum = energies.reduce((a, b) => a + b, 0);
        return [
          `Convert each level to an energy ratio: ${ls.map((L) => `10^(${fmt(L)}/10) = ${fmt(Math.pow(10, L / 10))}`).join('; ')}.`,
          `Add the energies, not the decibels: Σ = ${fmt(sum)}.`,
          `Back to decibels: Ltot = 10 × log10(${fmt(sum)}) = ${fmt(10 * Math.log10(sum))} dB SPL.`,
        ];
      },
      table: (v) => {
        const ls = arr(v.levels);
        const sum = ls.reduce((a, L) => a + Math.pow(10, L / 10), 0);
        return {
          title: 'Contribution of each source to the energy sum',
          cols: ['Source', 'Level (dB SPL)', 'Share of total'],
          rows: ls.map((L, i) => [
            `#${i + 1}`,
            fmt(L),
            `${fmt((Math.pow(10, L / 10) / sum) * 100, 3)}%`,
          ]),
        };
      },
    },
    {
      key: 'identical',
      name: 'N identical (uncorrelated) sources',
      inputs: ['lvl', 'count'],
      formula: 'Ltot = L + 10·log10(N)',
      plainFormula:
        'The combined level equals one source’s level plus ten times the base-ten log of the number of sources.',
      explain:
        'N identical, uncorrelated sources give N times the energy of one source, a gain of 10·log10(N) dB: two give +3 dB, four give +6 dB, ten give +10 dB. Each new identical source buys less than the last.',
      keySymbols: ['·', 'log₁₀'],
      refuse: (v) => underFloor(n(v.lvl)) ?? pastCeiling(n(v.lvl) + 10 * Math.log10(n(v.count))),
      compute: (v) => {
        const gain = 10 * Math.log10(n(v.count));
        return [
          { label: 'COMBINED LEVEL', value: n(v.lvl) + gain, quantity: 'spl', meaning: 'spl:level' },
          { label: 'GAIN OVER ONE SOURCE', value: gain, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const N = n(v.count);
        return [
          `The total energy is ${fmtCount(N)}× the energy of one source.`,
          `10 × log10(${fmtCount(N)}) = ${fmt(10 * Math.log10(N))} dB of gain.`,
          `Ltot = ${fmt(n(v.lvl))} + ${fmt(10 * Math.log10(N))} = ${fmt(n(v.lvl) + 10 * Math.log10(N))} dB SPL.`,
        ];
      },
    },
    {
      key: 'needed',
      name: 'Sources needed for a target increase (reverse)',
      inputs: ['delta'],
      formula: 'N = 10^(ΔdB/10)',
      plainFormula: 'The number of sources equals ten raised to the power of (the target increase in dB divided by ten).',
      explain:
        'The reverse: how many uncorrelated sources you need for a target increase over one source. Because doubling sources always buys just +3 dB, the price of each extra dB grows fast — a 6 dB gain needs four sources, 10 dB needs ten.',
      keySymbols: ['x²', 'Δ', '/'],
      note: 'Uncorrelated sum. Doubling sources always buys +3 dB — the price of each extra dB grows fast.',
      // An increase whose source count overflows (audit R2, 2026-10-23) got the
      // generic "check for zeros" error, which names the wrong cause.
      refuse: (v) =>
        Number.isFinite(Math.pow(10, n(v.delta) / 10))
          ? null
          : 'That gain would need more sources than could ever exist. Enter a smaller increase.',
      compute: (v) => {
        const N = Math.pow(10, n(v.delta) / 10);
        return [
          // Never a bare "1" for a multiple above 1 (audit R2, 2026-10-23).
          fmt(N) === String(Math.round(N)) && N !== Math.round(N)
            ? { label: 'EXACT SOURCE MULTIPLE', text: `${fmtNotWhole(N)}×` }
            : { label: 'EXACT SOURCE MULTIPLE', value: N, quantity: 'number', chainable: false },
          {
            label: 'PRACTICAL ANSWER',
            // "1 sources (next whole number above 1×)" at 0 dB, and "above 4×" for an
            // exact 4 (calc check A, 2026-10-03) — a whole multiple is not rounded up.
            text: `You need ${fmtCount(Math.ceil(snapWhole(N)))} source${Math.ceil(snapWhole(N)) === 1 ? '' : 's'} (the exact multiple is ${fmtNotWhole(N)}×) to gain at least ${fmt(n(v.delta))} dB over one source.`,
          },
        ];
      },
      steps: (v) => {
        const d = n(v.delta);
        const N = Math.pow(10, d / 10);
        return [
          `An increase of ${fmt(d)} dB is an energy ratio of 10^(${fmt(d)}/10) = ${fmtNotWhole(N)}×.`,
          `Identical sources each add the same energy, so you need ${fmtNotWhole(N)}× the sources. In whole sources, that is at least ${fmtCount(Math.ceil(snapWhole(N)))}.`,
        ];
      },
    },
    {
      key: 'dominance',
      name: 'Two sources — combined level & dominance check',
      inputs: ['la', 'lb'],
      formula: 'Ltot = 10·log10(10^(La/10) + 10^(Lb/10))',
      plainFormula:
        'The combined level equals ten times the base-ten log of the sum of the two sources’ energy ratios.',
      explain:
        'This adds the energy of two levels and checks which source dominates. When one source is about 10 dB or more below the other, it adds under half a dB — muting it barely moves the meter. Closer than that, both matter. That is why removing a quiet channel often barely changes the total level.',
      keySymbols: ['·', 'log₁₀', 'x²'],
      refuse: (v) => underFloor(Math.min(n(v.la), n(v.lb))) ?? pastCeiling(dbSum([n(v.la), n(v.lb)])),
      compute: (v) => {
        const la = n(v.la);
        const lb = n(v.lb);
        const tot = dbSum([la, lb]);
        const diff = Math.abs(la - lb);
        const verdict =
          tot - Math.max(la, lb) < 0.5
            ? `The quieter source is ${fmt(diff)} dB down — it adds only ${fmt(tot - Math.max(la, lb))} dB, which is under half a dB. The louder source dominates; muting the quiet one barely moves the meter.`
            : `The sources are ${fmt(diff)} dB apart, so both matter: the quieter one adds ${fmt(tot - Math.max(la, lb))} dB to the louder.`;
        return [
          { label: 'COMBINED LEVEL', value: tot, quantity: 'spl', meaning: 'spl:level' },
          { label: 'VERDICT', text: verdict },
        ];
      },
      steps: (v) => {
        const la = n(v.la);
        const lb = n(v.lb);
        const ea = Math.pow(10, la / 10);
        const eb = Math.pow(10, lb / 10);
        return [
          `Energy ratios: 10^(${fmt(la)}/10) = ${fmt(ea)} and 10^(${fmt(lb)}/10) = ${fmt(eb)}.`,
          `Sum = ${fmt(ea + eb)}; Ltot = 10 × log10(${fmt(ea + eb)}) = ${fmt(10 * Math.log10(ea + eb))} dB SPL.`,
          `The quieter source holds ${fmt((Math.min(ea, eb) / (ea + eb)) * 100, 3)}% of the total energy.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 3 · Exposure & Allowable Time
// ---------------------------------------------------------------------------
const WS_DOSE: Workspace = {
  id: 'dose',
  name: 'Exposure & Allowable Time',
  tagline: 'Allowable time · daily dose · Leq — criterion always shown',
  section: 'spl',
  intro:
    'This workspace shows how long a given level can run before it uses up the daily allowance under a published exposure criterion, and how ' +
    'a day of mixed levels adds up to a single dose. Every function names its criterion and ' +
    'exchange rate — the answer changes completely when they do.',
  whyItMatters:
    'Hearing damage is cumulative and causes no pain, so it goes unnoticed until it is permanent. The exchange-rate math ' +
    'is far from intuitive: under a 3 dB exchange rate, turning the level up just 3 dB HALVES the ' +
    'allowable time. Engineers who cannot do this math can damage their hearing without knowing it.',
  example:
    'A 4-hour show at 97 dBA under the NIOSH-style criterion (85 dBA, 3 dB exchange, 8 h): ' +
    'allowable time = 480 / 2^((97−85)/3) = 480 / 16 = 30 minutes. Four hours is 240 min, so ' +
    'dose = 240/30 = 800% — eight times the daily allowance from that one show.',
  mistakes: [
    'Averaging dB arithmetically over a day — (100 + 70)/2 is NOT 85 dBA of exposure. Leq is an energy average; loud intervals dominate it.',
    'Assuming one universal "safe" number exists — criteria differ by jurisdiction and purpose (85 vs 90 dBA criterion, 3 vs 5 dB exchange), and the same day scores wildly different doses under each.',
    'Ignoring the exchange rate: under a 3 dB exchange, +3 dB halves allowable time — 91 dBA allows 2 h, 94 dBA only 1 h.',
  ],
  warnings:
    'TEACHING calculations of published criterion formulas — NOT medical or legal advice, and ' +
    'not a compliance measurement. The criterion level and exchange rate are always displayed ' +
    'with every result. Peak/impulse limits (e.g. OSHA’s 140 dB peak for impulse or impact noise) are a separate constraint this ' +
    'workspace does not evaluate. Real protection depends on the jurisdiction’s rules, the ' +
    'measurement method (dosimetry position, A-weighting, slow response), and hearing ' +
    'conservation programs — for any real noise exposure, talk to a qualified professional.',
  glossary: ['Sound Pressure Level', 'Decibel', 'A weighting', 'Leq', 'Exposure/Dose', 'Exchange rate'],
  fields: [
    // dBA, not dB SPL (audit R2, 2026-10-23): the criterion is A-weighted.
    { key: 'lex', name: 'EXPOSURE LEVEL', quantity: 'spl', meaning: 'spl:level', unitIds: ['dba'], defaultUnit: 'dba', signed: true, ...SPL_FIELD_RANGE, placeholder: '94', help: 'The A-weighted level (dBA) the person is exposed to.' },
    { key: 'doseLevels', name: 'INTERVAL LEVELS', quantity: 'list', signed: true, placeholder: '85, 94, 100', help: 'A-weighted level (dBA) of each interval, comma-separated — paired by position with the durations below.' },
    { key: 'doseMins', name: 'INTERVAL DURATIONS', quantity: 'list', nonNegative: true, placeholder: '240, 90, 30', help: 'Duration of each interval in MINUTES, comma-separated — same order as the levels.' },
  ],
  functions: [
    {
      key: 'allowNiosh',
      name: 'Allowable time — NIOSH-style (85 dBA criterion, 3 dB exchange, 8 h)',
      inputs: ['lex'],
      formula: 'T = 480 min / 2^((L − 85)/3)',
      plainFormula:
        'The allowable time equals 480 minutes divided by two raised to the power of (the level minus 85, divided by three).',
      explain:
        'This shows how long a level can run before it uses up the daily allowance under the NIOSH-style criterion (85 dBA, 3 dB exchange, 8 hours). Every 3 dB above 85 halves the allowable time, which is why turning the level up “just a little” matters so much. A teaching calculation, not medical or legal advice.',
      keySymbols: ['/', 'x²', '−'],
      // Names the authorities (owner ruling 2026-10-23).
      note: 'Criterion 85 dBA · exchange rate 3 dB · reference duration 8 h. The NIOSH recommended exposure limit is 85 dBA for 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.',
      refuse: (v) => underFloor(n(v.lex)),
      compute: (v) => {
        const T = allowMin(n(v.lex), 85, 3);
        const none = nioshNoLimit(n(v.lex));
        if (none) {
          return [
            { label: 'ALLOWABLE TIME (85 dBA / 3 dB / 8 h)', text: none },
            { label: 'CRITERION', text: 'Computed under: 85 dBA criterion · 3 dB exchange rate · 8 h reference · sound from 80 to 140 dBA counted.' },
          ];
        }
        return [
          // Where NIOSH stops, said as OSHA's edges are (calc follow-up 2026-10-03).
          ...nioshEdgeWarnings([n(v.lex)], [1]),
          { label: 'ALLOWABLE TIME (85 dBA / 3 dB / 8 h)', value: T * 60, quantity: 'time', meaning: 'time:exposure', unit: 'min' },
          {
            label: 'CRITERION',
            text: 'Computed under: 85 dBA criterion · 3 dB exchange rate · 8 h reference. Every 3 dB above 85 halves the time.',
          },
        ];
      },
      steps: (v) => {
        const L = n(v.lex);
        const halvings = (L - 85) / 3;
        const none = nioshNoLimit(L);
        if (none) return [`${fmt(L)} dBA is below the 80 dBA level NIOSH starts counting at.`, none];
        return [
          `Level relative to the 85 dBA criterion: ${fmt(L)} − 85 = ${fmt(L - 85)} dB, which is ${fmt(halvings)} halving${Math.abs(halvings) === 1 ? '' : 's'} at the 3 dB exchange rate (a negative count means the time doubles that many times instead).`,
          `T = 480 min ÷ 2^${fmt(halvings)} = ${fmt(allowMin(L, 85, 3))} minutes.`,
        ];
      },
    },
    {
      key: 'allowOsha',
      name: 'Allowable time — OSHA-style (90 dBA criterion, 5 dB exchange, 8 h)',
      inputs: ['lex'],
      formula: 'T = 480 min / 2^((L − 90)/5)',
      plainFormula:
        'The allowable time equals 480 minutes divided by two raised to the power of (the level minus 90, divided by five).',
      explain:
        'This works out the daily time limit under the OSHA-style criterion (90 dBA, 5 dB exchange, 8 hours), where every 5 dB above 90 halves the time. It is more lenient than the 3 dB model at high levels, so the same day of sound gives a very different dose under each one. This is for teaching only, not for checking compliance.',
      keySymbols: ['/', 'x²', '−'],
      note: 'Criterion 90 dBA · exchange rate 5 dB · reference duration 8 h. Modeled on the US legal limit (OSHA); more lenient than the 3 dB model at high levels.',
      refuse: (v) => underFloor(n(v.lex)),
      compute: (v) => {
        const T = allowMin(n(v.lex), 90, 5);
        const none = oshaNoLimit(n(v.lex));
        if (none) {
          return [
            { label: 'ALLOWABLE TIME (90 dBA / 5 dB / 8 h)', text: none },
            { label: 'CRITERION', text: 'Computed under: 90 dBA criterion · 5 dB exchange rate · 8 h reference · sound from 80 dBA up counted (action level), from 90 dBA up (PEL, permissible exposure limit).' },
          ];
        }
        return [
          // The same honesty as the dose (owner ruling 2026-10-03): one level.
          ...oshaEdgeWarnings([n(v.lex)], [1]),
          { label: 'ALLOWABLE TIME (90 dBA / 5 dB / 8 h)', value: T * 60, quantity: 'time', meaning: 'time:exposure', unit: 'min' },
          ...(n(v.lex) < OSHA_PEL_THRESHOLD ? [{ label: 'WHICH DOSE', text: OSHA_ACTION_ONLY_TEXT }] : []),
          {
            label: 'CRITERION',
            text: 'Computed under: 90 dBA criterion · 5 dB exchange rate · 8 h reference. Every 5 dB above 90 halves the time.',
          },
        ];
      },
      steps: (v) => {
        const L = n(v.lex);
        const halvings = (L - 90) / 5;
        const none = oshaNoLimit(L);
        if (none) return [`${fmt(L)} dBA is below the 80 dBA level OSHA starts counting at.`, none];
        return [
          `Level relative to the 90 dBA criterion: ${fmt(L)} − 90 = ${fmt(L - 90)} dB, which is ${fmt(halvings)} halving${Math.abs(halvings) === 1 ? '' : 's'} at the 5 dB exchange rate (a negative count means the time doubles that many times instead).`,
          `T = 480 min ÷ 2^${fmt(halvings)} = ${fmt(allowMin(L, 90, 5))} minutes.`,
          ...(L < OSHA_PEL_THRESHOLD ? [OSHA_ACTION_ONLY_TEXT] : []),
        ];
      },
    },
    {
      key: 'doseNiosh',
      name: 'Daily dose from intervals — NIOSH-style (85 dBA, 3 dB exchange)',
      inputs: ['doseLevels', 'doseMins'],
      formula: 'dose% = Σ (tᵢ / Tᵢ) × 100 over Lᵢ ≥ 80 dBA; Tᵢ = 480 / 2^((Lᵢ−85)/3)',
      plainFormula:
        'The daily dose in percent is the sum, over the intervals at 80 dBA or more, of each duration divided by its allowable time, times 100; each allowable time is 480 divided by two raised to the power of (the interval level minus 85, divided by three).',
      explain:
        'This adds up a day of mixed levels to give a single dose under the NIOSH criterion (DHHS/NIOSH 98-126). Each interval spends a share of the daily allowance — its duration over the time allowed at that level — and 100% is the full day’s allowance. NIOSH counts sound from 80 to 140 dBA, so intervals below 80 dBA add nothing. Loud intervals dominate.',
      keySymbols: ['Σ', '/', '×', 'x²', '−', 'x₁'],
      note: 'Intervals pair by position: first level with first duration. Intervals below 80 dBA are not counted (NIOSH integrates 80–140 dBA). 100% = the full daily allowance under this criterion.',
      refuse: (v) => levelListRefusal(arr(v.doseLevels)),
      compute: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const dose = nioshDose(ls, ts);
        return [
          // Mismatched lists used to truncate SILENTLY (QA night 2026-09-01)
          // — safety-adjacent, so the drop is now announced. Copy flagged.
          ...(ls.length !== ts.length
            ? [
                {
                  label: 'CHECK INPUTS',
                  text: pairsMsg(ls.length, ts.length, m),
                },
              ]
            : []),
          ...nioshEdgeWarnings(ls, ts),
          { label: 'DAILY DOSE (85 dBA / 3 dB)', value: dose, quantity: 'percent', chainable: false },
          {
            label: 'READING',
            text:
              dose > 100
                ? `${fmt(dose)}% — this day exceeds the full allowance under the 85 dBA / 3 dB criterion by ${fmt(dose - 100)} points.`
                : `${fmt(dose)}% of the daily allowance under the 85 dBA / 3 dB criterion is used.`,
          },
        ];
      },
      steps: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const parts: string[] = [];
        for (let i = 0; i < m; i++) {
          const T = allowMin(ls[i]!, 85, 3);
          parts.push(
            ls[i]! < NIOSH_THRESHOLD
              ? `${fmt(ts[i]!)} min at ${fmt(ls[i]!)} dBA → below 80 dBA, not counted`
              : `${fmt(ts[i]!)} min at ${fmt(ls[i]!)} dBA (allowed ${fmt(T)} min) → ${fmt((ts[i]! / T) * 100)}%`,
          );
        }
        return [
          `Each interval spends a share of the allowance: ${parts.join('; ')}.`,
          `Total dose = ${fmt(nioshDose(ls, ts))}% (intervals at 80 dBA or more) under the 85 dBA criterion, 3 dB exchange, 8 h reference.`,
        ];
      },
      table: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const rows: string[][] = [];
        for (let i = 0; i < m; i++) {
          const T = allowMin(ls[i]!, 85, 3);
          rows.push([
            `#${i + 1}`,
            `${fmt(ls[i]!)} dBA`,
            `${fmt(ts[i]!)} min`,
            `${fmt(T)} min`,
            ls[i]! >= NIOSH_THRESHOLD ? `${fmt((ts[i]! / T) * 100)}%` : 'not counted',
          ]);
        }
        return {
          title: 'Intervals under the 85 dBA / 3 dB criterion',
          cols: ['Interval', 'Level', 'Duration', 'Allowable', 'Dose share (≥ 80)'],
          rows,
        };
      },
    },
    {
      key: 'doseOsha',
      name: 'Daily dose from intervals — OSHA (90 dBA PEL · 80 dBA action level, 5 dB exchange)',
      inputs: ['doseLevels', 'doseMins'],
      formula: 'dose% = Σ (tᵢ / Tᵢ) × 100 over Lᵢ ≥ threshold; Tᵢ = 480 / 2^((Lᵢ−90)/5); PEL threshold 90 dBA, action-level threshold 80 dBA',
      plainFormula:
        'The daily dose in percent is the sum, over the intervals at or above the threshold, of each duration divided by its allowable time, times 100; each allowable time is 480 divided by two raised to the power of (the interval level minus 90, divided by five). The permissible-limit dose counts only intervals at 90 dBA or more; the action-level dose counts every interval at 80 dBA or more.',
      explain:
        'The same day scored under OSHA 29 CFR 1910.95 (90 dBA criterion, 5 dB exchange). OSHA scores it TWICE with different floors: the permissible exposure limit (PEL, Table G-16) counts only sound at 90 dBA or more, and the hearing-conservation action level (Appendix A) counts everything from 80 dBA up. 100% PEL dose is the legal limit; 50% action-level dose (an 85 dBA 8-hour average) is where a hearing conservation program is required. Comparing with the NIOSH result shows how much the criterion choice changes the answer.',
      keySymbols: ['Σ', '/', '×', 'x²', '−', 'x₁'],
      note: 'Thresholds: the PEL dose leaves out intervals below 90 dBA; the action-level dose leaves out intervals below 80 dBA. 90 dBA for 8 h = 100% on both; 85 dBA for 8 h = 0% PEL, 50% action level.',
      refuse: (v) => levelListRefusal(arr(v.doseLevels)),
      compute: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const pel = oshaDose(ls, ts, OSHA_PEL_THRESHOLD);
        const action = oshaDose(ls, ts, OSHA_ACTION_THRESHOLD);
        return [
          ...(ls.length !== ts.length
            ? [
                {
                  label: 'CHECK INPUTS',
                  text: pairsMsg(ls.length, ts.length, m),
                },
              ]
            : []),
          ...oshaEdgeWarnings(ls, ts),
          { label: 'PEL DOSE (≥ 90 dBA / 5 dB)', value: pel, quantity: 'percent', chainable: false },
          { label: 'ACTION-LEVEL DOSE (≥ 80 dBA / 5 dB)', value: action, quantity: 'percent', chainable: false },
          {
            label: 'READING',
            text:
              (pel > 100
                ? `PEL dose ${fmt(pel)}% — this day exceeds the OSHA permissible exposure limit (sound at 90 dBA or more counted).`
                : `PEL dose: ${fmt(pel)}% of the OSHA permissible exposure limit is used (sound at 90 dBA or more counted).`) +
              ' ' +
              (action >= 50
                ? `Action-level dose ${fmt(action)}% — at or above 50%, the hearing-conservation action level (sound at 80 dBA or more counted).`
                : `Action-level dose ${fmt(action)}% — below the 50% hearing-conservation action level (sound at 80 dBA or more counted).`),
          },
        ];
      },
      steps: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const parts: string[] = [];
        for (let i = 0; i < m; i++) {
          const T = allowMin(ls[i]!, 90, 5);
          const share = (ts[i]! / T) * 100;
          parts.push(
            ls[i]! < OSHA_ACTION_THRESHOLD
              ? `${fmt(ts[i]!)} min at ${fmt(ls[i]!)} dBA → below 80 dBA, not counted in either dose`
              : ls[i]! < OSHA_PEL_THRESHOLD
                ? `${fmt(ts[i]!)} min at ${fmt(ls[i]!)} dBA (allowed ${fmt(T)} min) → ${fmt(share)}% action level only (below 90 dBA, not counted in the PEL dose)`
                : `${fmt(ts[i]!)} min at ${fmt(ls[i]!)} dBA (allowed ${fmt(T)} min) → ${fmt(share)}% in both doses`,
          );
        }
        return [
          `Each interval spends a share of the allowance: ${parts.join('; ')}.`,
          `PEL dose = ${fmt(oshaDose(ls, ts, OSHA_PEL_THRESHOLD))}% (intervals at 90 dBA or more), 90 dBA criterion, 5 dB exchange, 8 h reference.`,
          `Action-level dose = ${fmt(oshaDose(ls, ts, OSHA_ACTION_THRESHOLD))}% (intervals at 80 dBA or more), same criterion.`,
        ];
      },
      table: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        const rows: string[][] = [];
        for (let i = 0; i < m; i++) {
          const T = allowMin(ls[i]!, 90, 5);
          const share = `${fmt((ts[i]! / T) * 100)}%`;
          rows.push([
            `#${i + 1}`,
            `${fmt(ls[i]!)} dBA`,
            `${fmt(ts[i]!)} min`,
            `${fmt(T)} min`,
            ls[i]! >= OSHA_PEL_THRESHOLD ? share : 'not counted',
            ls[i]! >= OSHA_ACTION_THRESHOLD ? share : 'not counted',
          ]);
        }
        return {
          title: 'Intervals under the 90 dBA / 5 dB criterion',
          cols: ['Interval', 'Level', 'Duration', 'Allowable', 'PEL share (≥ 90)', 'Action share (≥ 80)'],
          rows,
        };
      },
    },
    {
      key: 'leq',
      name: 'Leq (energy average) from intervals',
      inputs: ['doseLevels', 'doseMins'],
      formula: 'Leq = 10·log10(Σ tᵢ·10^(Lᵢ/10) / Σ tᵢ)',
      plainFormula:
        'The equivalent level equals ten times the base-ten log of the time-weighted sum of the interval energies divided by the total time, with the division done before taking the log.',
      explain:
        'Leq is the single steady level that carries the same total energy as the varying intervals. It weights each interval’s energy by its duration, so the loudest intervals dominate the average. It uses no criterion level or exchange rate. A plain average of the dB numbers can come out much too low.',
      keySymbols: ['·', 'log₁₀', 'Σ', 'x²', '/', 'x₁'],
      note: 'The single steady level that carries the same total energy as the varying intervals. It uses no criterion level or exchange rate.',
      refuse: (v) => levelListRefusal(arr(v.doseLevels)),
      compute: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        let e = 0;
        let tt = 0;
        for (let i = 0; i < m; i++) {
          e += ts[i]! * Math.pow(10, ls[i]! / 10);
          tt += ts[i]!;
        }
        // No time, no average (calc check A, 2026-10-03): durations that add to
        // 0 min made Leq 0 ÷ 0, shown as a bare "—" beside "TOTAL DURATION 0 min".
        const check =
          ls.length !== ts.length
            ? [
                {
                  label: 'CHECK INPUTS',
                  text: pairsMsg(ls.length, ts.length, m),
                },
              ]
            : [];
        if (!(tt > 0)) return [...check, { label: 'NO TIME TO AVERAGE', text: LEQ_NO_TIME, refusal: true }];
        return [
          ...check,
          { label: 'Leq OVER THE INTERVALS', value: 10 * Math.log10(e / tt), quantity: 'spl', meaning: 'spl:level', unit: 'dba' },
          { label: 'TOTAL DURATION', value: tt * 60, quantity: 'time', unit: 'min', chainable: false },
        ];
      },
      steps: (v) => {
        const ls = arr(v.doseLevels);
        const ts = arr(v.doseMins);
        const m = Math.min(ls.length, ts.length);
        let e = 0;
        let tt = 0;
        for (let i = 0; i < m; i++) {
          e += ts[i]! * Math.pow(10, ls[i]! / 10);
          tt += ts[i]!;
        }
        if (!(tt > 0)) return [LEQ_NO_TIME];
        return [
          `Weight each interval’s energy by its time: Σ tᵢ·10^(Lᵢ/10) = ${fmt(e)} over ${fmt(tt)} min total.`,
          `Leq = 10 × log10(${fmt(e)} ÷ ${fmt(tt)}) = ${fmt(10 * Math.log10(e / tt))} dB — note how the loudest intervals dominate the average.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 4 · Mic Output & Preamp Gain
// ---------------------------------------------------------------------------
const WS_MIC_GAIN: Workspace = {
  id: 'micgain',
  name: 'Mic Output & Preamp Gain',
  tagline: 'Sensitivity → voltage → dBu → gain: the whole input chain',
  section: 'mics',
  intro:
    'Follow the signal from sound pressure at the capsule, to volts on the wire, to gain on the preamp. Enter the ' +
    'spec-sheet sensitivity and the source level, and the lab works through the whole chain — the ' +
    'foundation of gain staging.',
  whyItMatters:
    'Gain structure starts here: a dynamic mic on a quiet source can need 60+ dB while a ' +
    'condenser on a drum needs 10. Knowing the mic’s actual output voltage tells you how much ' +
    'gain to expect, when a pad is needed, and when a preamp will clip before the converter does.',
  example:
    'A 2 mV/Pa dynamic mic on a 94 dB SPL source: 94 dB SPL is ≈ 1 Pa (1.0024 Pa), so it outputs ' +
    '≈ 2.005 mV. As a level, that is 20·log10(0.002005/0.7746) ≈ −51.7 dBu. Reaching +4 dBu line level needs ≈ 56 dB of ' +
    'gain — right in the range where quality preamps earn their keep.',
  mistakes: [
    'Comparing condenser and dynamic "gain needs" without sensitivity — a 20 mV/Pa condenser starts 20 dB hotter than a 2 mV/Pa dynamic on the same source.',
    'Forgetting that louder sources need LESS gain: +10 dB SPL at the capsule is +10 dB at the mic output, so the preamp needs 10 dB less.',
    'Chasing meters to 0 dBFS — a healthy tracking level leaves headroom; the "required gain" here targets a working level, not the clip point.',
  ],
  warnings:
    'IEC 60268-4 governs formal microphone measurement; published sensitivity varies with the ' +
    'measurement method (open-circuit vs loaded) and carries a ± dB tolerance, and real output depends on the ' +
    'load impedance. This workspace models the spec-sheet number at 1 Pa (≈ 94 dB SPL; more precisely 93.98 dB SPL).',
  glossary: ['Sensitivity', 'Sound Pressure Level', 'Decibel', 'Gain Staging', 'Headroom', 'Preamplifier'],
  fields: [
    { key: 'sens', name: 'MIC SENSITIVITY (mV/Pa)', quantity: 'number', meaning: 'number:mic-sens', nonNegative: true, ...MIC_SENS_FIELD('MIC SENSITIVITY (mV/Pa)'), placeholder: '2', help: 'Millivolts out per pascal (1 Pa ≈ 94 dB SPL). Most dynamics ≈ 1–3 mV/Pa; most condensers ≈ 5–40 mV/Pa. If your spec sheet gives dBV/Pa instead, convert it first in the Mic Sensitivity Converter.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sensitivity must be greater than zero.' } },
    { key: 'spl', name: 'SOURCE SPL AT THE MIC', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_FIELD_RANGE, placeholder: '94', help: 'The sound pressure level arriving at the capsule.' },
    { key: 'target', name: 'TARGET LEVEL', quantity: 'db', signed: true, placeholder: '4', help: 'The output level you want after the preamp, in dBu (+4 dBu = pro line level).' },
    // nonNegative (full-app run 2, 2026-10-01): a −12 dB "headroom" ADDED 12 dB
    // to the recommended gain — peaks then clipped 12 dB past the target.
    { key: 'headroom', name: 'HEADROOM', quantity: 'db', nonNegative: true, placeholder: '12', help: 'Safety margin left below the target for peaks — subtracted from the required gain.' },
    { key: 'maxIn', name: 'PREAMP MAX INPUT', quantity: 'db', signed: true, placeholder: '10', help: 'The preamp input clip point in dBu (from its spec sheet).' },
  ],
  functions: [
    {
      key: 'micout',
      name: 'Mic output voltage from SPL',
      inputs: ['sens', 'spl'],
      formula: 'p = 20µPa · 10^(SPL/20); V = sensitivity/1000 × p',
      plainFormula:
        'The pressure equals 20 micropascals times ten raised to the SPL over twenty, in pascals; the voltage equals the sensitivity over 1000 times that pressure.',
      explain:
        'This turns sound pressure at the capsule into volts on the wire. The SPL sets the pressure (against the 20 µPa reference), and the mic’s sensitivity in millivolts per pascal, quoted at 1 pascal (about 94 dB SPL), sets the output voltage, also shown in dBV and dBu.',
      keySymbols: ['x²', 'µ', '/', '×'],
      note: '1 pascal is ≈ 94 dB SPL (more precisely 93.98 dB; 94 dB SPL is 1.0024 Pa) — the reference level behind every sensitivity spec.',
      refuse: (v) => underFloor(n(v.spl)),
      compute: (v) => {
        const p = paFromSpl(n(v.spl));
        const volts = (n(v.sens) / 1000) * p;
        return [
          { label: 'OUTPUT VOLTAGE', value: volts, quantity: 'voltage', meaning: 'voltage:rms', unit: 'mv' },
          { label: 'OUTPUT LEVEL (dBV)', value: 20 * Math.log10(volts), quantity: 'db', chainable: false },
          { label: 'OUTPUT LEVEL (dBu)', value: 20 * Math.log10(volts / V_REF_DBU), quantity: 'db', meaning: 'db:level' },
        ];
      },
      steps: (v) => {
        const p = paFromSpl(n(v.spl));
        const volts = (n(v.sens) / 1000) * p;
        return [
          `Pressure: p = 20 µPa × 10^(${fmt(n(v.spl))}/20) = ${fmt(p)} Pa.`,
          `Voltage: ${fmt(n(v.sens))} mV/Pa × ${fmt(p)} Pa = ${fmt(volts * 1000)} mV.`,
          `As levels: dBV = 20 × log10(${fmt(volts)}) = ${fmt(20 * Math.log10(volts))}; dBu = 20 × log10(${fmt(volts)}/0.7746) = ${fmt(20 * Math.log10(volts / V_REF_DBU))}.`,
        ];
      },
    },
    {
      key: 'gain',
      name: 'Required preamp gain to a target level',
      inputs: ['sens', 'spl', 'target', 'headroom'],
      formula: 'gain = target dBu − mic dBu',
      plainFormula: 'The required gain equals the target output level in dBu minus the mic’s output level in dBu.',
      explain:
        'How much preamp gain a mic needs to reach a working level. Since the mic’s output tracks SPL dB-for-dB, a quiet source needs more gain and a loud one less. The suggested setting subtracts your headroom so peaks have somewhere to go.',
      keySymbols: ['−'],
      note: 'The suggested setting subtracts your headroom so peaks above the entered SPL have somewhere to go.',
      refuse: (v) => {
        const low = underFloor(n(v.spl));
        if (low) return low;
        const micDbu = 20 * Math.log10(((n(v.sens) / 1000) * paFromSpl(n(v.spl))) / V_REF_DBU);
        // The SETTING the learner dials in (the gain less the headroom) is what
        // must fit the preamp — calc audit R2 K07 (owner GO 2026-11-27): a
        // 64.8 dB setting was refused because the gain to target was 76.8 dB.
        return n(v.target) - micDbu - n(v.headroom) > PREAMP_MAX_GAIN_DB ? PREAMP_GAIN_TOO_HIGH : null;
      },
      compute: (v) => {
        const p = paFromSpl(n(v.spl));
        const micDbu = 20 * Math.log10(((n(v.sens) / 1000) * p) / V_REF_DBU);
        const required = n(v.target) - micDbu;
        // Below 0 dB of gain there is no preamp setting: a pad, in words (R3-CA-02).
        const pad = micNeedsPad(micDbu, n(v.target), n(v.headroom), n(v.spl));
        if (pad) return [{ label: 'NEEDS A PAD, NOT GAIN', text: pad, refusal: true }];
        const padForHeadroom = headroomNeedsPad(required, n(v.headroom));
        return [
          { label: 'GAIN TO HIT TARGET (dB)', value: required, quantity: 'db', meaning: 'db:gain' },
          padForHeadroom
            ? { label: `SUGGESTED GAIN LEAVING ${fmt(n(v.headroom))} dB HEADROOM`, text: padForHeadroom }
            : { label: `SUGGESTED GAIN LEAVING ${fmt(n(v.headroom))} dB HEADROOM`, value: required - n(v.headroom), quantity: 'db', meaning: 'db:gain' },
          {
            label: 'EXPECTED LEVELS',
            text: `Mic output ≈ ${fmt(micDbu)} dBu. At the suggested gain the average lands at ${fmt(n(v.target) - n(v.headroom))} dBu; peaks ${fmt(n(v.headroom))} dB above the entered SPL just reach the ${fmt(n(v.target))} dBu target.`,
          },
        ];
      },
      steps: (v) => {
        const p = paFromSpl(n(v.spl));
        const micDbu = 20 * Math.log10(((n(v.sens) / 1000) * p) / V_REF_DBU);
        const required = n(v.target) - micDbu;
        const pad = micNeedsPad(micDbu, n(v.target), n(v.headroom), n(v.spl));
        if (pad) return [pad];
        const padForHeadroom = headroomNeedsPad(required, n(v.headroom));
        return [
          `Mic output at ${fmt(n(v.spl))} dB SPL: ${fmt(n(v.sens))} mV/Pa → ${fmt(micDbu)} dBu (see “Mic output voltage from SPL” for the math).`,
          `Gain = target − mic level = ${fmt(n(v.target))} − (${fmt(micDbu)}) = ${fmt(required)} dB.`,
          padForHeadroom ?? `Leaving ${fmt(n(v.headroom))} dB for peaks: set ≈ ${fmt(required - n(v.headroom))} dB.`,
        ];
      },
    },
    {
      key: 'maxspl',
      name: 'Max SPL before the preamp input clips (reverse)',
      inputs: ['sens', 'maxIn'],
      formula: 'SPLmax = 93.98 + max input dBu − mic dBu@1 Pa',
      plainFormula:
        'The maximum SPL equals 93.98 (the SPL of exactly 1 pascal) plus the preamp’s input clip level in dBu, minus the mic’s output level at 1 pascal.',
      explain:
        'This is the SPL where the mic’s own output reaches the preamp’s input clip point at minimum gain. Engage a pad before the sound gets this loud. With more gain dialed in, the preamp clips sooner. Because the output tracks SPL dB-for-dB, a hotter mic clips the preamp at a lower SPL. The mic also has its own max-SPL limit to respect.',
      keySymbols: ['−'],
      note: 'This is the SPL where the MIC OUTPUT alone reaches the preamp’s input clip point. Engage a pad before the sound gets this loud, and remember that the mic has its own max-SPL limit too.',
      compute: (v) => {
        // The sensitivity is the output at 1 Pa, which is 93.98 dB SPL — not
        // 94 (calc follow-up 2026-10-03: the 0.02 dB was dropped).
        const sensDbu = 20 * Math.log10(n(v.sens) / 1000 / V_REF_DBU);
        const clip = SPL_OF_1_PA + n(v.maxIn) - sensDbu;
        // Past the ceiling of air the answer is words (audit R2, 2026-10-23):
        // a 2e-6 mV/Pa mic printed a clip point of "275.7 dB SPL".
        if (overAirCeiling(clip)) {
          return [
            { label: 'SPL AT PREAMP INPUT CLIP', text: MIC_NEVER_CLIPS },
            { label: 'MIC LEVEL IN dBu AT 1 Pa (≈ 94 dB SPL)', value: sensDbu, quantity: 'db', chainable: false },
          ];
        }
        return [
          { label: 'SPL AT PREAMP INPUT CLIP', value: clip, quantity: 'spl' },
          { label: 'MIC LEVEL IN dBu AT 1 Pa (≈ 94 dB SPL)', value: sensDbu, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const sensDbu = 20 * Math.log10(n(v.sens) / 1000 / V_REF_DBU);
        if (overAirCeiling(SPL_OF_1_PA + n(v.maxIn) - sensDbu)) {
          return [`At 1 Pa (${fmt(SPL_OF_1_PA)} dB SPL) this mic outputs ${fmt(n(v.sens))} mV = ${fmt(sensDbu)} dBu.`, MIC_NEVER_CLIPS];
        }
        return [
          `At 1 Pa (${fmt(SPL_OF_1_PA)} dB SPL) this mic outputs ${fmt(n(v.sens))} mV = ${fmt(sensDbu)} dBu.`,
          `Mic output tracks SPL dB-for-dB, so it reaches the ${fmt(n(v.maxIn))} dBu clip point at ${fmt(SPL_OF_1_PA)} + ${fmt(n(v.maxIn))} − (${fmt(sensDbu)}) = ${fmt(SPL_OF_1_PA + n(v.maxIn) - sensDbu)} dB SPL.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 5 · Limiter Threshold
// ---------------------------------------------------------------------------
const WS_LIMITER: Workspace = {
  id: 'limiter',
  name: 'Limiter Threshold',
  tagline: 'Speaker rating → max voltage → processor threshold',
  section: 'speakers',
  intro:
    'Work backward from a speaker’s power rating to the voltage it can take, and from ' +
    'there — through the amplifier’s gain — to the threshold to set on the processor that ' +
    'feeds the amplifier.',
  whyItMatters:
    'A limiter threshold worked out from the speaker’s rating helps protect the drivers even when the show is at its loudest. The ' +
    'same processor threshold means a different speaker voltage on every amp, because the amp’s ' +
    'voltage gain sits between them. Leave that gain out of the math, and the limiter gives no real protection.',
  example:
    'A 500 W / 8 Ω speaker: Vmax = √(500 × 8) ≈ 63.2 V ≈ 38.2 dBu at the speaker. Through an ' +
    'amp with 32 dB of voltage gain, the speaker’s rated level sits at 38.2 − 32 = 6.2 dBu at the processor; with a ' +
    '3 dB safety margin the RMS threshold starts at ≈ +3.2 dBu.',
  mistakes: [
    'Setting one limiter for both thermal and excursion protection — they need different time constants (slow RMS vs fast peak) and often different frequency ranges.',
    'Using the program (or peak) rating as if it were continuous — program is typically rated 3 dB above continuous, peak 6 dB; a threshold from the wrong rating overdrives the voice coil by that much.',
    'Forgetting amplifier gain when moving a processor between amps — a threshold computed for a 32 dB amp is 6 dB too hot on a 38 dB amp.',
  ],
  warnings:
    'This is a STARTING POINT for RMS (average) protection, not a tuned limiter. Thermal and excursion ' +
    'protection need different time constants — and excursion often needs frequency-dependent ' +
    'limiting that the single threshold here cannot provide. Speaker rating types (AES, continuous, ' +
    'program, peak) are NOT interchangeable: the math trusts that the wattage you entered is a ' +
    'CONTINUOUS/RMS-style rating, and that’s your responsibility to verify. Note your ' +
    'processor’s reference level convention (dBu vs dBFS and its analog reference) before ' +
    'dialing in the result.',
  glossary: ['Limiter', 'Headroom', 'Gain Staging', 'Power', 'Impedance', 'Decibel'],
  fields: [
    { key: 'pwr', name: 'SPEAKER CONTINUOUS RATING', quantity: 'power', placeholder: '500', help: 'The CONTINUOUS (RMS/AES-style) power rating — not program, not peak.', positive: true, warn: { test: (x) => x <= 0, msg: 'Power rating must be greater than zero.' } },
    { key: 'z', name: 'NOMINAL IMPEDANCE', quantity: 'impedance', placeholder: '8', help: 'The speaker’s nominal impedance; real impedance varies with frequency.', positive: true, warn: { test: (x) => x <= 0, msg: 'Impedance must be greater than zero.' } },
    // nonNegative (full-app run 2, 2026-10-01): the gain is SUBTRACTED, so a
    // typed −32 set the threshold 64 dB ABOVE the safe one. No power amp has
    // negative voltage gain.
    { key: 'ampGain', name: 'AMPLIFIER VOLTAGE GAIN', quantity: 'db', nonNegative: true, placeholder: '32', help: 'The amp’s voltage gain in dB (spec sheet; 26–44 dB typical).' },
    // nonNegative (full-app run 1, 2026-10-01): the margin is SUBTRACTED, so a
    // typed −3 ("3 dB below") set the threshold 3 dB ABOVE the rating and the
    // result read "keeps continuous voltage -3 dB below the rating".
    { key: 'margin', name: 'SAFETY MARGIN', quantity: 'db', nonNegative: true, placeholder: '3', help: 'Extra dB below the level that puts the speaker’s rated voltage on its terminals — protection in case the power rating is too generous or the impedance dips.' },
  ],
  functions: [
    {
      key: 'maxv',
      name: 'Max continuous speaker voltage',
      inputs: ['pwr', 'z'],
      formula: 'V = √(P · Z)',
      plainFormula: 'The maximum voltage equals the square root of the power times the impedance.',
      explain:
        'This works back from a speaker’s continuous power rating to the RMS voltage that dissipates that power in its nominal impedance. That is the first step in setting a protection limiter. It also expresses that voltage as a level at the speaker terminals.',
      keySymbols: ['√', '·', 'Z'],
      compute: (v) => {
        const volts = Math.sqrt(n(v.pwr) * n(v.z));
        return [
          { label: 'MAX CONTINUOUS VOLTAGE', value: volts, quantity: 'voltage', meaning: 'voltage:rms' },
          { label: 'AS A LEVEL (dBu)', value: 20 * Math.log10(volts / V_REF_DBU), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const volts = Math.sqrt(n(v.pwr) * n(v.z));
        return [
          `P = V²/Z rearranges to V = √(P × Z).`,
          `V = √(${fmt(n(v.pwr))} W × ${fmt(n(v.z))} Ω) = ${fmt(volts)} V RMS — the continuous voltage that dissipates the rated power in the nominal impedance.`,
          `As a level: 20 × log10(${fmt(volts)}/0.7746) = ${fmt(20 * Math.log10(volts / V_REF_DBU))} dBu at the speaker terminals.`,
        ];
      },
    },
    {
      key: 'threshold',
      name: 'Processor limiter threshold',
      inputs: ['pwr', 'z', 'ampGain', 'margin'],
      formula: 'threshold dBu = 20·log10(√(P·Z)/0.7746) − amp gain − margin',
      plainFormula:
        'The threshold in dBu equals twenty times the base-ten log of the max speaker voltage (root of power times impedance) over 0.7746, minus the amplifier gain, minus the safety margin.',
      explain:
        'Turns a speaker’s voltage limit into a processor threshold by removing the amplifier’s voltage gain and a safety margin. The same threshold means a different speaker voltage on every amp, because the amp’s gain sits between them. The result is a starting point for RMS (average) protection, not a tuned limiter.',
      keySymbols: ['·', 'log₁₀', '√', '/', '−', 'Z'],
      note: 'This is a starting point for RMS (average) protection. Verify the processor’s meter reference (dBu vs dBFS) before entering the threshold.',
      refuse: (v) => {
        // D53 (owner 2026-11-05): a 500 dB margin printed "-500.75 dBu".
        if (outsideLimit(n(v.margin), CALC_LIMITS.limiterMarginDb)) return LIMITER_MARGIN_OUTSIDE_LIMIT;
        // Audit decision 24: the gain is subtracted, so 500 dB printed a threshold.
        if (outsideLimit(n(v.ampGain), CALC_LIMITS.ampGainDb)) return AMP_GAIN_OUTSIDE_LIMIT;
        const thr = 20 * Math.log10(Math.sqrt(n(v.pwr) * n(v.z)) / V_REF_DBU) - n(v.ampGain) - n(v.margin);
        return thr > LIMITER_MAX_THRESHOLD_DBU ? LIMITER_THRESHOLD_TOO_HIGH : null;
      },
      compute: (v) => {
        const volts = Math.sqrt(n(v.pwr) * n(v.z));
        const spkDbu = 20 * Math.log10(volts / V_REF_DBU);
        const thr = spkDbu - n(v.ampGain) - n(v.margin);
        const thrV = V_REF_DBU * Math.pow(10, thr / 20);
        return [
          { label: 'THRESHOLD (dBu)', value: thr, quantity: 'db', meaning: 'db:level' },
          { label: 'THRESHOLD (dBV)', value: 20 * Math.log10(thrV), quantity: 'db', chainable: false },
          { label: 'THRESHOLD VOLTAGE', value: thrV, quantity: 'voltage', chainable: false },
          {
            label: 'WHAT THIS IS',
            text:
              'A starting point for RMS (average) protection: the processor level that — after the amp’s ' +
              `${fmt(n(v.ampGain))} dB of gain — keeps the continuous speaker voltage ${fmt(n(v.margin))} dB below the speaker’s rated voltage. ` +
              'Tune attack/release by driver type, and handle excursion separately.',
          },
          // R3-CA-03 (wiring round 3): the amp's gain spec holds only at one
          // input-attenuator setting; anywhere else the threshold is off.
          { label: 'AMP INPUT KNOBS', text: AMP_ATTENUATOR_NOTE },
        ];
      },
      steps: (v) => {
        const volts = Math.sqrt(n(v.pwr) * n(v.z));
        const spkDbu = 20 * Math.log10(volts / V_REF_DBU);
        const thr = spkDbu - n(v.ampGain) - n(v.margin);
        return [
          `Max speaker voltage: √(${fmt(n(v.pwr))} × ${fmt(n(v.z))}) = ${fmt(volts)} V = ${fmt(spkDbu)} dBu.`,
          `Remove the amp’s gain to move to the processor output: ${fmt(spkDbu)} − ${fmt(n(v.ampGain))} = ${fmt(spkDbu - n(v.ampGain))} dBu.`,
          `Subtract the ${fmt(n(v.margin))} dB safety margin: threshold = ${fmt(thr)} dBu (${fmt(V_REF_DBU * Math.pow(10, thr / 20))} V).`,
          AMP_ATTENUATOR_NOTE,
        ];
      },
    },
  ],
};

export const WORKSPACES_SPL: Workspace[] = [
  WS_SPL_DIST,
  WS_SPL_ADD,
  WS_DOSE,
  WS_MIC_GAIN,
  WS_LIMITER,
];
