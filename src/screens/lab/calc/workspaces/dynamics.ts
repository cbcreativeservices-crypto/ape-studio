/**
 * Workspace: Compressor Math (owner 2026-08-10) — the static (post-attack)
 * transfer of a hard-knee downward compressor: threshold, ratio, input level →
 * output level and gain reduction, with reverse solves for the ratio and the
 * threshold. Authored to the WS_WAVE exemplar: every direction is its own
 * explicit function with worked, number-substituted steps.
 *
 * HONESTY: this is the STEADY-STATE, HARD-KNEE model — the gain the compressor
 * settles to once attack has finished, with an abrupt corner at the threshold.
 * Real compressors add a soft knee (gradual onset near the threshold), attack
 * and release timing (so momentary gain reduction differs during transients),
 * and program-dependent behaviour. The math here is the backbone every one of
 * those refinements bends around.
 */
import type { Workspace } from '../calcTypes';
import { CALC_LIMITS, COMP_GR_OUTSIDE_LIMIT, COMP_THRESHOLD_BELOW_FLOOR, fmt, outsideLimit } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

/** Owner decision 2026-10-23 (item 7, D53): a compressor level — threshold,
 *  input or target output — is refused in words outside −150…+30 dB. No real
 *  signal sits outside that span in dBFS or dBu; a −20,000,000 dB threshold
 *  printed an output of "-1.500e7 dB". */
export const COMP_LEVEL_MIN_DB = CALC_LIMITS.compLevelDb[0];
export const COMP_LEVEL_MAX_DB = CALC_LIMITS.compLevelDb[1];
const compLevel = (name: string) => ({
  range: [COMP_LEVEL_MIN_DB, COMP_LEVEL_MAX_DB] as const,
  rangeMsg: `${name} must be from −150 to +30 dB — no real signal level sits outside that span, in dBFS or dBu. Check the level you entered.`,
});

/** The honest answer for a ratio below 1:1 — no downward compressor is set there. */
const ratioBelowOne = (r: number) =>
  `A ratio of ${fmt(r)}:1 is not compression. A compressor’s ratio starts at 1:1 (no change) and goes up — at 4:1, every 4 dB of input above the threshold gives 1 dB of output above it. Below 1:1 the output would rise faster than the input, which is an expander, not a compressor. Enter a ratio of 1 or more.`;

/** No downward-compression ratio reaches the target — said in words (calc
 *  accuracy audit, 2026-10-04, D53); it was a thrown error that showed only
 *  the generic "check for zeros or reversed inputs". Inputs only. */
const noRatioReaches = (thr: number, inp: number, out: number): string =>
  !(inp > thr)
    ? `The input (${fmt(inp)} dBFS) is not above the threshold (${fmt(thr)} dBFS), so a compressor leaves it untouched — no ratio changes it. Raise the input or lower the threshold.`
    : out < thr
      ? `No compressor ratio can bring ${fmt(inp)} dBFS down to ${fmt(out)} dBFS: even an infinite ratio stops at the threshold (${fmt(thr)} dBFS). Lower the threshold, or reduce the gain after the compressor.`
      : out === thr
        ? `Landing exactly on the threshold (${fmt(thr)} dBFS) needs an infinite ratio — a limiter, not a compressor setting.`
        : `A target above the input (${fmt(out)} dBFS over ${fmt(inp)} dBFS) is a boost — a compressor only turns loud parts down. Add makeup gain instead.`;

