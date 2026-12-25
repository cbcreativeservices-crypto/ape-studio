/**
 * Workspaces — Mics & RF, SECOND TIER (owner buildout 2026-08-07):
 * Stereo-Mic Geometry · Mic Sensitivity Converter · RF & Link Budget.
 * Section 'mics'. Same pattern as wave.ts.
 *
 * RF frequency is entered in MHz through a numeric field (converted to Hz in
 * compute) rather than adding MHz to the audio frequency picker.
 */
import type { Workspace } from '../calcTypes';
import { AIR_TEMP_FIELD, DBU_REF_V, fmt, MIC_SENS_DBV_FIELD, MIC_SENS_FIELD, P_REF_PA, SPL_INPUT_RANGE, speedOfSoundAir } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

/** Owner decision 2026-10-23 (item 7, D53): RF powers outside the span of
 *  real wireless gear are refused in words — a 10,000,000 dBm transmitter
 *  printed a "1.000e7 dB" link margin. */
const RF_TX_FIELD = {
  range: [-30, 50] as const,
  rangeMsg: 'TRANSMIT POWER must be from −30 to +50 dBm (1 µW to 100 W) — the span of real transmitters; wireless mics sit around +10 to +20 dBm. Check the value you entered.',
};
const RF_RX_SENS_FIELD = {
  range: [-130, -20] as const,
  rangeMsg: 'RECEIVER SENSITIVITY must be from −130 to −20 dBm — the span of real receivers; wireless mic receivers sit around −90 to −105 dBm. Check the spec sheet value.',
};
const DEG = Math.PI / 180;

/** Speed of light in vacuum, m/s — exact by the SI definition of the metre. */
const C_LIGHT = 299792458;
/** The free-space path loss constant for d in metres and f in hertz:
 *  FSPL = 20·log₁₀(d) + 20·log₁₀(f) + 20·log₁₀(4π/c), and −20·log₁₀(4π/c) =
 *  147.552 dB. It was the rounded 147.56 (calc hunt 12, 2026-10-04, D53): every
 *  path loss, received power and link margin came out 0.008 dB off, and the
 *  steps showed a constant that is not the one the physics gives. */
const FSPL_K_DB = -20 * Math.log10((4 * Math.PI) / C_LIGHT);
/** The constant as the formula / steps text writes it ("147.55"). */
const FSPL_K_TXT = fmt(FSPL_K_DB, 5);
const fsplDb = (distM: number, fHz: number) => 20 * Math.log10(distM) + 20 * Math.log10(fHz) - FSPL_K_DB;
/**
 * FRIIS HOLDS ONLY IN THE FAR FIELD (calc accuracy audit, 2026-10-04, D53).
 * FSPL = 20·log₁₀(4πd/λ) goes NEGATIVE — a "path gain" — once d < λ/4π: 1 cm
 * at 550 MHz printed a path loss of −12.7 dB and a received power ABOVE the
 * transmitter's. Inside about one wavelength the antennas are in each other's
 * near field, where the formula does not apply (Balanis, Antenna Theory,
 * §2.2.4). Refused in words, naming only the inputs and the wavelength.
 */
export function friisNearField(distM: number, fHz: number): string | null {
  const lambda = C_LIGHT / fHz;
  return distM < lambda
    ? `${fmt(distM)} m is closer than one wavelength (${fmt(lambda * 100)} cm at ${fmt(fHz / 1e6)} MHz). The free-space path loss formula holds only in the far field, with the antennas at least about a wavelength apart; this close, the antennas are in each other’s near field, and under about a twelfth of a wavelength the formula would even show a gain. Enter a distance of at least ${fmt(lambda)} m.`
    : null;
}

/** Both mics hear the source at the same instant — the mono sum has no comb. */
const NO_ARRIVAL_DIFFERENCE =
  'With no path difference, there are no comb-filter nulls: the source reaches both mics at the same instant (dead center, or no spacing), so summing them to mono simply adds the two in step.';

