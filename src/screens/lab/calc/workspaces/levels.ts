/**
 * Workspaces: Levels · Ohm's law & power · Basic electronics · Q & bandwidth.
 * Authored to the WS_WAVE exemplar (see ./wave.ts): every function is an
 * explicit solve direction with worked steps that substitute the user's
 * numbers — no symbolic algebra, no hidden unit tricks.
 */
import type { Workspace } from '../calcTypes';
import { CALC_LIMITS, DBU_REF_V, fmt, fmtNotWhole, outsideLimit, Q_OUTSIDE_LIMIT } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);
const arr = (v: number | number[]) => (Array.isArray(v) ? v : [v]);

const log10 = Math.log10;
const log2 = Math.log2;

/** dBu ↔︎ dBV offset: 20·log10(0.7746) ≈ −2.2185 dB (dBu reads HIGHER). */
const DBU_DBV_OFFSET = 20 * log10(DBU_REF_V); // √0.6 = 0.774597 V — the EXACT dBu reference (ratified copy says −2.218)

/** D53 (audit R2, 2026-10-23): a dB value whose ratio 10^(dB/div) overflows
 *  to ∞ or underflows to 0 is refused in words — it printed "— V", "0 V" or
 *  the generic "check for zeros" error, none of which names the cause. */
const tooFarFromRef = (db: number, div: number, what: string): string | null => {
  const r = Math.pow(10, db / div);
  if (Number.isFinite(r) && r > 0) return null;
  return r > 0
    ? `${fmt(db)} dB is too large to turn into ${what} — it is far beyond any real signal, and beyond any number this app can show. Enter a smaller level.`
    : `${fmt(db)} dB is too far below the reference to turn into ${what} — the answer is far smaller than any real signal or any number this app can show. Enter a higher level.`;
};
/** A dB value at 3 fixed decimals, for a step that adds a 2.218 dB offset. */
const dec3 = (x: number) => (Math.abs(x) < 1e7 ? x.toFixed(3).replace(/\.?0+$/, '') : fmt(x));

/** A percent change of −100% or less has no dB level (see pctToDb). */
const pctNoLevel = (p: number) =>
  p === -100
    ? 'A −100% change leaves no amplitude at all — silence — and silence has no finite dB level (it is −∞ dB). Enter a smaller cut.'
    : `An amplitude cannot drop by more than 100%: ${fmt(p)}% would leave a negative amplitude, which does not exist. Check the sign and the value — −50% means half the voltage.`;

// ---------------------------------------------------------------------------
// 1 · Audio Level Converter
// ---------------------------------------------------------------------------