const WS_COMPRESSOR: Workspace = {
  id: 'compressor',
  name: 'Compressor Math',
  tagline: 'Threshold · ratio · input → output & gain reduction',
  section: 'levels',
  reportPrefix: 'CMP',
  intro:
    'This workspace shows what a ratio does to a level. Above the threshold, a compressor lets only 1/ratio ' +
    'of every extra decibel through; below it, the signal passes untouched. Enter a threshold, a ' +
    'ratio, and an input level, and the calculator gives the output level and the exact gain reduction. ' +
    'It also solves backwards for the ratio or threshold you would need to hit a target.',
  whyItMatters:
    'Ratio and threshold are abstract until you can predict the number on the meter. Knowing that ' +
    'a −8 dBFS peak, 12 dB over a −20 dBFS threshold at 4:1, lands at −17 dBFS (9 dB of gain reduction) ' +
    'lets you set a compressor on purpose instead of guessing. It also makes ' +
    'gain staging into and out of the processor predictable.',
  example:
    'Threshold −20 dBFS, ratio 4:1, input −8 dBFS. The signal is 12 dB above threshold, so only ' +
    '12 ÷ 4 = 3 dB gets through above the threshold: output = −20 + 3 = −17 dBFS. Only 3 of the 12 dB ' +
    'of overshoot survived, so that is 9 dB of gain reduction — the number the GR meter would settle ' +
    'on once the attack has finished.',
  mistakes: [
    'Applying the ratio to the WHOLE level instead of only the part ABOVE threshold — a 4:1 ratio does not make a −8 dBFS signal −2 dBFS; it acts on the 12 dB of overshoot, not the full level.',
    'Reading the settled (steady-state) gain reduction as the peak reduction — attack time means transients briefly get LESS reduction than this static math predicts; release means it lingers after the signal drops.',
    'Forgetting that a signal below threshold is untouched — no ratio does anything until the level crosses the threshold.',
    'Confusing gain reduction with makeup gain — GR is how much the loud parts are pushed DOWN; makeup gain is a separate, opposite move to bring the whole signal back up afterward.',
    'Treating a hard-knee number as exact on a soft-knee unit — most soft knees start compressing gently BELOW the nominal threshold and ease into the full ratio a few dB above it, so near the threshold the real gain reduction is MORE than this model shows. A few units put the whole knee above the threshold; check the manual.',
  ],
  warnings:
    'Static hard-knee model: output = threshold + (input − threshold) / ratio for levels at or ' +
    'above the threshold, and output = input below it. It ignores knee shape, attack/release ' +
    'timing, and any program-dependent (auto) behavior — so it predicts the SETTLED gain, not ' +
    'the moment-to-moment gain reduction during a transient.',
  glossary: ['Dynamic range compression', 'Threshold', 'Ratio', 'Gain Reduction', 'Makeup Gain', 'Dynamic Range'],
  fields: [
    { key: 'thr', name: 'THRESHOLD', quantity: 'db', meaning: 'db:comp-threshold', signed: true, ...compLevel('THRESHOLD'), placeholder: '-20', help: 'The level (dBFS) above which compression begins. Below it, the signal is untouched.' },
    { key: 'ratio', name: 'RATIO (n:1)', quantity: 'number', meaning: 'number:comp-ratio', nonNegative: true, placeholder: '4', help: 'How many dB must go IN above threshold for 1 dB to come OUT above it. 4 means 4:1.', warn: { test: (x) => x < 1, msg: 'Ratio must be at least 1:1 (1:1 is no compression).' } },
    // D41 follow-up (J5d): OUTPUT LEVEL → INPUT LEVEL is two compressors in
    // series — both 'db:dbfs-level'. THRESHOLD ('db:comp-threshold') and
    // TARGET OUTPUT (a wanted level, untagged) never take a signal level.
    { key: 'inLvl', name: 'INPUT LEVEL', quantity: 'db', meaning: 'db:dbfs-level', signed: true, ...compLevel('INPUT LEVEL'), placeholder: '-8', help: 'The incoming signal level (dBFS) whose compressed output you want.' },
    { key: 'targetOut', name: 'TARGET OUTPUT', quantity: 'db', signed: true, ...compLevel('TARGET OUTPUT'), placeholder: '-17', help: 'The output level (dBFS) you want a given input to land on.' },
    { key: 'targetGr', name: 'TARGET GAIN REDUCTION', quantity: 'db', nonNegative: true, placeholder: '3', help: 'How many dB of gain reduction you want on a given input.', warn: { test: (x) => x < 0, msg: 'Gain reduction is a positive number of dB.' } },
  ],
  functions: [
    {
      key: 'outFromRatio',
      name: 'Output & gain reduction from threshold, ratio, input',
      inputs: ['thr', 'ratio', 'inLvl'],
      formula: 'out = thr + (in − thr)/ratio; GR = in − out',
      plainFormula:
        'The output equals the threshold plus the input’s amount above the threshold divided by the ratio; the gain reduction equals the input minus the output.',
      explain:
        'Above the threshold, a compressor lets only 1/ratio of each extra decibel through. It takes how far the input sits above the threshold, divides that overshoot by the ratio, and adds it back onto the threshold — that is the output. Gain reduction is just how far the output landed below the input. A signal below the threshold passes untouched.',
      keySymbols: ['−', '/'],
      note: 'Settled hard-knee gain. A signal below threshold passes at unity (0 dB reduction).',
      compute: (v) => {
        const thr = n(v.thr);
        const r = n(v.ratio);
        const inp = n(v.inLvl);
        // Below 1:1 is not compression (calc check A, 2026-10-03): a 0:1 ratio
        // divided the overshoot by zero and showed "—" for the output and the
        // gain reduction beside a confident INPUT ABOVE THRESHOLD; 0.5:1 raised
        // the output ABOVE the input. Say so, as thrForGr already does.
        if (!(r >= 1)) {
          return [{ label: 'NOT A COMPRESSOR RATIO', text: ratioBelowOne(r), refusal: true }];
        }
        const above = inp - thr;
        const out = above > 0 ? thr + above / r : inp;
        const gr = inp - out;
        return [
          { label: 'OUTPUT LEVEL', value: out, quantity: 'db', meaning: 'db:dbfs-level' },
          { label: 'GAIN REDUCTION', value: gr, quantity: 'db', chainable: false },
          { label: 'INPUT ABOVE THRESHOLD', value: Math.max(0, above), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const thr = n(v.thr);
        const r = n(v.ratio);
        const inp = n(v.inLvl);
        if (!(r >= 1)) return [ratioBelowOne(r)];
        const above = inp - thr;
        if (above <= 0) {
          return [
            `The input (${fmt(inp)} dBFS) is at or below the threshold (${fmt(thr)} dBFS), so the compressor does nothing.`,
            `Output = input = ${fmt(inp)} dBFS, gain reduction = 0 dB.`,
          ];
        }
        const out = thr + above / r;
        return [
          `Only the part ABOVE threshold is compressed: ${fmt(inp)} − (${fmt(thr)}) = ${fmt(above)} dB over.`,
          `At ${fmt(r)}:1, that ${fmt(above)} dB becomes ${fmt(above)} ÷ ${fmt(r)} = ${fmt(above / r)} dB above threshold.`,
          `Output = threshold + that = ${fmt(thr)} + ${fmt(above / r)} = ${fmt(out)} dBFS.`,
          `Gain reduction = input − output = ${fmt(inp)} − (${fmt(out)}) = ${fmt(inp - out)} dB.`,
        ];
      },
    },
    {
      key: 'ratioForOut',
      name: 'Ratio needed for a target output (reverse)',
      inputs: ['thr', 'inLvl', 'targetOut'],
      formula: 'ratio = (in − thr) / (out − thr)',
      plainFormula:
        'The ratio equals the input’s amount above the threshold divided by the wanted output’s amount above the threshold.',
      explain:
        'Works backwards from a target. It compares how far the input sits above the threshold with how far you want the output to sit above it — the bigger that gap, the higher the ratio needed. If the target output is below the threshold, no compressor ratio can reach it; only a gain cut after the compressor or a lower threshold would.',
      keySymbols: ['−', '/'],
      note: 'Requires the input to be above threshold and the target output to sit between threshold and input.',
      compute: (v) => {
        const thr = n(v.thr);
        const inp = n(v.inLvl);
        const out = n(v.targetOut);
        const above = inp - thr;
        const outAbove = out - thr;
        // The note's own precondition, enforced: input above threshold and the
        // target between threshold and input. Outside it the division printed a
        // confident "−2.4:1" (target below threshold) or "0.5:1" (target above
        // the input — an expander, not a compressor). Throw → runCompute shows
        // "no valid result" instead of a ratio no compressor can be set to.
        if (!(above > 0 && outAbove > 0 && out <= inp)) {
          return [{ label: 'NO RATIO REACHES THIS', text: noRatioReaches(thr, inp, out), refusal: true }];
        }
        const ratio = above / outAbove;
        return [
          { label: 'REQUIRED RATIO (n:1)', value: ratio, quantity: 'number', meaning: 'number:comp-ratio' },
          { label: 'GAIN REDUCTION IT GIVES', value: inp - out, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const thr = n(v.thr);
        const inp = n(v.inLvl);
        const out = n(v.targetOut);
        const above = inp - thr;
        const outAbove = out - thr;
        if (!(above > 0 && outAbove > 0 && out <= inp)) return [noRatioReaches(thr, inp, out)];
        return [
          `Input above threshold: ${fmt(inp)} − (${fmt(thr)}) = ${fmt(above)} dB.`,
          `Wanted output above threshold: ${fmt(out)} − (${fmt(thr)}) = ${fmt(outAbove)} dB.`,
          `ratio = input above ÷ output above = ${fmt(above)} ÷ ${fmt(outAbove)} = ${fmt(above / outAbove)} → ${fmt(above / outAbove)}:1.`,
          `(If the target output is below the threshold, no compressor ratio can reach it — only a gain cut after the compressor or a lower threshold would.)`,
        ];
      },
    },
    {
      key: 'thrForGr',
      name: 'Threshold for a target gain reduction (reverse)',
      inputs: ['inLvl', 'ratio', 'targetGr'],
      formula: 'thr = in − GR·ratio/(ratio − 1)',
      plainFormula:
        'Multiply the gain reduction by the ratio, then divide by the ratio minus one. The threshold equals the input minus that amount.',
      explain:
        'Sets the threshold so a known input gets exactly the gain reduction you want. It converts your target gain reduction into how far above the threshold the input must sit (which depends on the ratio), then drops the threshold that far below the input. At 1:1 there is no gain reduction, so no threshold can produce the target.',
      keySymbols: ['−', '·', '/'],
      note: 'How low to set the threshold so a known input gets exactly the gain reduction you want.',
      // D53 (owner 2026-11-05): 500 dB of target reduction printed "-676.67 dBFS".
      refuse: (v) => {
        const gr = n(v.targetGr);
        if (outsideLimit(gr, CALC_LIMITS.compGainReductionDb)) return COMP_GR_OUTSIDE_LIMIT;
        // Audit decision 24: every input in span, yet a ratio near 1:1 solved to
        // "-6068 dBFS". The solved level meets the same span as a typed one.
        // At 1:1 or below, compute's own refusal rows say why.
        const r = n(v.ratio);
        if (!(r > 1)) return null;
        return outsideLimit(n(v.inLvl) - (gr * r) / (r - 1), CALC_LIMITS.compLevelDb) ? COMP_THRESHOLD_BELOW_FLOOR : null;
      },
      compute: (v) => {
        const inp = n(v.inLvl);
        const r = n(v.ratio);
        const gr = n(v.targetGr);
        // At 1:1 (or below) no threshold exists — SAY so (bug pass 3,
        // 2026-09-30). This returned ±∞ rows, which the NaN-only rule in
        // runCompute now turns into a bare "check for zeros" error that hid
        // the steps' own "raise the ratio first" answer.
        // Below 1:1 is not a compressor ratio at all (calc hunt 13, 2026-10-04):
        // 0.5:1 was told it "makes no gain reduction" — an expander RAISES the
        // level — and the steps said "At 1:1" for a 0.5 the learner typed.
        // Same words as outFromRatio.
        if (!(r >= 1)) return [{ label: 'NOT A COMPRESSOR RATIO', text: ratioBelowOne(r), refusal: true }];
        if (!(r > 1)) {
          return [
            {
              label: 'NO THRESHOLD',
              text: `At ${fmt(r)}:1 the compressor makes no gain reduction, so no threshold produces ${fmt(gr)} dB — raise the ratio above 1:1 first.`,
              refusal: true,
            },
          ];
        }
        const above = (gr * r) / (r - 1);
        const thr = inp - above;
        return [
          { label: 'SET THRESHOLD TO', value: thr, quantity: 'db', meaning: 'db:comp-threshold' },
          { label: 'INPUT WILL SIT ABOVE IT BY', value: above, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const inp = n(v.inLvl);
        const r = n(v.ratio);
        const gr = n(v.targetGr);
        if (!(r >= 1)) return [ratioBelowOne(r)];
        if (r <= 1) {
          return [`At 1:1 the compressor makes no gain reduction, so no threshold produces ${fmt(gr)} dB — raise the ratio first.`];
        }
        const above = (gr * r) / (r - 1);
        return [
          `Gain reduction relates to how far the input sits above threshold: GR = above × (1 − 1/ratio).`,
          `Solve for "above": above = GR ÷ (1 − 1/ratio) = ${fmt(gr)} ÷ (1 − 1/${fmt(r)}) = ${fmt(gr)} ÷ ${fmt(1 - 1 / r)} = ${fmt(above)} dB.`,
          `Threshold = input − above = ${fmt(inp)} − ${fmt(above)} = ${fmt(inp - above)} dBFS.`,
        ];
      },
    },
  ],
};

export const WORKSPACES_DYNAMICS: Workspace[] = [WS_COMPRESSOR];