const STEREOMIC: Workspace = {
  id: 'stereomic',
  name: 'Stereo-Mic Geometry',
  tagline: 'Spacing, arrival delay & the 3:1 rule',
  section: 'mics',
  reportPrefix: 'STEREO',
  intro:
    'Spaced microphones hear an off-axis source at slightly different times, and that delay is what ' +
    'builds the stereo image. If you mix the mics to mono, the same delay causes comb filtering, a row of dips (nulls) in the frequency response. Enter the ' +
    'spacing and the source angle to see the arrival delay and where the first comb null lands.',
  whyItMatters:
    'It is the math behind AB, ORTF, and the classic 3:1 rule for multi-mic setups. Time-of-arrival ' +
    'delay creates width but risks mono comb filtering; the 3:1 rule keeps bleed between two spot ' +
    'mics low, so any comb filtering is shallow and hard to hear when the mics are summed.',
  example:
    'A 40 cm spaced pair, source 30° off-center (20 °C): path difference = 0.40·sin30° = 0.20 m, so ' +
    'Δt ≈ 0.58 ms and the first mono comb null sits at c/(2·0.20) ≈ 858 Hz.',
  mistakes: [
    'Spacing mics wide for "more stereo" then summing to mono — the arrival delay comb-filters the sound.',
    'Ignoring the 3:1 rule — a second mic should be at least 3× as far from the first mic as the first is from its source, or the bleed causes comb filtering in the mix.',
    'Forgetting the angle matters — a source dead center has zero delay; the comb only appears as the source moves off-axis.',
  ],
  warnings:
    'Geometric time-of-arrival model: path difference = spacing·sin(angle); Δt = path/c; first comb ' +
    'null = c/(2·path). Real polar patterns, diffraction, and room reflections shift the audible ' +
    'result; this is the direct-path geometry only.',
  glossary: ['Stereo', 'Comb Filtering', 'Microphone (Mic)', 'Phase', 'Polar Pattern'],
  fields: [
    { key: 'spacing', name: 'MIC SPACING', quantity: 'length', defaultUnit: 'cm', placeholder: '40', help: 'Distance between the two microphone capsules.', positive: true, warn: { test: (x) => x <= 0, msg: 'Spacing must be greater than zero.' } },
    { key: 'angle', name: 'SOURCE ANGLE', quantity: 'angle', signed: true, placeholder: '30', help: 'Angle of the source off the array’s center line.', warn: { test: (x) => x < 0 || x > 90, msg: 'Use 0–90° off center.' } },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Sets the speed of sound; warmer air carries sound faster.' },
    { key: 'micDist', name: 'MIC-TO-SOURCE DISTANCE', quantity: 'length', meaning: 'length:path', placeholder: '0.3', help: 'Distance from a spot mic to its source, for the 3:1 rule.', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'pathDelay',
      name: 'Arrival delay & first comb null',
      primaryResultLabel: 'ARRIVAL DELAY Δt',
      inputs: ['spacing', 'angle', 'temp'],
      formula: 'path = spacing·sin(θ); Δt = path/c; null = c/(2·path)',
      plainFormula:
        'The path difference equals the mic spacing times the sine of the source angle; the arrival delay equals that path divided by the speed of sound; and the first mono comb null is the speed of sound divided by twice the path difference.',
      explain:
        'Spaced mics hear an off-axis source at slightly different times. That delay builds the stereo image, but it causes comb filtering when the mics are summed to mono. This finds the extra distance to the farther mic, the arrival delay it creates, and the first cancellation frequency when the two mics are mixed to mono.',
      keySymbols: ['θ', 'Δ', '·', '/', 'c'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        // |…| (bug pass 2, 2026-09-30): the extra distance to the FARTHER mic.
        // A source at −30° (the other side) printed a −20 cm path, a negative
        // delay and a "−858 Hz" comb null.
        const path = Math.abs(n(v.spacing) * Math.sin(n(v.angle) * DEG));
        // No path difference, no comb (hunt 7, 2026-10-03 — the Reflection Path
        // equal-paths rule of calc follow-up F4): a source dead centre (0°) or
        // zero spacing printed FIRST MONO COMB NULL "—" and "c/(2·path) = — Hz".
        if (path === 0) {
          return [
            { label: 'PATH DIFFERENCE', value: 0, quantity: 'length', meaning: 'length:pathdiff', unit: 'cm' },
            { label: 'ARRIVAL DELAY Δt', value: 0, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
            { label: 'MONO COMB FILTERING', text: NO_ARRIVAL_DIFFERENCE, refusal: true },
          ];
        }
        return [
          { label: 'PATH DIFFERENCE', value: path, quantity: 'length', meaning: 'length:pathdiff', unit: 'cm' },
          { label: 'ARRIVAL DELAY Δt', value: path / c, quantity: 'time', meaning: 'time:delay', unit: 'ms' },
          { label: 'FIRST MONO COMB NULL', value: c / (2 * path), quantity: 'frequency', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const path = Math.abs(n(v.spacing) * Math.sin(n(v.angle) * DEG));
        if (path === 0) {
          return [`c = ${fmt(c)} m/s. Path difference = |${fmt(n(v.spacing))}·sin(${fmt(n(v.angle))}°)| = 0 m.`, NO_ARRIVAL_DIFFERENCE];
        }
        return [
          `c = ${fmt(c)} m/s. Path difference = |${fmt(n(v.spacing))}·sin(${fmt(n(v.angle))}°)| = ${fmt(path)} m.`,
          `Δt = ${fmt(path)} ÷ ${fmt(c)} = ${fmt((path / c) * 1000)} ms.`,
          `Summed to mono, the first null is at c/(2·path) = ${fmt(c / (2 * path))} Hz (nulls repeat at odd multiples).`,
        ];
      },
    },
    {
      key: 'threeToOne',
      name: '3:1 rule minimum spacing',
      inputs: ['micDist'],
      formula: 'min spacing = 3 × mic-to-source distance',
      plainFormula: 'The minimum mic spacing equals three times the distance from the first mic to its source.',
      explain:
        'The 3:1 rule for multi-mic setups: place a second mic at least three times as far from the first mic as the first mic sits from its source. At that spacing the bleed arrives about 9.5 dB down. Summing the mics still causes a little comb filtering, but the dips are shallow and hard to hear.',
      keySymbols: ['×'],
      compute: (v) => {
        return [
          { label: 'MINIMUM MIC SPACING', value: 3 * n(v.micDist), quantity: 'length' },
          { label: 'BLEED LEVEL AT THAT SPACING', value: -20 * Math.log10(3), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        return [
          `Minimum spacing = 3 × ${fmt(n(v.micDist))} m = ${fmt(3 * n(v.micDist))} m.`,
          // The magnitude beside "down" (audit R2, 2026-10-23): "−9.542 dB down"
          // was a double negative that said the bleed is louder.
          `At 3× the distance the bleed arrives about ${fmt(20 * Math.log10(3))} dB down. Summing the mics still causes a little comb filtering, but the dips are shallow and hard to hear.`,
        ];
      },
    },
  ],
};

const MICSENS: Workspace = {
  id: 'micsens',
  name: 'Mic Sensitivity Converter',
  tagline: 'mV/Pa ↔︎ dBV/Pa & output at an SPL',
  section: 'mics',
  reportPrefix: 'SENS',
  intro:
    'Mic sensitivity is quoted two ways — millivolts per pascal, or decibels relative to 1 V/Pa. ' +
    'This converts between them and, given a real SPL at the capsule, tells you the output voltage ' +
    'in volts, dBu, and dBV so you can set gain with confidence.',
  whyItMatters:
    'It is how you compare a hot condenser to a low-output ribbon and predict how much preamp gain you ' +
    'need. Two mics on the same source can differ by 30–40 dB of output; sensitivity is the number ' +
    'that tells you before you plug in.',
  example:
    'A 15 mV/Pa condenser = 20·log₁₀(0.015) ≈ −36.5 dBV/Pa. At 94 dB SPL (1.0024 Pa, or about 1 Pa) it puts out ' +
    '≈ 15 mV (≈ −34.2 dBu); at 114 dB SPL (≈ 10 Pa) it swings to ≈ 150 mV.',
  mistakes: [
    'Comparing a dBV/Pa number to a mV/Pa number directly — they’re the same quantity in different units; convert first.',
    'Forgetting the reference SPL — sensitivity is quoted at 1 Pa, which is ≈ 94 dB SPL (93.98 dB SPL exactly; 94 dB SPL is 1.0024 Pa).',
    'Assuming a "more sensitive" mic is always better — high output can overload a preamp on loud sources; it’s a matching question, not a quality one.',
  ],
  warnings:
    'Definitions: dBV/Pa = 20·log₁₀(mV/Pa ÷ 1000). Pressure from SPL: p = 20µPa·10^(SPL/20); output = ' +
    'sensitivity(V/Pa)·p. dBu referenced to 0.7746 V, dBV to 1 V. These are ideal, unloaded figures: the output before a preamp input loads the mic.',
  glossary: ['Sensitivity', 'Sound Pressure Level', 'Decibel', 'Microphone (Mic)', 'dBu'],
  fields: [
    { key: 'mvpa', name: 'SENSITIVITY (mV/Pa)', quantity: 'number', meaning: 'number:mic-sens', nonNegative: true, ...MIC_SENS_FIELD('SENSITIVITY (mV/Pa)'), placeholder: '15', help: 'Output in millivolts for a 1 Pa (≈ 94 dB SPL) input.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sensitivity must be greater than zero.' } },
    { key: 'dbvpa', name: 'SENSITIVITY (dBV/Pa)', quantity: 'number', meaning: 'number:mic-sens', signed: true, ...MIC_SENS_DBV_FIELD, placeholder: '-36.5', help: 'Output in dB relative to 1 V/Pa.' },
    { key: 'spl', name: 'SOUND PRESSURE LEVEL', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_INPUT_RANGE, placeholder: '94', help: 'The SPL at the mic capsule. The output voltage is worked out for this level.', warn: { test: (x) => x < 0, msg: 'A level below 0 dB SPL is quieter than the threshold of hearing — check the value.' } },
  ],
  functions: [
    {
      key: 'mvToDb',
      name: 'mV/Pa → dBV/Pa',
      inputs: ['mvpa'],
      formula: 'dBV/Pa = 20·log₁₀(mV/Pa ÷ 1000)',
      plainFormula:
        'The sensitivity in dBV per pascal equals twenty times the base-ten logarithm of the millivolts-per-pascal figure divided by one thousand.',
      explain:
        'Mic sensitivity is quoted two ways; this converts millivolts-per-pascal into decibels relative to 1 V/Pa. Because this is a voltage ratio, the formula uses twenty times the base-ten log, and dividing by 1000 turns millivolts into volts before they are compared to the 1 V reference.',
      keySymbols: ['·', 'log₁₀', '÷'],
      compute: (v) => {
        return [{ label: 'SENSITIVITY (dBV/Pa)', value: 20 * Math.log10(n(v.mvpa) / 1000), quantity: 'number', meaning: 'number:mic-sens' }];
      },
      steps: (v) => [
        `dBV/Pa = 20·log₁₀(${fmt(n(v.mvpa))} mV ÷ 1000) = ${fmt(20 * Math.log10(n(v.mvpa) / 1000))} dBV/Pa.`,
      ],
    },
    {
      key: 'dbToMv',
      name: 'dBV/Pa → mV/Pa',
      inputs: ['dbvpa'],
      formula: 'mV/Pa = 1000 · 10^(dBV/Pa ÷ 20)',
      plainFormula:
        'The millivolts per pascal equals one thousand times ten raised to the dBV-per-pascal value divided by twenty.',
      explain:
        'The reverse conversion — from decibels relative to 1 V/Pa back to millivolts per pascal. It undoes the twenty-times-log by raising ten to the value over twenty, then multiplies by 1000 to express the result in millivolts.',
      keySymbols: ['·', 'x²', '÷'],
      // A value so low its mV/Pa underflows to 0 (or so high it overflows) is
      // refused in words, never printed as "0 mV/Pa" (audit R2, 2026-10-23).
      refuse: (v) => {
        const r = Math.pow(10, n(v.dbvpa) / 20);
        if (Number.isFinite(r) && r > 0) return null;
        return r > 0
          ? 'That sensitivity is too large to turn into mV/Pa — no microphone comes near it. Check the spec sheet value.'
          : 'That sensitivity is too far below 1 V/Pa to turn into mV/Pa — no microphone comes near it. Check the spec sheet value.';
      },
      compute: (v) => {
        return [{ label: 'SENSITIVITY (mV/Pa)', value: 1000 * Math.pow(10, n(v.dbvpa) / 20), quantity: 'number', meaning: 'number:mic-sens' }];
      },
      steps: (v) => [
        `mV/Pa = 1000 · 10^(${fmt(n(v.dbvpa))} ÷ 20) = ${fmt(1000 * Math.pow(10, n(v.dbvpa) / 20))} mV/Pa.`,
      ],
    },
    {
      key: 'outputAtSPL',
      name: 'Output voltage at an SPL',
      inputs: ['mvpa', 'spl'],
      formula: 'V = (mV/Pa ÷ 1000) · 20µPa·10^(SPL/20)',
      plainFormula:
        'The output voltage equals the sensitivity in volts per pascal (millivolts per pascal over one thousand) times the sound pressure — where the pressure is 20 micropascals times ten raised to the SPL over twenty.',
      explain:
        'Given a real SPL at the capsule, this predicts the output voltage. It turns the SPL into an actual pressure in pascals (20 µPa is the 0 dB SPL reference), then multiplies by the mic’s sensitivity in volts per pascal. The result is also shown in dBu and dBV for setting preamp gain.',
      keySymbols: ['·', '÷', 'µ', 'x²'],
      compute: (v) => {
        const sens = n(v.mvpa) / 1000; // V/Pa
        const p = P_REF_PA * Math.pow(10, n(v.spl) / 20); // Pa
        const vout = sens * p;
        return [
          { label: 'OUTPUT VOLTAGE', value: vout, quantity: 'voltage', meaning: 'voltage:rms', unit: 'mv' },
          { label: 'OUTPUT LEVEL (dBu)', value: 20 * Math.log10(vout / DBU_REF_V), quantity: 'number', chainable: false },
          { label: 'OUTPUT LEVEL (dBV)', value: 20 * Math.log10(vout), quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const sens = n(v.mvpa) / 1000;
        const p = P_REF_PA * Math.pow(10, n(v.spl) / 20);
        const vout = sens * p;
        return [
          `${fmt(n(v.spl))} dB SPL → pressure p = 20µPa·10^(${fmt(n(v.spl))}/20) = ${fmt(p)} Pa.`,
          `V = ${fmt(sens)} V/Pa × ${fmt(p)} Pa = ${fmt(vout * 1000)} mV.`,
          `That is ${fmt(20 * Math.log10(vout / DBU_REF_V))} dBu (${fmt(20 * Math.log10(vout))} dBV).`,
        ];
      },
    },
  ],
};

const RFLINK: Workspace = {
  id: 'rflink',
  name: 'RF & Link Budget',
  tagline: 'Path loss, received power & link margin',
  section: 'mics',
  reportPrefix: 'RF',
  intro:
    'Wireless mics and in-ear monitors (IEMs) need enough signal at the receiver, and the RF link budget shows whether enough gets there. Free-space path loss grows with ' +
    'distance and frequency; add the transmit power and antenna gains, subtract the loss, and ' +
    'compare the result with the receiver’s sensitivity to get your link margin. Enter frequency in MHz.',
  whyItMatters:
    'With a positive, comfortable margin, the signal holds instead of dropping out when ' +
    'someone walks behind a wall. Higher bands lose more over the same distance (UHF loses more than VHF, for example). ' +
    'Antenna gain and cable loss are two things you can control.',
  example:
    'A 550 MHz link at 50 m: FSPL = 20·log₁₀(50) + 20·log₁₀(550×10⁶) − ' + FSPL_K_TXT + ' ≈ 61.2 dB. With +10 dBm ' +
    'TX, +2 dB each antenna, and a −95 dBm receiver: Prx ≈ −47.2 dBm, which leaves ≈ 47.8 dB of margin.',
  mistakes: [
    'Budgeting for line-of-sight only — bodies, walls, and trusses add loss the free-space number ignores; keep generous margin.',
    'Forgetting higher frequencies lose more — the same distance costs more dB at 600 MHz than at 500 MHz.',
    'Ignoring cable and connector loss on antenna runs — it comes straight off both transmit and receive sides of the budget.',
  ],
  warnings:
    'Free-space (Friis) path loss only: FSPL(dB) = 20·log₁₀(4πd/λ) = 20·log₁₀(d) + 20·log₁₀(f) − ' + FSPL_K_TXT + ' ' +
    '(d in m, f in Hz; with d in km and f in MHz, the last term is + 32.45 instead). It assumes clear line of sight, ' +
    'matched polarization and the far field — distances under one wavelength are refused. Real ' +
    'environments add ground reflection, multipath, body and obstruction loss, and noise — always ' +
    'keep margin well above zero. Enter frequency in MHz; powers in dBm.',
  glossary: ['Radio Frequency', 'Wireless microphone system', 'Decibel', 'Antenna', 'Gain'],
  fields: [
    { key: 'dist', name: 'LINK DISTANCE', quantity: 'length', placeholder: '50', help: 'Transmitter-to-receiver distance.', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
    { key: 'freqMHz', name: 'FREQUENCY (MHz)', quantity: 'number', nonNegative: true, placeholder: '550', help: 'RF carrier frequency in megahertz.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be greater than zero.' } },
    { key: 'ptx', name: 'TRANSMIT POWER (dBm)', quantity: 'number', signed: true, ...RF_TX_FIELD, placeholder: '10', help: 'Transmitter output power in dBm (10 dBm = 10 mW).' },
    // dBi named on the field (audit R2, 2026-10-23): the free-space formula
    // assumes gain relative to an isotropic antenna.
    { key: 'gtx', name: 'TX ANTENNA GAIN (dBi)', quantity: 'db', signed: true, placeholder: '2', help: 'Transmit antenna gain in dBi, minus any cable loss. If a spec gives dBd, add 2.15 to get dBi.' },
    { key: 'grx', name: 'RX ANTENNA GAIN (dBi)', quantity: 'db', signed: true, placeholder: '2', help: 'Receive antenna gain in dBi, minus any cable loss. If a spec gives dBd, add 2.15 to get dBi.' },
    { key: 'rxsens', name: 'RECEIVER SENSITIVITY (dBm)', quantity: 'number', signed: true, ...RF_RX_SENS_FIELD, placeholder: '-95', help: 'The weakest signal the receiver works with, in dBm.' },
  ],
  functions: [
    {
      key: 'pathLoss',
      name: 'Free-space path loss',
      inputs: ['dist', 'freqMHz'],
      formula: `FSPL = 20·log₁₀(d) + 20·log₁₀(f) − ${FSPL_K_TXT}`,
      plainFormula:
        'The free-space path loss in dB equals twenty times the base-ten log of the distance, plus twenty times the base-ten log of the frequency, minus ' + FSPL_K_TXT + '.',
      explain:
        'Free-space (Friis) path loss — how much a radio signal weakens over a distance at a given frequency. Both distance and frequency raise the loss, so a higher band loses more over the same path; ' + FSPL_K_TXT + ' is the constant that makes it work with distance in meters and frequency in hertz. Walls and bodies add more on top.',
      keySymbols: ['·', 'log₁₀', '−', 'f'],
      compute: (v) => {
        const f = n(v.freqMHz) * 1e6;
        const near = friisNearField(n(v.dist), f);
        if (near) return [{ label: 'INSIDE THE NEAR FIELD', text: near, refusal: true }];
        const fspl = fsplDb(n(v.dist), f);
        return [
          { label: 'FREE-SPACE PATH LOSS', value: fspl, quantity: 'db' },
          { label: 'WAVELENGTH', value: C_LIGHT / f, quantity: 'length', unit: 'cm', chainable: false },
        ];
      },
      steps: (v) => {
        const f = n(v.freqMHz) * 1e6;
        const near = friisNearField(n(v.dist), f);
        if (near) return [near];
        const fspl = fsplDb(n(v.dist), f);
        return [
          `FSPL = 20·log₁₀(${fmt(n(v.dist))}) + 20·log₁₀(${fmt(f)}) − ${FSPL_K_TXT} = ${fmt(fspl)} dB.`,
          `RF wavelength = c/f = 2.998×10⁸ ÷ ${fmt(f)} ≈ ${fmt((C_LIGHT / f) * 100)} cm, which is on the scale of the antennas themselves.`,
        ];
      },
    },
    {
      key: 'budget',
      name: 'Received power & link margin',
      inputs: ['ptx', 'gtx', 'grx', 'dist', 'freqMHz', 'rxsens'],
      formula: 'Prx = Ptx + Gtx + Grx − FSPL; margin = Prx − Rx sens',
      plainFormula:
        'The received power equals the transmit power plus the transmit and receive antenna gains minus the path loss; the link margin equals the received power minus the receiver sensitivity.',
      explain:
        'The RF link budget. It adds everything that helps the signal (transmit power, both antenna gains) and subtracts the free-space path loss to get the power at the receiver, then compares that to the receiver’s sensitivity. A comfortable positive margin is what keeps a wireless mic solid when a performer walks behind an obstruction.',
      keySymbols: ['−'],
      compute: (v) => {
        const f = n(v.freqMHz) * 1e6;
        const near = friisNearField(n(v.dist), f);
        if (near) return [{ label: 'INSIDE THE NEAR FIELD', text: near, refusal: true }];
        const fspl = fsplDb(n(v.dist), f);
        const prx = n(v.ptx) + n(v.gtx) + n(v.grx) - fspl;
        return [
          { label: 'RECEIVED POWER (dBm)', value: prx, quantity: 'number', chainable: false },
          { label: 'PATH LOSS', value: fspl, quantity: 'db', chainable: false },
          { label: 'LINK MARGIN', value: prx - n(v.rxsens), quantity: 'db' },
        ];
      },
      steps: (v) => {
        const f = n(v.freqMHz) * 1e6;
        const near = friisNearField(n(v.dist), f);
        if (near) return [near];
        const fspl = fsplDb(n(v.dist), f);
        const prx = n(v.ptx) + n(v.gtx) + n(v.grx) - fspl;
        const margin = prx - n(v.rxsens);
        return [
          `FSPL at ${fmt(n(v.dist))} m / ${fmt(n(v.freqMHz))} MHz = ${fmt(fspl)} dB.`,
          `Prx = ${fmt(n(v.ptx))} + ${fmt(n(v.gtx))} + ${fmt(n(v.grx))} − ${fmt(fspl)} = ${fmt(prx)} dBm.`,
          `Margin = ${fmt(prx)} − (${fmt(n(v.rxsens))}) = ${fmt(margin)} dB. ${margin < 0 ? 'Below 0 dB the signal arrives weaker than the receiver can use, so this link will not work even in free space. Add gain or shorten the path.' : margin < 10 ? 'Under ~10 dB is risky — add gain or shorten the path.' : 'Workable free-space margin — a body can soak up 8–20 dB, so more is safer for a moving performer.'}`,
        ];
      },
    },
  ],
};

export const WORKSPACES_MICS_RF: Workspace[] = [STEREOMIC, MICSENS, RFLINK];