const WS_LEVEL: Workspace = {
  id: 'level',
  name: 'Audio Level Converter',
  tagline: 'dBu · dBV · voltage · amplitude & power ratios',
  section: 'levels',
  intro:
    'This workspace links the level on a meter to the voltage in the cable. Convert professional (dBu) and consumer ' +
    '(dBV) levels to real voltages and back, and turn any linear ratio into decibels. ' +
    'Amplitude and power ratios are always kept apart here, because mixing them up causes ' +
    'many dB mistakes.',
  whyItMatters:
    'You plan gain staging in dB, but the gear works in volts. Knowing that +4 dBu is 1.228 V while ' +
    '−10 dBV is 0.316 V explains the ~12 dB gap between pro and consumer gear, why an interface ' +
    'input clips, and what a "+6 dB" fader move actually does to the signal (doubles voltage, ' +
    'quadruples power). Spec sheets for patchbays, DI boxes, and interfaces all use these units.',
  example:
    'A console outputs +4 dBu: V = 0.7746 × 10^(4/20) ≈ 1.228 V. A consumer device expects ' +
    '−10 dBV ≈ 0.316 V. The real level gap is 20·log10(1.228/0.316) ≈ 11.8 dB — the famous ' +
    '"about 12 dB" difference between pro and consumer line level. That gap is why plugging one into ' +
    'the other without matching the levels gives a signal that is too hot or too weak.',
  mistakes: [
    'Using 10·log10 on a voltage ratio (or 20·log10 on a power ratio) — amplitude quantities use 20, power quantities use 10. The voltage ratio and the power ratio give the same dB figure only when the load stays the same, because power depends on the load as well as on the voltage.',
    'Treating dBu and dBV as interchangeable — they differ by a fixed 2.22 dB (dBu reads higher for the same voltage) because their references differ: 0.7746 V vs 1 V.',
    'Reading "−10 dBV" as "−10 dBu" on a spec sheet makes the gap to +4 dBu look like 14 dB — it is really ≈ 11.8 dB.',
    'Expecting +3 dB to sound twice as loud — it is double the POWER, a small but clearly audible step; to sound twice as loud takes about +10 dB.',
    'Converting a DAW meter reading (dBFS) to volts with this tool — impossible without knowing the converter’s alignment level.',
    'Saying a signal was "reduced by 200%" — a 100% reduction is already silence; percent changes below −100% are meaningless for amplitude.',
  ],
  warnings:
    'dBFS CANNOT be converted to dBu or dBV here: the mapping depends entirely on the ' +
    'converter’s alignment reference (e.g. −18 dBFS = +4 dBu is one common calibration, not a ' +
    'law), so this tool does not offer that conversion. dBm is referenced ' +
    'to POWER (1 mW). Turning it into a voltage needs the load impedance, so this tool does not ' +
    'convert it either.',
  glossary: ['Decibel', 'dBu', 'dBV', 'dBFS', 'Gain', 'Voltage'],
  fields: [
    { key: 'dbu', name: 'LEVEL (dBu)', quantity: 'db', meaning: 'db:level', signed: true, placeholder: '4', help: 'Level referenced to 0.7746 V RMS (√0.6 V, often rounded to 0.775 V) — the professional line-level scale.' },
    { key: 'vFromDbu', name: 'VOLTAGE', quantity: 'voltage', meaning: 'voltage:rms', nonNegative: true, placeholder: '1.228', help: 'RMS signal voltage to express on the dBu scale.', positive: true, warn: { test: (x) => x <= 0, msg: 'Voltage must be positive — dB scales have no level for 0 V or negative RMS values.' } },
    { key: 'dbv', name: 'LEVEL (dBV)', quantity: 'db', meaning: 'db:level', signed: true, placeholder: '-10', help: 'Level referenced to 1 V RMS — the consumer line-level scale.' },
    { key: 'vFromDbv', name: 'VOLTAGE', quantity: 'voltage', meaning: 'voltage:rms', nonNegative: true, placeholder: '0.316', help: 'RMS signal voltage to express on the dBV scale.', positive: true, warn: { test: (x) => x <= 0, msg: 'Voltage must be positive — dB scales have no level for 0 V or negative RMS values.' } },
    { key: 'dbx', name: 'LEVEL (dBu or dBV)', quantity: 'db', meaning: 'db:level', signed: true, placeholder: '4', help: 'A level on either scale — the converter shows both readings of the same voltage.' },
    { key: 'ampRatio', name: 'AMPLITUDE RATIO', quantity: 'ratio', meaning: 'ratio:amplitude', nonNegative: true, placeholder: '2', help: 'Linear ratio of voltages, sound pressures, or gains (out ÷ in).', positive: true, warn: { test: (x) => x <= 0, msg: 'Ratio must be positive — a zero or negative ratio has no dB value.' } },
    { key: 'powRatio', name: 'POWER RATIO', quantity: 'ratio', meaning: 'ratio:power', nonNegative: true, placeholder: '2', help: 'Linear ratio of powers or intensities (out ÷ in) — watts, not volts.', positive: true, warn: { test: (x) => x <= 0, msg: 'Ratio must be positive — a zero or negative ratio has no dB value.' } },
    { key: 'dbAmp', name: 'LEVEL CHANGE', quantity: 'db', meaning: ['db:change', 'db:gain', 'db:loss'], signed: true, placeholder: '6', help: 'Gain or attenuation in dB to convert back to an amplitude (voltage) ratio.' },
    { key: 'dbPow', name: 'LEVEL CHANGE', quantity: 'db', meaning: ['db:change', 'db:gain', 'db:loss'], signed: true, placeholder: '3', help: 'Gain or attenuation in dB to convert back to a power (wattage) ratio.' },
    { key: 'pct', name: 'PERCENT CHANGE', quantity: 'percent', signed: true, placeholder: '50', help: 'Change in an amplitude quantity: +50 means one and a half times the voltage; −50 means half the voltage.', warn: { test: (x) => x <= -100, msg: '−100% is already silence — amplitude cannot drop by more than 100%.' } },
  ],
  functions: [
    {
      key: 'dbuToV',
      name: 'Voltage from dBu',
      inputs: ['dbu'],
      formula: 'V = 0.7746 · 10^(dBu/20)',
      plainFormula: 'The voltage equals 0.7746 volts times ten raised to the dBu level over twenty.',
      explain:
        'dBu is referenced to 0.7746 V RMS (√0.6 V, often rounded to 0.775 V), the professional line-level scale. This undoes the twenty-times-log formula to recover the actual RMS voltage, and shows the same level in dBV. The divisor is 20 (not 10) because voltage is an amplitude quantity.',
      keySymbols: ['·', 'x²'],
      refuse: (v) => tooFarFromRef(n(v.dbu), 20, 'a voltage'),
      compute: (v) => {
        const volts = DBU_REF_V * Math.pow(10, n(v.dbu) / 20);
        return [
          { label: 'VOLTAGE (RMS)', value: volts, quantity: 'voltage', meaning: 'voltage:rms' },
          { label: 'SAME LEVEL IN dBV', value: n(v.dbu) + DBU_DBV_OFFSET, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const d = n(v.dbu);
        const volts = DBU_REF_V * Math.pow(10, d / 20);
        return [
          `dBu is referenced to 0.7746 V RMS, so undo the 20·log with a power of ten.`,
          `V = 0.7746 × 10^(${fmt(d)}/20) = 0.7746 × ${fmt(Math.pow(10, d / 20))} = ${fmt(volts)} V RMS.`,
        ];
      },
    },
    {
      key: 'vToDbu',
      name: 'dBu from voltage',
      inputs: ['vFromDbu'],
      formula: 'dBu = 20 · log10(V / 0.7746)',
      plainFormula: 'The dBu level equals twenty times the base-ten log of the voltage divided by 0.7746.',
      explain:
        'Expresses an RMS voltage on the professional dBu scale (referenced to 0.7746 V). Voltage is an amplitude, so the multiplier is 20 — doubling the voltage is +6 dB.',
      keySymbols: ['·', 'log₁₀', '/'],
      compute: (v) => [{ label: 'LEVEL (dBu)', value: 20 * log10(n(v.vFromDbu) / DBU_REF_V), quantity: 'db', meaning: 'db:level' }],
      steps: (v) => {
        const volts = n(v.vFromDbu);
        return [
          `Compare the voltage to the 0.7746 V reference, then take 20·log (voltage is an AMPLITUDE, so the multiplier is 20).`,
          `dBu = 20 × log10(${fmt(volts)} ÷ 0.7746) = 20 × log10(${fmt(volts / DBU_REF_V)}) = ${fmt(20 * log10(volts / DBU_REF_V))} dBu.`,
        ];
      },
    },
    {
      key: 'dbvToV',
      name: 'Voltage from dBV',
      inputs: ['dbv'],
      formula: 'V = 10^(dBV/20)',
      plainFormula: 'The voltage equals ten raised to the dBV level over twenty.',
      explain:
        'dBV is referenced to exactly 1 V RMS — the consumer line-level scale — so multiplying by the reference changes nothing, and the voltage is simply ten raised to the level over twenty. It also shows the same level in dBu.',
      keySymbols: ['x²'],
      refuse: (v) => tooFarFromRef(n(v.dbv), 20, 'a voltage'),
      compute: (v) => {
        const volts = Math.pow(10, n(v.dbv) / 20);
        return [
          { label: 'VOLTAGE (RMS)', value: volts, quantity: 'voltage', meaning: 'voltage:rms' },
          { label: 'SAME LEVEL IN dBu', value: n(v.dbv) - DBU_DBV_OFFSET, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const d = n(v.dbv);
        return [
          `dBV is referenced to exactly 1 V RMS, so multiplying by the reference changes nothing.`,
          `V = 10^(${fmt(d)}/20) = ${fmt(Math.pow(10, d / 20))} V RMS.`,
        ];
      },
    },
    {
      key: 'vToDbv',
      name: 'dBV from voltage',
      inputs: ['vFromDbv'],
      formula: 'dBV = 20 · log10(V / 1)',
      plainFormula: 'The dBV level equals twenty times the base-ten log of the voltage divided by one.',
      explain:
        'Expresses a voltage on the consumer dBV scale (referenced to 1 V), so the ratio is just the voltage itself. The multiplier is 20 because voltage is an amplitude quantity.',
      keySymbols: ['·', 'log₁₀', '/'],
      compute: (v) => [{ label: 'LEVEL (dBV)', value: 20 * log10(n(v.vFromDbv)), quantity: 'db', meaning: 'db:level' }],
      steps: (v) => {
        const volts = n(v.vFromDbv);
        return [
          `The dBV reference is 1 V, so the ratio is just the voltage itself; the multiplier is 20 because voltage is an amplitude.`,
          `dBV = 20 × log10(${fmt(volts)}) = ${fmt(20 * log10(volts))} dBV.`,
        ];
      },
    },
    {
      key: 'dbuDbv',
      name: 'dBu ↔︎ dBV',
      inputs: ['dbx'],
      formula: 'dBV = dBu − 2.218; dBu = dBV + 2.218',
      plainFormula:
        'A dBV reading equals the dBu reading minus 2.218; a dBu reading equals the dBV reading plus 2.218.',
      explain:
        'The two scales measure the same voltage against different references — dBu against 0.7746 V, dBV against 1 V — so they differ by a fixed 2.218 dB (dBu always reads higher). Converting between them is a single addition or subtraction.',
      keySymbols: ['−', '·'],
      note: 'The offset is fixed: 20·log10(0.7746 V ÷ 1 V) ≈ −2.218 dB. The same voltage always reads 2.218 dB HIGHER in dBu.',
      // The same level the Voltage-from-dBu card refuses is refused here too.
      refuse: (v) => tooFarFromRef(n(v.dbx), 20, 'a voltage'),
      compute: (v) => {
        const x = n(v.dbx);
        return [
          { label: 'IF THIS IS dBu → in dBV', value: x + DBU_DBV_OFFSET, quantity: 'db', meaning: 'db:level' },
          { label: 'IF THIS IS dBV → in dBu', value: x - DBU_DBV_OFFSET, quantity: 'db', meaning: 'db:level' },
        ];
      },
      steps: (v) => {
        const x = n(v.dbx);
        return [
          `The two scales measure the same voltage against different references: dBu against 0.7746 V, dBV against 1 V.`,
          `Offset = 20 × log10(0.7746 ÷ 1) = ${fmt(DBU_DBV_OFFSET)} dB — a constant, so converting is one addition or subtraction.`,
          // Fixed 3 decimals (audit R2, 2026-10-23): 4 figures printed
          // "4000000 + (-2.218) = 4000000" — an addition that changed nothing.
          `${dec3(x)} dBu = ${dec3(x)} − ${dec3(-DBU_DBV_OFFSET)} = ${dec3(x + DBU_DBV_OFFSET)} dBV; ${dec3(x)} dBV = ${dec3(x)} + ${dec3(-DBU_DBV_OFFSET)} = ${dec3(x - DBU_DBV_OFFSET)} dBu.`,
        ];
      },
    },
    {
      key: 'ampToDb',
      name: 'dB from an AMPLITUDE ratio (voltage, sound pressure)',
      inputs: ['ampRatio'],
      formula: 'dB = 20 · log10(ratio)',
      plainFormula: 'The level change in dB equals twenty times the base-ten log of the amplitude ratio.',
      explain:
        'Amplitude quantities — voltage, sound pressure, fader gain — use the 20 multiplier. Power rises with the square of the amplitude, and squaring inside a log doubles it, which is the whole reason amplitudes use 20 where power uses 10. Doubling voltage is +6 dB.',
      keySymbols: ['·', 'log₁₀'],
      note: 'Amplitude quantities — voltage, sound pressure, fader gain — use the 20 multiplier.',
      compute: (v) => [{ label: 'LEVEL CHANGE', value: 20 * log10(n(v.ampRatio)), quantity: 'db', meaning: 'db:change' }],
      steps: (v) => {
        const r = n(v.ampRatio);
        return [
          `Voltage is an AMPLITUDE. Power rises with the SQUARE of the amplitude (P = V²/Z), and squaring inside a log doubles it — that is the entire reason amplitude uses 20 where power uses 10.`,
          `dB = 20 × log10(${fmt(r)}) = ${fmt(20 * log10(r))} dB.`,
          `Quick check: ×2 in voltage = +6.02 dB; the same ×2 in POWER would be only +3.01 dB.`,
        ];
      },
    },
    {
      key: 'powToDb',
      name: 'dB from a POWER ratio (watts, intensity)',
      inputs: ['powRatio'],
      formula: 'dB = 10 · log10(ratio)',
      plainFormula: 'The level change in dB equals ten times the base-ten log of the power ratio.',
      explain:
        'Power quantities — watts, acoustic intensity — use the 10 multiplier. Doubling power is +3 dB. It agrees with the amplitude formula because doubling voltage quadruples power: 20·log(2) equals 10·log(4).',
      keySymbols: ['·', 'log₁₀'],
      note: 'Power quantities — watts, acoustic intensity — use the 10 multiplier.',
      compute: (v) => [{ label: 'LEVEL CHANGE', value: 10 * log10(n(v.powRatio)), quantity: 'db', meaning: 'db:change' }],
      steps: (v) => {
        const r = n(v.powRatio);
        return [
          `Watts are POWER, so the multiplier is 10 — a decibel is a tenth of a bel, and the bel is the log of a power ratio.`,
          `dB = 10 × log10(${fmt(r)}) = ${fmt(10 * log10(r))} dB.`,
          `Why not 20? The 20 belongs to amplitudes: doubling the VOLTAGE quadruples the power (V² ÷ Z), so the same physical change is +6 dB either way — 20·log10(2) in volts equals 10·log10(4) in watts. Use 20 for amplitudes, 10 for powers, and the two scales agree.`,
        ];
      },
    },
    {
      key: 'dbToAmp',
      name: 'Amplitude ratio from dB',
      inputs: ['dbAmp'],
      formula: 'ratio = 10^(dB/20)',
      plainFormula: 'The amplitude ratio equals ten raised to the dB change over twenty.',
      explain:
        'Undoes the amplitude (twenty-times-log) formula to recover a voltage ratio from a dB change, and shows it as a percent of the original. A +6 dB move doubles the voltage.',
      keySymbols: ['x²', '/'],
      refuse: (v) => tooFarFromRef(n(v.dbAmp), 20, 'a ratio'),
      compute: (v) => {
        const r = Math.pow(10, n(v.dbAmp) / 20);
        return [
          { label: 'AMPLITUDE RATIO', value: r, quantity: 'ratio', meaning: 'ratio:amplitude' },
          { label: 'PERCENT OF ORIGINAL', value: r * 100, quantity: 'percent', chainable: false },
        ];
      },
      steps: (v) => {
        const d = n(v.dbAmp);
        const r = Math.pow(10, d / 20);
        return [
          `Undo the amplitude (20·log) formula with a power of ten.`,
          `ratio = 10^(${fmt(d)}/20) = ${fmt(r)}× — the signal voltage becomes ${fmt(r * 100)}% of the original.`,
        ];
      },
    },
    {
      key: 'dbToPow',
      name: 'Power ratio from dB',
      inputs: ['dbPow'],
      formula: 'ratio = 10^(dB/10)',
      plainFormula: 'The power ratio equals ten raised to the dB change over ten.',
      explain:
        'Undoes the power (ten-times-log) formula to recover a wattage ratio from a dB change — divisor 10, not 20, because watts are power. A +3 dB move doubles the power.',
      keySymbols: ['x²', '/'],
      refuse: (v) => tooFarFromRef(n(v.dbPow), 10, 'a ratio'),
      compute: (v) => {
        const r = Math.pow(10, n(v.dbPow) / 10);
        return [
          { label: 'POWER RATIO', value: r, quantity: 'ratio', meaning: 'ratio:power' },
          { label: 'PERCENT OF ORIGINAL POWER', value: r * 100, quantity: 'percent', chainable: false },
        ];
      },
      steps: (v) => {
        const d = n(v.dbPow);
        const r = Math.pow(10, d / 10);
        return [
          `Undo the power (10·log) formula with a power of ten — divisor 10, not 20, because watts are power.`,
          `ratio = 10^(${fmt(d)}/10) = ${fmt(r)}× the original power (${fmt(r * 100)}%).`,
        ];
      },
    },
    {
      key: 'pctToDb',
      name: 'dB from a percent change',
      inputs: ['pct'],
      formula: 'dB = 20 · log10(1 + %/100)',
      plainFormula:
        'The level change in dB equals twenty times the base-ten log of one plus the percent change over 100.',
      explain:
        'Turns a percent change in an amplitude quantity (voltage, pressure) into decibels. A percent change in POWER would use ten-times-log instead, so always name which quantity your percentage describes. Neither can drop by more than 100%.',
      keySymbols: ['·', 'log₁₀', '/', '%'],
      note: 'For AMPLITUDE quantities (voltage, pressure). A percent change in POWER would use 10·log10 instead.',
      compute: (v) => {
        const p = n(v.pct);
        // At or below −100% (hunt 7, 2026-10-03; D53): −150% printed a
        // RESULTING AMPLITUDE RATIO of −0.5× — an amplitude that cannot exist —
        // beside LEVEL CHANGE "—". Said in words instead.
        if (!(p > -100)) return [{ label: 'NO dB LEVEL', text: pctNoLevel(p), refusal: true }];
        return [
          { label: 'LEVEL CHANGE', value: 20 * log10(1 + p / 100), quantity: 'db', meaning: 'db:change' },
          { label: 'RESULTING AMPLITUDE RATIO', value: 1 + p / 100, quantity: 'ratio', chainable: false },
        ];
      },
      steps: (v) => {
        const p = n(v.pct);
        const r = 1 + p / 100;
        if (!(p > -100)) return [pctNoLevel(p)];
        return [
          `A change of ${fmt(p)}% means the amplitude becomes ${fmtNotWhole(r)}× the original (1 + ${fmt(p)}/100).`,
          `dB = 20 × log10(${fmtNotWhole(r)}) = ${fmt(20 * log10(r))} dB.`,
          `If the ${fmt(p)}% change were in POWER (watts) instead, the answer would be 10 × log10(${fmtNotWhole(r)}) = ${fmt(10 * log10(r))} dB — always name which quantity your percentage describes.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 2 · Power · Voltage · Current · Impedance
// ---------------------------------------------------------------------------

const WS_OHMS: Workspace = {
  id: 'ohmspower',
  name: 'Power · Voltage · Current · Impedance',
  tagline: 'Ohm’s law + power for speaker & amp circuits',
  section: 'speakers',
  intro:
    'This tool covers the four electrical quantities of every amp-to-speaker connection. You can find each one from any ' +
    'two of the others: P = V²/Z = V·I = I²·Z. The tool also converts between RMS, peak, and peak-to-peak voltage, ' +
    'because every one of these formulas assumes RMS, but an oscilloscope shows you peaks.',
  whyItMatters:
    'This is how you size an amplifier, check whether a cable run or a load will overheat, and read ' +
    'a spec sheet correctly. "100 W into 8 Ω" really means about 28 V RMS and about 3.5 A. ' +
    'A 4 Ω load draws double the current from the same voltage. Knowing that can save ' +
    'a loud show from a thermal shutdown.',
  example:
    'Delivering 100 W into an 8 Ω speaker: V = √(P·Z) = √800 ≈ 28.3 V RMS, and the current is ' +
    'I = P/V = 100 ÷ 28.3 ≈ 3.54 A. On an oscilloscope, that sine wave shows a 40 V peak (28.3 × √2), or ' +
    '80 V peak-to-peak. The amp’s supply rails (the voltages that power its output) must cover that full swing with headroom to spare.',
  mistakes: [
    'Plugging PEAK voltage into the RMS formulas — a 40 V-peak sine is 28.3 V RMS; using 40 doubles your computed power.',
    'Treating a speaker’s "8 Ω nominal" as a constant — real impedance swings with frequency. It often dips below the nominal figure, and on some speakers it falls close to half of it.',
    'Doubling amplifier power and expecting double loudness — ×2 power is +3 dB, a small but clearly audible step; perceived doubling needs about ten times the power.',
    'Halving the load (from 8 Ω to 4 Ω) without checking the amp — same voltage into half the impedance means DOUBLE the current and double the power demand.',
    'Mixing RMS voltage with peak current (or vice versa) in P = V·I — both must be RMS for average power.',
  ],
  warnings:
    'These are sine-wave, resistive-load teaching calculations. A loudspeaker is a reactive load ' +
    'whose impedance varies with frequency, and music is not a sine wave — real power ratings ' +
    'follow formal methods (IEC 60268-3 for amplifiers, IEC 60268-5 for loudspeakers). This tool teaches the basic math; it does not replace those methods.',
  glossary: ['Power', 'Voltage', 'Current', 'Impedance', 'RMS', 'Amplifier', 'Loudspeaker'],
  fields: [
    { key: 'vrms', name: 'VOLTAGE (RMS)', quantity: 'voltage', meaning: 'voltage:rms', nonNegative: true, placeholder: '28.3', help: 'RMS signal voltage across the load — what all the power formulas assume.', positive: true, warn: { test: (x) => x <= 0, msg: 'Voltage must be positive.' } },
    { key: 'z', name: 'IMPEDANCE', quantity: 'impedance', meaning: ['impedance:load', 'impedance:resistor', 'impedance:primary'], placeholder: '8', help: 'Load impedance (nominal) — treated as a plain resistance in this model.', positive: true, warn: { test: (x) => x <= 0, msg: 'Impedance must be positive — 0 Ω is a short circuit.' } },
    { key: 'p', name: 'POWER', quantity: 'power', meaning: 'power', placeholder: '100', help: 'Average power delivered to the load (often loosely called “RMS power”).', positive: true, warn: { test: (x) => x <= 0, msg: 'Power must be positive.' } },
    { key: 'vpk', name: 'PEAK VOLTAGE', quantity: 'voltage', meaning: 'voltage:peak', nonNegative: true, placeholder: '40', help: 'The waveform’s crest voltage, as read on an oscilloscope.', positive: true, warn: { test: (x) => x <= 0, msg: 'Peak voltage must be positive.' } },
  ],
  functions: [
    {
      key: 'pFromVZ',
      name: 'Power from voltage & impedance',
      inputs: ['vrms', 'z'],
      formula: 'P = V² / Z',
      plainFormula: 'The power equals the voltage squared divided by the impedance.',
      explain:
        'One form of the power law for an amp-to-speaker circuit: it uses the RMS voltage across the load and the load’s impedance to find the power dissipated and the current that flows. All these formulas assume RMS voltage.',
      keySymbols: ['x²', '/', 'Z'],
      compute: (v) => {
        const V = n(v.vrms);
        const Z = n(v.z);
        return [
          { label: 'POWER', value: (V * V) / Z, quantity: 'power', meaning: 'power:electrical' },
          { label: 'CURRENT', value: V / Z, quantity: 'current', meaning: 'current:load' },
        ];
      },
      steps: (v) => {
        const V = n(v.vrms);
        const Z = n(v.z);
        return [
          `P = V² ÷ Z = ${fmt(V)}² ÷ ${fmt(Z)} = ${fmt(V * V)} ÷ ${fmt(Z)} = ${fmt((V * V) / Z)} W.`,
          `The current follows from Ohm’s law: I = V ÷ Z = ${fmt(V)} ÷ ${fmt(Z)} = ${fmt(V / Z)} A.`,
        ];
      },
    },
    {
      key: 'powerFromPeak',
      name: 'Amplifier power from PEAK voltage',
      inputs: ['vpk', 'z'],
      formula: 'Vrms = Vpeak/√2; P = Vrms² / Z',
      plainFormula:
        'The RMS voltage equals the peak voltage over root two; the power equals that RMS voltage squared over the impedance.',
      explain:
        'An oscilloscope shows PEAK volts, but every power formula needs RMS. This converts peak to RMS first (÷√2 for a sine), then computes power. Skipping the conversion gives a result exactly 2× too high, the classic amplifier-power mistake, because power rises with the square of the voltage, and (√2)² is 2.',
      keySymbols: ['√', '/', '·', 'x²', 'Z'],
      note: 'Sine-wave assumption. Reading a scope gives PEAK volts — you MUST convert to RMS before the power formula, or the answer is 2× too high.',
      compute: (v) => {
        const pk = n(v.vpk);
        const Z = n(v.z);
        const rms = pk / Math.SQRT2;
        return [
          { label: 'AVERAGE POWER', value: (rms * rms) / Z, quantity: 'power', meaning: 'power:electrical' },
          { label: 'VOLTAGE (RMS)', value: rms, quantity: 'voltage', meaning: 'voltage:rms', chainable: false },
          {
            label: 'IF YOU HAD SKIPPED THE CONVERSION',
            text: `Using the peak volts directly would read ${fmt((pk * pk) / Z)} W — exactly 2× too high, the classic amplifier-power mistake.`,
          },
        ];
      },
      steps: (v) => {
        const pk = n(v.vpk);
        const Z = n(v.z);
        const rms = pk / Math.SQRT2;
        return [
          `A scope reads the crest (PEAK) voltage; power formulas need RMS, so convert first: Vrms = ${fmt(pk)} ÷ √2 = ${fmt(rms)} V.`,
          `P = Vrms² ÷ Z = ${fmt(rms)}² ÷ ${fmt(Z)} = ${fmt(rms * rms)} ÷ ${fmt(Z)} = ${fmt((rms * rms) / Z)} W average.`,
          `Skipping the ÷√2 (using ${fmt(pk)} V directly) would give ${fmt((pk * pk) / Z)} W — double the true power, because power rises with the SQUARE of the voltage, and (√2)² = 2.`,
        ];
      },
    },
    {
      key: 'vFromPZ',
      name: 'Voltage from power & impedance',
      inputs: ['p', 'z'],
      formula: 'V = √(P · Z)',
      plainFormula: 'The voltage equals the square root of the power times the impedance.',
      explain:
        'Rearranges the power law to find the RMS voltage that delivers a target power into a load, plus the current. “100 W into 8 Ω” really means about 28 V RMS and about 3.5 A.',
      keySymbols: ['√', '·', 'Z'],
      compute: (v) => {
        const P = n(v.p);
        const Z = n(v.z);
        const V = Math.sqrt(P * Z);
        return [
          { label: 'VOLTAGE (RMS)', value: V, quantity: 'voltage', meaning: 'voltage:rms' },
          { label: 'CURRENT', value: Math.sqrt(P / Z), quantity: 'current', meaning: 'current:load' },
        ];
      },
      steps: (v) => {
        const P = n(v.p);
        const Z = n(v.z);
        const V = Math.sqrt(P * Z);
        return [
          `Rearrange P = V²/Z: V = √(P × Z) = √(${fmt(P)} × ${fmt(Z)}) = √${fmt(P * Z)} = ${fmt(V)} V RMS.`,
          `Current: I = √(P ÷ Z) = √(${fmt(P)} ÷ ${fmt(Z)}) = ${fmt(Math.sqrt(P / Z))} A.`,
        ];
      },
    },
    {
      key: 'iFromPV',
      name: 'Current from power & voltage',
      inputs: ['p', 'vrms'],
      formula: 'I = P / V',
      plainFormula: 'The current equals the power divided by the voltage.',
      explain:
        'Rearranges P = V·I for the current an amplifier and speaker cable must actually carry. Halving the load impedance at the same voltage doubles this current. An amp that is not built to supply that much can overheat and shut down.',
      keySymbols: ['/'],
      compute: (v) => [{ label: 'CURRENT', value: n(v.p) / n(v.vrms), quantity: 'current', meaning: 'current:load' }],
      steps: (v) => {
        const P = n(v.p);
        const V = n(v.vrms);
        return [
          `Rearrange P = V × I: I = P ÷ V = ${fmt(P)} ÷ ${fmt(V)} = ${fmt(P / V)} A.`,
          `This is the current the amplifier (and speaker cable) must actually carry.`,
        ];
      },
    },
    {
      key: 'zFromVP',
      name: 'Impedance from voltage & power',
      inputs: ['vrms', 'p'],
      formula: 'Z = V² / P',
      plainFormula: 'The impedance equals the voltage squared divided by the power.',
      explain:
        'Rearranges the power law to recover the load impedance from a measured voltage and power — a sanity check on what load an amplifier is really seeing versus the nominal rating.',
      keySymbols: ['x²', '/'],
      compute: (v) => {
        const V = n(v.vrms);
        return [{ label: 'IMPEDANCE', value: (V * V) / n(v.p), quantity: 'impedance', meaning: 'impedance:load' }];
      },
      steps: (v) => {
        const V = n(v.vrms);
        const P = n(v.p);
        return [`Rearrange P = V²/Z: Z = V² ÷ P = ${fmt(V)}² ÷ ${fmt(P)} = ${fmt(V * V)} ÷ ${fmt(P)} = ${fmt((V * V) / P)} Ω.`];
      },
    },
    {
      key: 'rmsToPeak',
      name: 'RMS → peak · peak-to-peak',
      inputs: ['vrms'],
      formula: 'Vpeak = Vrms · √2; Vpp = 2 · Vpeak',
      plainFormula:
        'The peak voltage equals the RMS voltage times root two; the peak-to-peak voltage is twice the peak.',
      explain:
        'A sine’s crest is √2 (about 1.414) times its RMS value, and the peak-to-peak swing is twice that — the full voltage swing the amplifier must be able to deliver, with headroom to spare. This is for sine waves only; music has a higher crest factor (its peaks stand further above its RMS value).',
      keySymbols: ['·', '√'],
      note: 'Sine waves only — music and noise have higher crest factors (peaks further above the RMS value).',
      compute: (v) => {
        const V = n(v.vrms);
        const pk = V * Math.SQRT2;
        return [
          { label: 'PEAK VOLTAGE', value: pk, quantity: 'voltage', meaning: 'voltage:peak' },
          { label: 'PEAK-TO-PEAK VOLTAGE', value: 2 * pk, quantity: 'voltage', meaning: 'voltage:pp' },
        ];
      },
      steps: (v) => {
        const V = n(v.vrms);
        const pk = V * Math.SQRT2;
        return [
          `A sine’s crest is √2 ≈ 1.414 times its RMS value.`,
          `Vpeak = ${fmt(V)} × 1.414 = ${fmt(pk)} V; Vpp = 2 × ${fmt(pk)} = ${fmt(2 * pk)} V — the full swing the amp must be able to deliver.`,
        ];
      },
    },
    {
      key: 'peakToRms',
      name: 'Peak → RMS · peak-to-peak (reverse)',
      inputs: ['vpk'],
      formula: 'Vrms = Vpeak / √2; Vpp = 2 · Vpeak',
      plainFormula:
        'The RMS voltage equals the peak voltage over root two; the peak-to-peak voltage is twice the peak.',
      explain:
        'The reverse: this converts a scope’s peak reading to the RMS value every power formula on this page needs, and also gives the peak-to-peak swing. Forgetting the ÷√2 is what doubles a computed power.',
      keySymbols: ['/', '√', '·'],
      compute: (v) => {
        const pk = n(v.vpk);
        return [
          { label: 'VOLTAGE (RMS)', value: pk / Math.SQRT2, quantity: 'voltage', meaning: 'voltage:rms' },
          { label: 'PEAK-TO-PEAK VOLTAGE', value: 2 * pk, quantity: 'voltage', meaning: 'voltage:pp' },
        ];
      },
      steps: (v) => {
        const pk = n(v.vpk);
        return [
          `Vrms = ${fmt(pk)} ÷ √2 = ${fmt(pk / Math.SQRT2)} V — the value to use in every power formula on this page.`,
          `Vpp = 2 × ${fmt(pk)} = ${fmt(2 * pk)} V.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 3 · Basic Electronics
// ---------------------------------------------------------------------------

const TWO_PI = 2 * Math.PI;

const WS_ELECTRONICS: Workspace = {
  id: 'electronics',
  name: 'Basic Electronics',
  tagline: 'Series & parallel R · dividers · reactance · RC filters',
  section: 'electronics',
  intro:
    'These are the few passive-circuit calculations that come up again and again in audio work: combining resistors, the ' +
    'voltage divider inside every passive pad and volume pot, how capacitors and inductors "resist" ' +
    'differently at different frequencies, and the RC corner that sets a filter’s cutoff.',
  whyItMatters:
    'A passive attenuator IS a voltage divider; a passive crossover uses reactance (frequency-' +
    'dependent opposition to AC) to split the signal; a coupling cap and the next stage’s input impedance form an ' +
    'unintended high-pass filter. These numbers explain why a passive DI ' +
    'loads a pickup, why a long cable and a high output impedance together dull the top end, and what the ' +
    '"−3 dB point" on a spec sheet physically is.',
  example:
    'A low-impedance source (an output of a few ohms) feeding a divider of R1 = 10 kΩ over ' +
    'R2 = 10 kΩ halves the voltage (−6 dB). A 1 µF coupling cap into a stage with a true ' +
    '10 kΩ input makes an RC high-pass with ' +
    'fc = 1/(2π × 10000 × 1×10⁻⁶) ≈ 15.9 Hz — below the audio band, but still about 2 dB down ' +
    'at 20 Hz, so many designs use a larger cap for a lower corner.',
  mistakes: [
    'Expecting parallel resistors to add — the combined value is always LESS than the smallest branch (two 8 Ω speakers in parallel are 4 Ω, not 16 Ω).',
    'Trusting the unloaded divider formula when the next stage’s input impedance is comparable to R2 — the load sits in parallel with R2 and pulls the output lower.',
    'Mixing µF and farads (or mH and henries) in reactance formulas — 1 µF is 0.000001 F; being off by a factor of a million is the classic reactance blunder.',
    'Forgetting reactance is frequency-dependent — the same capacitor can be nearly a wire at 20 kHz and nearly open at 20 Hz; quoting one reactance figure without its frequency is meaningless.',
    'Reading the RC cutoff as a brick wall — fc is only the −3 dB point; a first-order filter still passes plenty just beyond it, rolling off at a gentle 6 dB per octave.',
  ],
  warnings:
    'Ideal-component teaching math: real resistors have tolerance, capacitors have ESR (equivalent series resistance) and ' +
    'leakage, inductors have winding resistance, and the divider result assumes NO load on the ' +
    'output. The results are good for learning how a circuit behaves, but they do not replace a circuit simulator.',
  glossary: ['Resistance', 'Impedance', 'Capacitor', 'Inductor', 'Voltage divider', 'Cutoff frequency', 'Reactance'],
  fields: [
    { key: 'rlist', name: 'RESISTORS (Ω, comma-separated)', quantity: 'list', nonNegative: true, placeholder: '8, 8, 16', help: 'The resistor (or speaker) values to combine, in ohms, separated by commas. Leave out thousands commas: write 1000, 4700.' },
    { key: 'vin', name: 'INPUT VOLTAGE', quantity: 'voltage', meaning: ['voltage:rms', 'voltage:peak', 'voltage:pp'], signed: true, placeholder: '1', help: 'Voltage across the whole divider (top of R1 to bottom of R2).' },
    { key: 'r1', name: 'R1 (SERIES / TOP)', quantity: 'impedance', meaning: 'impedance:resistor', placeholder: '10000', help: 'The series resistor between input and output.', warn: { test: (x) => x < 0, msg: 'Resistance cannot be negative.' } },
    { key: 'r2', name: 'R2 (SHUNT / BOTTOM)', quantity: 'impedance', meaning: 'impedance:resistor', placeholder: '10000', help: 'The resistor from output to ground — the output is taken across it.', positive: true, warn: { test: (x) => x <= 0, msg: 'R2 must be positive — 0 Ω shorts the output to ground.' } },
    { key: 'f', name: 'FREQUENCY', quantity: 'frequency', meaning: ['frequency:point', 'frequency:edge'], placeholder: '1000', help: 'The frequency at which to evaluate the reactance or filter.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be positive.' } },
    { key: 'cap', name: 'CAPACITANCE (µF)', quantity: 'number', nonNegative: true, placeholder: '1', help: 'Capacitance in MICROFARADS (µF) — the calculator converts it to farads for you (×10⁻⁶).', positive: true, warn: { test: (x) => x <= 0, msg: 'Capacitance must be positive.' } },
    { key: 'ind', name: 'INDUCTANCE (mH)', quantity: 'number', nonNegative: true, placeholder: '10', help: 'Inductance in MILLIHENRIES (mH) — the calculator converts it to henries for you (×10⁻³).', positive: true, warn: { test: (x) => x <= 0, msg: 'Inductance must be positive.' } },
    { key: 'r', name: 'RESISTANCE', quantity: 'impedance', meaning: 'impedance:resistor', placeholder: '10000', help: 'The resistor’s value in the RC filter or timing circuit.', positive: true, warn: { test: (x) => x <= 0, msg: 'Resistance must be positive.' } },
  ],
  functions: [
    {
      key: 'seriesR',
      name: 'Series resistance',
      inputs: ['rlist'],
      formula: 'Rtotal = R1 + R2 + …',
      plainFormula: 'The total resistance equals the sum of all the series resistances.',
      explain:
        'In series the same current passes through every resistor, so their resistances simply add. The total is never smaller than the largest resistor; with two or more non-zero resistors it is larger.',
      keySymbols: ['R', 'x₁'],
      compute: (v) => {
        const rs = arr(v.rlist);
        return [{ label: 'TOTAL RESISTANCE', value: rs.reduce((a, b) => a + b, 0), quantity: 'impedance', meaning: 'impedance:resistor' }];
      },
      steps: (v) => {
        const rs = arr(v.rlist);
        const sum = rs.reduce((a, b) => a + b, 0);
        return [
          `In series the same current passes through every resistor, so their resistances simply add.`,
          `Rtotal = ${rs.map((r) => fmt(r)).join(' + ')} = ${fmt(sum)} Ω.`,
        ];
      },
    },
    {
      key: 'parallelR',
      name: 'Parallel resistance',
      inputs: ['rlist'],
      formula: '1/Rtotal = 1/R1 + 1/R2 + …',
      plainFormula:
        'The reciprocal of the total resistance equals the sum of the reciprocals of each resistance.',
      explain:
        'In parallel each resistor opens another path for current, so conductances (reciprocals) add. With two or more branches the combined value is LESS than the smallest one — two 8 Ω speakers in parallel are 4 Ω, not 16.',
      keySymbols: ['/', 'R', 'x₁'],
      compute: (v) => {
        const rs = arr(v.rlist);
        const recip = rs.reduce((a, b) => a + 1 / b, 0);
        return [{ label: 'TOTAL RESISTANCE', value: 1 / recip, quantity: 'impedance', meaning: 'impedance:resistor' }];
      },
      steps: (v) => {
        const rs = arr(v.rlist);
        const recip = rs.reduce((a, b) => a + 1 / b, 0);
        // A 0 Ω branch has no reciprocal to add (audit R2, 2026-10-23): the
        // steps printed "1/0 = — S" and "1 ÷ — = 0 Ω". Said in words.
        if (rs.some((r) => r === 0)) {
          return [
            `A 0 Ω branch is a short circuit: it carries all the current, so the whole parallel group is 0 Ω.`,
          ];
        }
        if (rs.length === 1) {
          return [
            `With one resistor there is nothing in parallel, so the total is just that resistor: ${fmt(rs[0]!)} Ω. Add more values to combine them.`,
          ];
        }
        return [
          `In parallel each resistor opens another path for current, so CONDUCTANCES (reciprocals) add.`,
          `1/Rtotal = ${rs.map((r) => `1/${fmt(r)}`).join(' + ')} = ${fmt(recip)} S (siemens, the unit of conductance).`,
          `Rtotal = 1 ÷ ${fmt(recip)} = ${fmt(1 / recip)} Ω — LESS than the smallest branch (${fmt(Math.min(...rs))} Ω here), as it always is with two or more.`,
        ];
      },
    },
    {
      key: 'divider',
      name: 'Voltage divider',
      inputs: ['vin', 'r1', 'r2'],
      formula: 'Vout = Vin · R2 / (R1 + R2)',
      plainFormula: 'The output voltage equals the input voltage times R2, divided by R1 plus R2.',
      explain:
        'The input voltage splits across two resistors in proportion to their values, and the output is R2’s share. This circuit is inside every passive pad and volume pot. It assumes no load; whatever the output feeds sits in parallel with R2 and lowers the real output.',
      keySymbols: ['·', 'R', '/', 'x₁'],
      note: 'UNLOADED divider — whatever the output feeds sits in parallel with R2 and lowers the real Vout.',
      compute: (v) => {
        const vin = n(v.vin);
        const r1 = n(v.r1);
        const r2 = n(v.r2);
        const vout = (vin * r2) / (r1 + r2);
        return [
          { label: 'OUTPUT VOLTAGE', value: vout, quantity: 'voltage' },
          // From the resistors, not Vout ÷ Vin (hunt 7, 2026-10-03): the divider's
          // attenuation does not depend on the input, but 0 V in made it 0 ÷ 0 —
          // "ATTENUATION —" beside a real ratio. Identical for any other Vin.
          // A MAGNITUDE (audit R2, 2026-10-23): "−6.021 dB of attenuation" was a
          // double negative — a negative attenuation is a gain.
          { label: 'ATTENUATION', value: 20 * log10((r1 + r2) / r2), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const vin = n(v.vin);
        const r1 = n(v.r1);
        const r2 = n(v.r2);
        const vout = (vin * r2) / (r1 + r2);
        return [
          `The input voltage splits across R1 and R2 in proportion to their resistances; the output is R2’s share.`,
          `Vout = ${fmt(vin)} × ${fmt(r2)} ÷ (${fmt(r1)} + ${fmt(r2)}) = ${fmt(vin)} × ${fmt(r2 / (r1 + r2))} = ${fmt(vout)} V.`,
          `That is ${fmt(20 * log10((r1 + r2) / r2))} dB of attenuation — this circuit is inside every passive pad and volume pot.`,
        ];
      },
    },
    {
      key: 'xc',
      name: 'Capacitive reactance',
      inputs: ['f', 'cap'],
      formula: 'Xc = 1 / (2π · f · C)',
      plainFormula:
        'The capacitive reactance equals one divided by two pi times the frequency times the capacitance.',
      explain:
        'How much a capacitor “resists” AC at a frequency. Reactance falls as frequency rises, so a capacitor passes highs and blocks lows. That is why capacitors are used in high-pass filters and to feed tweeters. Reactance is meaningless without its frequency.',
      keySymbols: ['/', 'π', '·', 'f'],
      note: 'C entered in µF; converted to farads (×10⁻⁶) before computing.',
      compute: (v) => {
        const C = n(v.cap) * 1e-6;
        return [{ label: 'CAPACITIVE REACTANCE', value: 1 / (TWO_PI * n(v.f) * C), quantity: 'impedance' }];
      },
      steps: (v) => {
        const f = n(v.f);
        const uf = n(v.cap);
        const C = uf * 1e-6;
        return [
          `Convert to base units first: ${fmt(uf)} µF = ${fmt(C)} F.`,
          `Xc = 1 ÷ (2π × ${fmt(f)} × ${fmt(C)}) = ${fmt(1 / (TWO_PI * f * C))} Ω.`,
          `Reactance FALLS as frequency rises — capacitors pass highs and block lows, which is why they are used in high-pass filters and to feed tweeters.`,
        ];
      },
    },
    {
      key: 'xl',
      name: 'Inductive reactance',
      inputs: ['f', 'ind'],
      formula: 'XL = 2π · f · L',
      plainFormula: 'The inductive reactance equals two pi times the frequency times the inductance.',
      explain:
        'How much an inductor “resists” AC at a frequency — the mirror image of a capacitor. Reactance RISES with frequency, so an inductor passes lows and blocks highs, which is why inductors feed woofers in passive crossovers.',
      keySymbols: ['π', '·', 'f'],
      note: 'L entered in mH; converted to henries (×10⁻³) before computing.',
      compute: (v) => {
        const L = n(v.ind) * 1e-3;
        return [{ label: 'INDUCTIVE REACTANCE', value: TWO_PI * n(v.f) * L, quantity: 'impedance' }];
      },
      steps: (v) => {
        const f = n(v.f);
        const mh = n(v.ind);
        const L = mh * 1e-3;
        return [
          `Convert to base units first: ${fmt(mh)} mH = ${fmt(L)} H.`,
          `XL = 2π × ${fmt(f)} × ${fmt(L)} = ${fmt(TWO_PI * f * L)} Ω.`,
          `Reactance RISES with frequency — the mirror image of a capacitor, which is why inductors feed woofers in passive crossovers.`,
        ];
      },
    },
    {
      key: 'rcCutoff',
      name: 'RC cutoff frequency',
      inputs: ['r', 'cap'],
      formula: 'fc = 1 / (2π · R · C)',
      plainFormula:
        'The cutoff frequency equals one divided by two pi times the resistance times the capacitance.',
      explain:
        'The −3 dB corner of a first-order RC filter, where the capacitor’s reactance equals the resistance and the output sits 3 dB down. Whether it is high-pass or low-pass depends only on whether the output is taken across the resistor or the capacitor. The filter rolls off at a gentle 6 dB/octave; it is not a brick wall.',
      keySymbols: ['/', 'π', '·', 'R'],
      note: 'The −3 dB corner of a first-order RC filter (6 dB/octave slope). C entered in µF.',
      compute: (v) => {
        const C = n(v.cap) * 1e-6;
        return [{ label: 'CUTOFF FREQUENCY (−3 dB)', value: 1 / (TWO_PI * n(v.r) * C), quantity: 'frequency', meaning: 'frequency:point' }];
      },
      steps: (v) => {
        const R = n(v.r);
        const uf = n(v.cap);
        const C = uf * 1e-6;
        const fc = 1 / (TWO_PI * R * C);
        return [
          `${fmt(uf)} µF = ${fmt(C)} F.`,
          `fc = 1 ÷ (2π × ${fmt(R)} × ${fmt(C)}) = ${fmt(fc)} Hz — the frequency where Xc equals R and the output sits 3 dB down.`,
          `Whether this corner is a high-pass or low-pass depends only on whether you take the output across the resistor or the capacitor.`,
        ];
      },
    },
    {
      key: 'rcTau',
      name: 'RC time constant',
      inputs: ['r', 'cap'],
      formula: 'τ = R · C',
      plainFormula: 'The time constant equals the resistance times the capacitance.',
      explain:
        'In one time constant a capacitor charges to 63.2% of the applied voltage (or discharges to 36.8%), and is about 99% settled after five. The same τ sets the attack and release feel of analog dynamics circuits.',
      keySymbols: ['τ', '·', 'R'],
      note: 'C entered in µF; result shown in milliseconds.',
      compute: (v) => {
        const tau = n(v.r) * n(v.cap) * 1e-6;
        return [
          { label: 'TIME CONSTANT τ', value: tau, quantity: 'time', meaning: 'time:tau', unit: 'ms' },
          { label: 'MEANING', text: 'In one τ the capacitor charges to 63.2% of the applied voltage (or discharges to 36.8%); it is ~99% settled after 5τ.' },
        ];
      },
      steps: (v) => {
        const R = n(v.r);
        const uf = n(v.cap);
        const tau = R * uf * 1e-6;
        return [
          `τ = R × C = ${fmt(R)} Ω × ${fmt(uf * 1e-6)} F = ${fmt(tau)} s = ${fmt(tau * 1000)} ms.`,
          `One time constant is the 63.2% charge mark — the same τ that sets attack/release feel in analog dynamics circuits.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 4 · Q · Bandwidth · Band Edges
// ---------------------------------------------------------------------------

/** D53 (owner 2026-11-05): a typed Q outside 0.1 to 100 is refused in words;
 *  a Q of 0.0001 printed "26.6 octaves". */
const refuseQ = (q: number): string | null => (outsideLimit(q, CALC_LIMITS.q) ? Q_OUTSIDE_LIMIT : null);

/** Exact geometric −3 dB band edges for a given center and Q. */
function bandEdges(fc: number, q: number): { f1: number; f2: number } {
  const root = Math.sqrt(1 + 1 / (4 * q * q));
  return { f1: fc * (root - 1 / (2 * q)), f2: fc * (root + 1 / (2 * q)) };
}

const WS_QBW: Workspace = {
  id: 'qbw',
  name: 'Q · Bandwidth · Band Edges',
  tagline: 'Filter width — Q, Hz, octaves, and where the edges really sit',
  section: 'filters',
  intro:
    'This tool shows what a filter’s Q knob actually means: the ratio of center frequency to bandwidth. It also gives the ' +
    'exact −3 dB edge frequencies (set at equal RATIOS above and below the center, not equal distances in hertz) and ' +
    'the width in octaves, which matches how wide the band looks on an EQ plot.',
  whyItMatters:
    'Every parametric EQ move is also a choice of width. It helps to know that Q 1.41 ≈ one octave, that the ' +
    'edges of a band sit at fc·(√(1+1/4Q²) ± 1/2Q) rather than fc ± BW/2, and how far a bell ' +
    'audibly reaches. Then a cut meant to stop feedback stays narrow and does not accidentally hollow ' +
    'out a vocal.',
  example:
    'A bell at fc = 1 kHz with Q = 1.41: BW = 1000 ÷ 1.41 ≈ 709 Hz, and the exact edges land ' +
    'at ≈ 706 Hz and ≈ 1.416 kHz — a hair over one octave wide (log2(1415.6/706.4) ≈ 1.003). Note the ' +
    'edges are NOT 1000 ± 355: they are placed so that f1 × f2 = fc², keeping the band symmetric ' +
    'on a logarithmic (musical) axis.',
  mistakes: [
    'Placing the edges at fc ± BW/2 — the true −3 dB edges are geometric (f1·f2 = fc²), so the band extends further in Hz above center than below.',
    'Comparing Q numbers across EQ brands as if they were standardized — some derive Q from different bandwidth definitions (or change width with gain), so Q 2 on one unit is not Q 2 on another.',
    'Using a narrow-Q cut to fix a broad tonal problem — a wide resonance needs a wide filter; stacking narrow notches just makes the response lumpy.',
    'Assuming the filter stops mattering outside f1–f2 — on a bell, these edges are the −3 dB points of the matching bandpass shape, not points 3 dB below the bell’s peak. At the edges a big boost still has most of its height, so at high gains the audible reach goes well past them.',
    'Confusing constant-Q with proportional-Q behavior (width that stays fixed vs. width that narrows as you boost or cut more) when copying settings between plugins — the same numbers can produce different curves.',
  ],
  warnings:
    'The −3 dB edge convention here matches the standard bandpass definition. EQ makers do not ' +
    'all agree: some define bandwidth at the half-gain points or vary Q with gain, so treat Q ' +
    'values from different products as approximations of each other, not equivalents.',
  glossary: ['Q factor', 'Bandwidth', 'Center frequency', 'Octave', 'Parametric EQ', 'Filter'],
  fields: [
    { key: 'fc', name: 'CENTER FREQUENCY', quantity: 'frequency', meaning: 'frequency:point', placeholder: '1000', help: 'The frequency at the middle (geometric mean) of the band.', positive: true, warn: { test: (x) => x <= 0, msg: 'Center frequency must be positive.' } },
    { key: 'q', name: 'Q', quantity: 'number', meaning: 'number:q-filter', nonNegative: true, placeholder: '1.41', help: 'Quality factor: fc ÷ bandwidth. Higher Q = narrower band.', positive: true, warn: { test: (x) => x <= 0, msg: 'Q must be positive.' } },
    { key: 'bw', name: 'BANDWIDTH', quantity: 'frequency', meaning: 'frequency:bandwidth', placeholder: '709', help: 'Width between the −3 dB edge frequencies.', positive: true, warn: { test: (x) => x <= 0, msg: 'Bandwidth must be positive.' } },
    { key: 'noct', name: 'WIDTH IN OCTAVES', quantity: 'number', meaning: 'number:octaves', nonNegative: true, placeholder: '1', help: 'Bandwidth expressed as octaves between the edges: N = log2(f2/f1).', positive: true, warn: { test: (x) => x <= 0, msg: 'Octave width must be positive.' } },
    { key: 'gain', name: 'GAIN', quantity: 'db', signed: true, placeholder: '9', help: 'Boost (+) or cut (−) at the center of the parametric bell.' },
    { key: 'flo', name: 'LOWER FREQUENCY', quantity: 'frequency', meaning: 'frequency:edge:low', placeholder: '100', help: 'The bottom of the range whose logarithmic (musical) center you want.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be positive.' } },
    { key: 'fhi', name: 'UPPER FREQUENCY', quantity: 'frequency', meaning: 'frequency:edge:high', placeholder: '400', help: 'The top of the range whose logarithmic (musical) center you want.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be positive.' } },
  ],
  functions: [
    {
      key: 'geoCenter',
      name: 'Center frequency between two frequencies',
      inputs: ['flo', 'fhi'],
      formula: 'fc = √(f₁ · f₂) — the GEOMETRIC mean',
      plainFormula:
        'The center frequency equals the square root of the two frequencies multiplied together — their geometric mean.',
      explain:
        'Frequency is heard logarithmically, so the musical middle of two frequencies is their geometric mean, not their arithmetic average. The center of 100 Hz and 400 Hz is 200 Hz — one octave from each — not 250. That is why the band edges of a parametric EQ are geometric and 1/3-octave bands are spaced by a constant ratio.',
      keySymbols: ['f', '√', '·', 'x₁'],
      note: 'Frequency is heard logarithmically, so the musical middle of two frequencies is their geometric mean, not their arithmetic average.',
      compute: (v) => {
        const a = Math.min(n(v.flo), n(v.fhi));
        const b = Math.max(n(v.flo), n(v.fhi));
        const fc = Math.sqrt(a * b);
        const bw = b - a;
        return [
          { label: 'CENTER FREQUENCY (geometric)', value: fc, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'ARITHMETIC AVERAGE (for contrast)', value: (a + b) / 2, quantity: 'frequency', chainable: false },
          { label: 'WIDTH IN OCTAVES', value: log2(b / a), quantity: 'number', meaning: 'number:octaves', chainable: false },
          { label: 'BANDWIDTH', value: bw, quantity: 'frequency', meaning: 'frequency:bandwidth', chainable: false },
          // The same frequency twice is a band of no width (hunt 10, 2026-10-03):
          // Q = fc ÷ 0 printed "Q OF THIS BAND —" beside BANDWIDTH 0 Hz. Said in
          // words, as the comb's "no path difference" rows are.
          bw > 0
            ? { label: 'Q OF THIS BAND', value: fc / bw, quantity: 'number', chainable: false }
            : { label: 'Q OF THIS BAND', text: 'The two frequencies are the same, so this band has no width — Q (center ÷ bandwidth) has no value for a band 0 Hz wide.' },
        ];
      },
      steps: (v) => {
        const a = Math.min(n(v.flo), n(v.fhi));
        const b = Math.max(n(v.flo), n(v.fhi));
        const fc = Math.sqrt(a * b);
        return [
          `The center is the GEOMETRIC mean: fc = √(f₁ × f₂) = √(${fmt(a)} × ${fmt(b)}) = √${fmt(a * b)} = ${fmt(fc)} Hz.`,
          a === b
            ? `Both frequencies are ${fmt(a)} Hz, so the plain average and the geometric center are the same.`
            : `The plain average would be (${fmt(a)} + ${fmt(b)}) ÷ 2 = ${fmt((a + b) / 2)} Hz — but that sits above the musical middle, toward the higher frequency.`,
          `Example: the musical center of 100 Hz and 400 Hz is 200 Hz (one octave up from 100, one octave down from 400), not 250 Hz.`,
          `That is why the band edges of a parametric EQ are geometric around fc, and why 1/3-octave bands are spaced by a constant RATIO, not a constant number of Hz.`,
        ];
      },
    },
    {
      key: 'bwFromQ',
      name: 'Bandwidth & band edges from Q',
      inputs: ['fc', 'q'],
      formula: 'BW = fc / Q; f1,f2 = fc·(√(1+1/4Q²) ∓ 1/2Q)',
      plainFormula:
        'The bandwidth equals the center frequency over Q; the edges equal the center times the square root of one plus one over four Q squared, minus or plus one over two Q.',
      explain:
        'What a Q knob means: bandwidth is center frequency over Q, and the −3 dB edges sit geometrically around the center (their product equals the center squared), not at center ± half-bandwidth. So the band extends further in Hz above the center than below.',
      keySymbols: ['/', 'Q', '·', '√', 'x²', 'x₁'],
      refuse: (v) => refuseQ(n(v.q)),
      compute: (v) => {
        const fc = n(v.fc);
        const q = n(v.q);
        const { f1, f2 } = bandEdges(fc, q);
        return [
          { label: 'BANDWIDTH', value: fc / q, quantity: 'frequency', meaning: 'frequency:bandwidth' },
          { label: 'LOWER EDGE f₁ (−3 dB)', value: f1, quantity: 'frequency', meaning: 'frequency:edge:low' },
          { label: 'UPPER EDGE f₂ (−3 dB)', value: f2, quantity: 'frequency', meaning: 'frequency:edge:high' },
          { label: 'WIDTH IN OCTAVES', value: log2(f2 / f1), quantity: 'number', meaning: 'number:octaves', chainable: false },
        ];
      },
      steps: (v) => {
        const fc = n(v.fc);
        const q = n(v.q);
        const { f1, f2 } = bandEdges(fc, q);
        const root = Math.sqrt(1 + 1 / (4 * q * q));
        return [
          `BW = fc ÷ Q = ${fmt(fc)} ÷ ${fmt(q)} = ${fmt(fc / q)} Hz.`,
          `The edges are placed geometrically: √(1 + 1/(4Q²)) = √(1 + ${fmt(1 / (4 * q * q))}) = ${fmt(root)} and 1/(2Q) = ${fmt(1 / (2 * q))}.`,
          `f₁ = ${fmt(fc)} × (${fmt(root)} − ${fmt(1 / (2 * q))}) = ${fmt(f1)} Hz; f₂ = ${fmt(fc)} × (${fmt(root)} + ${fmt(1 / (2 * q))}) = ${fmt(f2)} Hz.`,
          `Check: f₁ × f₂ = ${fmt(f1 * f2)} = fc² (${fmt(fc * fc)}) — the center is the GEOMETRIC mean of the edges, which is why they are not fc ± BW/2.`,
        ];
      },
    },
    {
      key: 'qFromBw',
      name: 'Q from bandwidth (reverse)',
      inputs: ['fc', 'bw'],
      formula: 'Q = fc / BW',
      plainFormula: 'The Q equals the center frequency divided by the bandwidth.',
      explain:
        'The reverse: Q is simply the ratio of center frequency to bandwidth — a wider band is a lower Q. It also places the geometric −3 dB edges, which sit at equal ratios above and below the center, not at equal distances in hertz.',
      keySymbols: ['Q', '/'],
      compute: (v) => {
        const fc = n(v.fc);
        const q = fc / n(v.bw);
        const { f1, f2 } = bandEdges(fc, q);
        return [
          { label: 'Q', value: q, quantity: 'number', meaning: 'number:q-filter' },
          { label: 'LOWER EDGE f₁ (−3 dB)', value: f1, quantity: 'frequency', meaning: 'frequency:edge:low', chainable: false },
          { label: 'UPPER EDGE f₂ (−3 dB)', value: f2, quantity: 'frequency', meaning: 'frequency:edge:high', chainable: false },
        ];
      },
      steps: (v) => {
        const fc = n(v.fc);
        const bw = n(v.bw);
        const q = fc / bw;
        const { f1, f2 } = bandEdges(fc, q);
        return [
          `Q = fc ÷ BW = ${fmt(fc)} ÷ ${fmt(bw)} = ${fmt(q)}.`,
          `That Q puts the −3 dB edges at ${fmt(f1)} Hz and ${fmt(f2)} Hz — geometric around ${fmt(fc)} Hz, not ${fmt(fc)} ± ${fmt(bw / 2)}.`,
        ];
      },
    },
    {
      key: 'octFromQ',
      name: 'Octave width from Q',
      inputs: ['q'],
      formula: 'N = log2(f2 / f1) — using the exact edges',
      plainFormula:
        'The width in octaves equals the base-two log of the ratio of the upper edge to the lower edge.',
      explain:
        'Turns a Q into a width in octaves, which matches how wide the band looks on an EQ plot. Octave width depends only on the edge ratio, so the center frequency cancels out entirely: Q 1.41 is about one octave everywhere.',
      keySymbols: ['/', 'x₁'],
      refuse: (v) => refuseQ(n(v.q)),
      compute: (v) => {
        const q = n(v.q);
        const { f1, f2 } = bandEdges(1000, q); // any fc — the octave width depends only on Q
        return [
          { label: 'WIDTH IN OCTAVES', value: log2(f2 / f1), quantity: 'number', meaning: 'number:octaves' },
          { label: 'EDGE RATIO f₂/f₁', value: f2 / f1, quantity: 'ratio', chainable: false },
        ];
      },
      steps: (v) => {
        const q = n(v.q);
        const { f1, f2 } = bandEdges(1000, q);
        return [
          `Octave width depends only on the edge RATIO, so the center frequency cancels out entirely.`,
          `With Q = ${fmt(q)} the exact edges span a ratio of f₂/f₁ = ${fmt(f2 / f1)}.`,
          `N = log2(${fmt(f2 / f1)}) = ${fmt(log2(f2 / f1))} ${fmt(log2(f2 / f1)) === '1' ? 'octave' : 'octaves'}.`,
        ];
      },
    },
    {
      key: 'qFromOct',
      name: 'Q from octave width (reverse)',
      inputs: ['noct'],
      formula: 'Q = √(2^N) / (2^N − 1)',
      plainFormula:
        'The Q equals the square root of two raised to the octave width, divided by one less than two raised to that width.',
      explain:
        'The reverse: the Q for a target octave width. It raises two to the octave count to get the edge ratio, then works out Q from that ratio. Handy values to remember: one octave is Q ≈ 1.41, one-third octave Q ≈ 4.32, two octaves Q ≈ 0.67.',
      keySymbols: ['√', 'x²', '/', '−'],
      // 2^N overflows past ~1024 octaves (audit R2, 2026-10-23): the generic
      // "check for zeros" error named the wrong cause.
      refuse: (v) =>
        Number.isFinite(Math.pow(2, n(v.noct)))
          ? null
          : 'A band that wide has no usable Q — it is far wider than the whole range of hearing (about 10 octaves). Enter a narrower width.',
      compute: (v) => {
        const N = n(v.noct);
        const pw = Math.pow(2, N);
        return [{ label: 'Q', value: Math.sqrt(pw) / (pw - 1), quantity: 'number', meaning: 'number:q-filter' }];
      },
      steps: (v) => {
        const N = n(v.noct);
        const pw = Math.pow(2, N);
        const q = Math.sqrt(pw) / (pw - 1);
        return [
          `First raise 2 to the octave width: 2^${fmt(N)} = ${fmtNotWhole(pw)} — the ratio between the band edges.`,
          `Q = √(2^N) ÷ (2^N − 1) = √${fmtNotWhole(pw)} ÷ ${fmt(pw - 1)} = ${fmtNotWhole(Math.sqrt(pw))} ÷ ${fmt(pw - 1)} = ${fmt(q)}.`,
          `Handy values to remember: 1 octave is Q ≈ 1.41; 1/3 octave is Q ≈ 4.32; 2 octaves is Q ≈ 0.67.`,
        ];
      },
    },
    {
      key: 'paramReach',
      name: 'Parametric band reach',
      inputs: ['fc', 'q', 'gain'],
      formula: 'f1–f2 from fc & Q; audibility widens with |gain|',
      plainFormula:
        'The affected range runs from the lower edge to the upper edge set by the center frequency and Q; the audible reach widens as the absolute gain grows.',
      explain:
        'The −3 dB edges describe the bandpass shape, but a bell’s audible footprint grows with gain, because its sloping sides (the skirts) flatten out only gradually. When sweeping for a problem frequency, listen past the calculated edges before deciding the filter is missing it.',
      keySymbols: ['| |', 'x₁'],
      note: 'The −3 dB edges describe the bandpass shape; a bell’s AUDIBLE footprint grows with gain.',
      refuse: (v) => refuseQ(n(v.q)),
      compute: (v) => {
        const fc = n(v.fc);
        const q = n(v.q);
        const g = n(v.gain);
        const { f1, f2 } = bandEdges(fc, q);
        return [
          { label: 'AFFECTED RANGE — LOWER f₁', value: f1, quantity: 'frequency', meaning: 'frequency:edge:reach-low' },
          { label: 'AFFECTED RANGE — UPPER f₂', value: f2, quantity: 'frequency', meaning: 'frequency:edge:reach-high' },
          { label: 'WIDTH IN OCTAVES', value: log2(f2 / f1), quantity: 'number', meaning: 'number:octaves', chainable: false },
          {
            label: 'AUDIBLE REACH',
            // 0 dB of gain changes nothing (calc check A, 2026-10-03): it read "a 0 dB
            // boost is still audibly shifting energy beyond …" — words the maths denies.
            text:
              g === 0
                ? `At 0 dB of gain the bell is flat — it changes nothing, inside or beyond ${fmt(f1)}–${fmt(f2)} Hz. ` +
                  `The edges show how wide a boost or cut at this Q would be.`
                : `The band edges mark the −3 dB points of the shape, but a ${g >= 0 ? 'boost' : 'cut'} of ${fmt(Math.abs(g))} dB ` +
                  `still changes the level beyond ${fmt(f1)}–${fmt(f2)} Hz. ` +
                  `The sides of the bell flatten out only gradually, and the bigger the boost or cut, the further past ` +
                  `the −3 dB points you can hear it.`,
          },
        ];
      },
      steps: (v) => {
        const fc = n(v.fc);
        const q = n(v.q);
        const g = n(v.gain);
        const { f1, f2 } = bandEdges(fc, q);
        return [
          `Edges from fc and Q: f₁ = ${fmt(f1)} Hz, f₂ = ${fmt(f2)} Hz (width in octaves: ${fmt(log2(f2 / f1))}; f₁·f₂ = fc²).`,
          g === 0
            ? `At 0 dB of gain the bell does nothing — set a boost or cut before listening for its reach.`
            : `With this ${g >= 0 ? 'boost' : 'cut'} (${fmt(g)} dB), expect the change to be audible somewhat beyond that range. When sweeping for a problem frequency, listen past the calculated edges before deciding the filter is missing it.`,
        ];
      },
    },
  ],
};

export const WORKSPACES_LEVELS: Workspace[] = [WS_LEVEL, WS_OHMS, WS_ELECTRONICS, WS_QBW];
