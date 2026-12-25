/**
 * Workspaces — Speakers & Power, ADVANCED TIER (owner buildout 2026-08-07):
 * Crossover Components · Line-Array & Polar · Driver Excursion & Enclosures.
 * Section 'speakers'. Same pattern as wave.ts.
 *
 * Component values print in practical units (µF, mH) via 'number' outputs whose
 * LABELS carry the unit; compute converts from base F/H.
 */
import type { Workspace } from '../calcTypes';
import { AIR_TEMP_FIELD, fmt, overAirCeiling, P_REF_PA, RHO_AIR_20C, SPL_CEILING_WHY, SPL_INPUT_RANGE, speedOfSoundAir } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);
const TWO_PI = 2 * Math.PI;

/** Crossover constants at full precision (calc accuracy audit, 2026-10-04):
 *  first order 1/(2π) = 0.159155; second-order Butterworth (Q = 1/√2)
 *  1/(2π·√2) = 0.112540 and √2/(2π) = 0.225079 (Dickason, Loudspeaker Design
 *  Cookbook, ch. 8). They were the 5-figure 0.15915 / 0.11254 / 0.22508. */
const K1 = 1 / TWO_PI;
const K2C = 1 / (TWO_PI * Math.SQRT2);
const K2L = Math.SQRT2 / TWO_PI;

/** Air density for the piston formula: dry air at 20 °C (it was 1.2). */
const RHO0 = RHO_AIR_20C;
/**
 * Where the half-space piston formula holds (calc accuracy audit, 2026-10-04):
 * p = ρ₀·2π·f²·Sd·x/r is the FAR-FIELD, on-axis pressure of a rigid piston in
 * an infinite baffle (Beranek & Mellow, Acoustics, ch. 13). Inside the
 * Rayleigh distance Sd/λ (or closer than the cone's own radius) the on-axis
 * pressure no longer falls as 1/r and the formula over-reads — refused.
 */
export function pistonNearField(sd: number, f: number, r: number, c: number): string | null {
  const a = Math.sqrt(sd / Math.PI);
  const rayleigh = (sd * f) / c;
  const rMin = Math.max(a, rayleigh);
  return r < rMin
    ? `${fmt(r)} m is inside this cone’s near field — at ${fmt(f)} Hz the piston formula holds only from about ${fmt(rMin)} m out (the larger of the cone radius and the Rayleigh distance Sd ÷ λ). Closer in, the on-axis pressure does not fall as 1/r, so no figure is given. Enter a distance of at least ${fmt(rMin)} m.`
    : null;
}
/** A port longer than ~λ/12 at fb starts behaving as a pipe, not a lumped mass
 *  (its inertance rises as tan(kL)/kL — about 10% at λ/12), so the box tunes
 *  LOWER than the Helmholtz figure. Said beside the answer, not hidden. */
const portLongText = (leff: number, lambda: number) =>
  `This port’s acoustic length (${fmt(leff * 100)} cm) is more than a twelfth of a wavelength at the tuning (λ/12 = ${fmt((lambda / 12) * 100)} cm). The lumped Helmholtz model assumes a short port; this one starts to act as a pipe, so the box will tune somewhat LOWER than the target — measure the tuning once the box is built.`;

const CROSSOVER: Workspace = {
  id: 'crossover',
  name: 'Crossover Components',
  tagline: 'Passive L & C for a crossover point',
  section: 'speakers',
  reportPrefix: 'XO',
  intro:
    'A passive crossover splits the signal between drivers with inductors and capacitors. Enter the ' +
    'crossover frequency and the driver impedance and get the component values for a first-order ' +
    '(6 dB/oct) and a second-order Butterworth (12 dB/oct) network.',
  whyItMatters:
    'The right inductor (L) and capacitor (C) values send highs to the tweeter and lows to the woofer while protecting each from ' +
    'the band it can’t handle. Order sets the steepness (and the phase behavior) — first-order is ' +
    'gentle and phase-coherent; second-order is steeper, but the tweeter has to be wired with its polarity reversed.',
  example:
    'A 2.5 kHz crossover into 8 Ω. First-order: C = 0.1592/(2500·8) ≈ 7.96 µF, L = 0.1592·8/2500 ≈ ' +
    '0.51 mH. Second-order Butterworth: C ≈ 5.63 µF, L ≈ 0.72 mH.',
  mistakes: [
    'Designing from the nominal impedance when the driver’s real impedance swings with frequency — a network that flattens the impedance (a Zobel network) is often needed first.',
    'Forgetting that a second-order tweeter needs its polarity reversed: wired with normal polarity, the sum drops into a deep notch at the crossover frequency. Even reversed, a Butterworth pair sums about 3 dB high there; a flat sum needs a second-order Linkwitz-Riley (Q = 0.5).',
    'Treating a driver as a resistor — these idealized values are a starting point; real crossovers are tuned by measurement.',
  ],
  warnings:
    'Exact for a purely resistive load R. First-order: C = 1/(2π·f·R) = 0.1592/(f·R), ' +
    'L = R/(2π·f) = 0.1592·R/f. Second-order Butterworth (Q = 0.707): C = 1/(2π·√2·f·R) = 0.1125/(f·R), ' +
    'L = √2·R/(2π·f) = 0.2251·R/f. Real drivers are reactive, so the real crossover point moves — ' +
    'flatten the impedance first (Zobel), then measure and adjust.',
  glossary: ['Crossover', 'Filter', 'Inductor', 'Capacitor', 'Cutoff frequency', 'Impedance'],
  fields: [
    { key: 'fx', name: 'CROSSOVER FREQUENCY', quantity: 'frequency', placeholder: '2500', help: 'The frequency where the two drivers hand off.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be greater than zero.' } },
    { key: 'z', name: 'DRIVER IMPEDANCE', quantity: 'impedance', placeholder: '8', help: 'Nominal impedance of the driver (typically 4, 6, or 8 Ω).', positive: true, warn: { test: (x) => x <= 0, msg: 'Impedance must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'firstOrder',
      name: 'First-order (6 dB/oct) components',
      inputs: ['fx', 'z'],
      formula: 'C = 0.1592/(f·R); L = 0.1592·R/f',
      plainFormula:
        'The capacitor equals 0.1592 divided by the product of the crossover frequency and the impedance; the inductor equals 0.1592 times the impedance divided by the frequency.',
      explain:
        'A first-order (6 dB/octave) passive crossover uses one capacitor in series with the tweeter to pass highs and one inductor in series with the woofer to pass lows. It is the gentlest slope and stays phase-coherent. The values assume a purely resistive load, so real reactive drivers need measurement and adjustment.',
      keySymbols: ['/', '·', 'R', 'f'],
      compute: (v) => {
        const f = n(v.fx);
        const R = n(v.z);
        const C = K1 / (f * R);
        const L = (K1 * R) / f;
        return [
          { label: 'CAPACITOR (µF) — high-pass', value: C * 1e6, quantity: 'number', chainable: false },
          { label: 'INDUCTOR (mH) — low-pass', value: L * 1e3, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const f = n(v.fx);
        const R = n(v.z);
        return [
          `C = 0.1592 ÷ (${fmt(f)} × ${fmt(R)}) = ${fmt((K1 / (f * R)) * 1e6)} µF (in series with the tweeter).`,
          `L = 0.1592 × ${fmt(R)} ÷ ${fmt(f)} = ${fmt(((K1 * R) / f) * 1e3)} mH (in series with the woofer).`,
        ];
      },
    },
    {
      key: 'secondOrder',
      name: 'Second-order Butterworth (12 dB/oct) components',
      inputs: ['fx', 'z'],
      formula: 'C = 0.1125/(f·R); L = 0.2251·R/f',
      plainFormula:
        'The capacitor equals 0.1125 divided by the product of the frequency and the impedance; the inductor equals 0.2251 times the impedance divided by the frequency.',
      explain:
        'A second-order Butterworth (12 dB/octave) crossover is steeper than a first-order one and uses a capacitor and an inductor in each filter, at a Q of 0.707. Each filter on its own is maximally flat, but the two do not add up flat. Wired with normal polarity, they cancel in a deep notch at the crossover frequency, so the tweeter is wired with reversed polarity. Even then, a Butterworth pair sums about 3 dB high at the crossover. For a flat summed response, most designers use a second-order Linkwitz-Riley crossover (Q = 0.5, different part values) with the tweeter reversed.',
      keySymbols: ['/', '·', 'R', 'f'],
      note: 'Butterworth (Q = 0.707) alignment. Reverse the tweeter’s polarity, or the two drivers cancel in a deep notch at the crossover. With the tweeter reversed, they sum about 3 dB high there. A flat sum needs Linkwitz-Riley (Q = 0.5).',
      compute: (v) => {
        const f = n(v.fx);
        const R = n(v.z);
        return [
          { label: 'CAPACITOR (µF)', value: (K2C / (f * R)) * 1e6, quantity: 'number', chainable: false },
          { label: 'INDUCTOR (mH)', value: ((K2L * R) / f) * 1e3, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const f = n(v.fx);
        const R = n(v.z);
        return [
          `C = 0.1125 ÷ (${fmt(f)} × ${fmt(R)}) = ${fmt((K2C / (f * R)) * 1e6)} µF.`,
          `L = 0.2251 × ${fmt(R)} ÷ ${fmt(f)} = ${fmt(((K2L * R) / f) * 1e3)} mH.`,
          `Each filter uses one L and one C. Reverse the tweeter’s polarity (with normal polarity, the two drivers cancel in a deep notch at ${fmt(f)} Hz); even reversed, this Butterworth pair sums about +3 dB at ${fmt(f)} Hz.`,
        ];
      },
    },
  ],
};

const LINEARRAY: Workspace = {
  id: 'linearray',
  name: 'Line-Array & Polar',
  tagline: 'Directivity control, aliasing & distance loss',
  section: 'speakers',
  reportPrefix: 'ARR',
  intro:
    'A line array behaves differently from a single box: its length controls how low it stays ' +
    'directional, its element SPACING sets where lobing (spatial aliasing) begins, and in its near ' +
    'field it loses only ~3 dB per doubling instead of ~6. This workspace covers all three.',
  whyItMatters:
    'These numbers decide whether an array throws to the back row without deafening the front, and ' +
    'whether it beams cleanly or sprays comb-filtered lobes. Array length buys low-frequency ' +
    'pattern control; tight element spacing keeps the high frequencies clean.',
  example:
    'A 2 m array (20 °C): it controls directivity from about c/L = 343/2 ≈ 172 Hz, tightly above ' +
    '~343 Hz. Elements spaced 0.25 m alias above c/spacing ≈ 1.37 kHz, and side lobes appear beyond that.',
  mistakes: [
    'Expecting low-frequency directivity from a short array — pattern control only reaches down to roughly where the array is one wavelength long.',
    'Spacing elements too far apart — above c/spacing the array produces grating lobes, spraying energy off-axis.',
    'Applying the −3 dB/doubling "line source" rule everywhere — it holds only in the near field; past the transition the array reverts to −6 dB/doubling like any point source.',
  ],
  warnings:
    'Rules of thumb: directivity control onset ≈ c/L (tight at 2c/L); spatial-aliasing ' +
    'frequency ≈ c/(element spacing); near-field line source loses ~3 dB per distance doubling vs ' +
    '~6 dB for a point source. Real array behavior (steering, curvature) needs manufacturer data.',
  glossary: ['Directivity', 'Inverse square law', 'Wavelength', 'Sound Pressure Level', 'Comb Filtering'],
  fields: [
    { key: 'arrayLen', name: 'ARRAY LENGTH', quantity: 'length', placeholder: '2', help: 'Top-to-bottom acoustic length of the array.', positive: true, warn: { test: (x) => x <= 0, msg: 'Length must be greater than zero.' } },
    { key: 'spacing', name: 'ELEMENT SPACING', quantity: 'length', defaultUnit: 'cm', placeholder: '25', help: 'Center-to-center distance between array elements.', positive: true, warn: { test: (x) => x <= 0, msg: 'Spacing must be greater than zero.' } },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Sets the speed of sound.' },
    { key: 'splRef', name: 'SPL AT REFERENCE', quantity: 'spl', meaning: 'spl:level', signed: true, ...SPL_INPUT_RANGE, placeholder: '100', help: 'Measured SPL at the reference distance.' },
    { key: 'refDist', name: 'REFERENCE DISTANCE', quantity: 'length', meaning: 'length:path', placeholder: '4', help: 'Distance where the reference SPL was measured.', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
    { key: 'farDist', name: 'LISTENER DISTANCE', quantity: 'length', meaning: 'length:path', placeholder: '16', help: 'The distance where you want to know the SPL.', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'directivity',
      name: 'Directivity control from array length',
      inputs: ['arrayLen', 'temp'],
      formula: 'onset ≈ c/L; tight control ≈ 2c/L',
      plainFormula:
        'Directivity control begins around the speed of sound divided by the array length, and becomes tight around twice that.',
      explain:
        'A line array starts to control its vertical pattern at about the frequency where the array is one wavelength long (the speed of sound divided by the array length). Control becomes tight at about twice that frequency, where the array is two wavelengths long. Below the starting frequency the array is effectively omnidirectional. Longer arrays buy lower-frequency pattern control.',
      keySymbols: ['≈', 'c', '/'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const L = n(v.arrayLen);
        return [
          { label: 'DIRECTIVITY ONSET (L = λ)', value: c / L, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'TIGHT CONTROL ABOVE (L = 2λ)', value: (2 * c) / L, quantity: 'frequency', meaning: 'frequency:point' },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const L = n(v.arrayLen);
        return [
          `c = ${fmt(c)} m/s. The array is one wavelength long at c/L = ${fmt(c / L)} Hz — directivity control begins there.`,
          `Control is tight once the array is two wavelengths long, above 2c/L = ${fmt((2 * c) / L)} Hz. Below the onset the array is effectively omni.`,
        ];
      },
    },
    {
      key: 'aliasing',
      name: 'Spatial-aliasing frequency from element spacing',
      inputs: ['spacing', 'temp'],
      formula: 'f(alias) ≈ c / spacing',
      plainFormula: 'The spatial-aliasing frequency is about the speed of sound divided by the element spacing.',
      explain:
        'Above the frequency where the elements are one wavelength apart, a line array produces grating lobes: strong side lobes that spray energy off-axis. The array is cleanest at frequencies where the element spacing is under half a wavelength. Tight spacing keeps the high frequencies clean.',
      keySymbols: ['≈', 'c', '/'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        return [
          { label: 'ALIASING (LOBING) FREQUENCY', value: c / n(v.spacing), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'HALF-WAVELENGTH LIMIT (cleanest)', value: c / (2 * n(v.spacing)), quantity: 'frequency', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        return [
          `f(alias) = ${fmt(c)} ÷ ${fmt(n(v.spacing))} = ${fmt(c / n(v.spacing))} Hz.`,
          `Above this, elements are more than a wavelength apart and grating lobes appear. The cleanest region is where spacing is under λ/2 (below ${fmt(c / (2 * n(v.spacing)))} Hz here).`,
        ];
      },
    },
    {
      key: 'distanceLoss',
      name: 'Point vs line-source distance loss',
      inputs: ['splRef', 'refDist', 'farDist'],
      formula: 'point: −20·log₁₀(r₂/r₁); line (near field): −10·log₁₀(r₂/r₁)',
      plainFormula:
        'A point source loses twenty times the base-ten log of the distance ratio; a line source in its near field loses only ten times that log.',
      explain:
        'This shows how level falls with distance for the two source types. A point source drops about 6 dB per doubling of distance; a line source in its near field drops only about 3 dB per doubling, giving it more reach — but only while the near field lasts, after which it reverts to point-source behavior.',
      keySymbols: ['−', 'log₁₀', '/', 'x₁'],
      // A level past the ceiling of air is never printed (D53, audit R2).
      refuse: (v) => {
        const ratio = n(v.farDist) / n(v.refDist);
        return overAirCeiling(n(v.splRef) - 20 * Math.log10(ratio)) || overAirCeiling(n(v.splRef) - 10 * Math.log10(ratio))
          ? `${SPL_CEILING_WHY} Check the level and distances you entered.`
          : null;
      },
      compute: (v) => {
        const ratio = n(v.farDist) / n(v.refDist);
        const point = n(v.splRef) - 20 * Math.log10(ratio);
        const line = n(v.splRef) - 10 * Math.log10(ratio);
        return [
          { label: 'SPL — POINT SOURCE', value: point, quantity: 'spl', meaning: 'spl:level' },
          { label: 'SPL — LINE SOURCE (near field)', value: line, quantity: 'spl', meaning: 'spl:level' },
          { label: 'LINE-SOURCE ADVANTAGE', value: line - point, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const ratio = n(v.farDist) / n(v.refDist);
        const point = n(v.splRef) - 20 * Math.log10(ratio);
        const line = n(v.splRef) - 10 * Math.log10(ratio);
        return [
          `Distance ratio = ${fmt(n(v.farDist))} ÷ ${fmt(n(v.refDist))} = ${fmt(ratio)}×.`,
          `Point source: ${fmt(n(v.splRef))} − 20·log₁₀(${fmt(ratio)}) = ${fmt(point)} dB SPL.`,
          `Line source (near field): ${fmt(n(v.splRef))} − 10·log₁₀(${fmt(ratio)}) = ${fmt(line)} dB SPL — ${fmt(line - point)} dB louder than the point source, while the array’s near field lasts.`,
        ];
      },
    },
  ],
};

const DRIVER: Workspace = {
  id: 'driver',
  name: 'Driver Excursion & Enclosures',
  tagline: 'Displacement-limited SPL · sealed · vented',
  section: 'speakers',
  reportPrefix: 'DRV',
  intro:
    'Low-frequency output is displacement-limited: to make bass, a cone must move air, and the amount of ' +
    'air it moves is cone area × excursion. This workspace finds the SPL a driver’s excursion can produce, ' +
    'and the system tuning for sealed and vented boxes.',
  whyItMatters:
    'It answers the two questions that decide a subwoofer design: "how loud can this driver play THIS low ' +
    'before it runs out of travel?" and "what does the box do to its tuning?" Excursion sets max ' +
    'SPL; the box sets the system resonance and the low-end shape.',
  example:
    'A driver with Sd = 0.05 m² and Xmax = 5 mm at 40 Hz, measured at 1 m in half-space: full excursion ' +
    'produces ≈ 100.6 dB SPL. In a sealed box, the resonance rises to fc = fs·√(1+Vas/Vb), and Q rises by the same factor.',
  mistakes: [
    'Chasing deep bass from a small cone — halving the frequency needs 4× the excursion for the same SPL. At low frequencies, cone area and travel set the limit.',
    'Judging a sealed box by volume alone — the ratio Vas/Vb sets both the resonance shift AND the Q (a small box means a peaky, higher-tuned system).',
    'Ignoring port end correction on vented boxes — the air plug is acoustically longer than the physical port, so the box tunes lower than the raw length suggests.',
  ],
  warnings:
    'Rigid piston in an infinite baffle (half-space), far field, on axis: p = ρ₀·2π·f²·Sd·(Xpk/√2)/r ' +
    'with ρ₀ = 1.204 kg/m³ (air at 20 °C); distances inside the cone’s near field are refused. ' +
    'Free-standing (full-space) boxes play about 6 dB lower at low frequency; room gain raises the level. Sealed: ' +
    'fc = fs·√(1+Vas/Vb), Qtc = Qts·√(1+Vas/Vb). Vented (Helmholtz): fb = (c/2π)·√(Av/(Vb·Leff)), ' +
    'Leff = Lv + 1.46·√(Av/π). Thiele–Small small-signal theory; real drivers compress at Xmax.',
  glossary: ['Sensitivity', 'Sound Pressure Level', 'Resonance', 'Loudspeaker', 'Q factor'],
  fields: [
    { key: 'sd', name: 'CONE AREA (Sd)', quantity: 'area', defaultUnit: 'm2', placeholder: '0.05', help: 'Effective radiating area of the cone.', positive: true, warn: { test: (x) => x <= 0, msg: 'Area must be greater than zero.' } },
    { key: 'xmax', name: 'PEAK EXCURSION (Xmax)', quantity: 'length', defaultUnit: 'mm', placeholder: '5', help: 'One-way peak linear cone travel.', positive: true, warn: { test: (x) => x <= 0, msg: 'Excursion must be greater than zero.' } },
    { key: 'f', name: 'FREQUENCY', quantity: 'frequency', meaning: ['frequency:point', 'frequency:edge'], placeholder: '40', help: 'The frequency where you want to know the output.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be greater than zero.' } },
    { key: 'dist', name: 'DISTANCE', quantity: 'length', meaning: 'length:path', placeholder: '1', help: 'Listening distance (half-space).', positive: true, warn: { test: (x) => x <= 0, msg: 'Distance must be greater than zero.' } },
    { key: 'fs', name: 'DRIVER RESONANCE (fs)', quantity: 'frequency', placeholder: '25', help: 'Free-air resonance of the driver.', positive: true, warn: { test: (x) => x <= 0, msg: 'fs must be greater than zero.' } },
    { key: 'qts', name: 'TOTAL Q (Qts)', quantity: 'number', nonNegative: true, placeholder: '0.4', help: 'Total driver Q at resonance.', positive: true, warn: { test: (x) => x <= 0, msg: 'Qts must be greater than zero.' } },
    { key: 'vas', name: 'COMPLIANCE VOLUME (Vas)', quantity: 'volume', defaultUnit: 'l', placeholder: '50', help: 'Volume of air as springy (compliant) as the driver’s suspension.', positive: true, warn: { test: (x) => x <= 0, msg: 'Vas must be greater than zero.' } },
    { key: 'vb', name: 'BOX VOLUME (Vb)', quantity: 'volume', defaultUnit: 'l', placeholder: '30', help: 'Internal net volume of the enclosure.', positive: true, warn: { test: (x) => x <= 0, msg: 'Box volume must be greater than zero.' } },
    { key: 'av', name: 'PORT AREA', quantity: 'area', defaultUnit: 'm2', placeholder: '0.005', help: 'Cross-sectional area of the vent.', positive: true, warn: { test: (x) => x <= 0, msg: 'Port area must be greater than zero.' } },
    { key: 'lv', name: 'PORT LENGTH', quantity: 'length', defaultUnit: 'cm', placeholder: '15', help: 'Physical length of the vent tube.', positive: true, warn: { test: (x) => x <= 0, msg: 'Port length must be greater than zero.' } },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Sets the speed of sound (vented tuning).' },
    { key: 'fbTarget', name: 'TARGET BOX TUNING (fb)', quantity: 'frequency', placeholder: '35', help: 'The vented tuning frequency you want.', positive: true, warn: { test: (x) => x <= 0, msg: 'fb must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'excursionSPL',
      name: 'Displacement-limited SPL',
      inputs: ['sd', 'xmax', 'f', 'dist'],
      formula: 'p = ρ₀·2π·f²·Sd·(Xmax/√2) / r; SPL = 20·log₁₀(p / 20µPa)',
      plainFormula:
        'The radiated pressure equals the air density (1.204 kg/m³) times two pi times the frequency squared times the cone area times the peak excursion over root two, divided by the distance; the SPL is twenty times the base-ten log of that pressure over 20 micropascals.',
      explain:
        'Low-frequency output is displacement-limited: a cone makes bass by moving air, and the air moved is cone area times excursion. This finds the maximum SPL a driver’s travel can produce at a frequency and distance. Dropping an octave needs four times the excursion for the same level — the physics behind big subwoofers. Model: a rigid piston in a large baffle (half-space), on axis, in the far field, at its linear Xmax; real cones compress near Xmax.',
      keySymbols: ['·', 'π', '/', '√', 'x²', 'f', 'µ', 'log₁₀', 'Sd'],
      refuse: (v) => {
        const p = (RHO0 * TWO_PI * n(v.f) * n(v.f) * n(v.sd) * (n(v.xmax) / Math.SQRT2)) / n(v.dist);
        return overAirCeiling(20 * Math.log10(p / P_REF_PA))
          ? `${SPL_CEILING_WHY} Check the cone area, excursion, frequency and distance you entered.`
          : null;
      },
      compute: (v) => {
        const near = pistonNearField(n(v.sd), n(v.f), n(v.dist), speedOfSoundAir(20));
        if (near) return [{ label: 'INSIDE THE NEAR FIELD', text: near, refusal: true }];
        const p = (RHO0 * TWO_PI * n(v.f) * n(v.f) * n(v.sd) * (n(v.xmax) / Math.SQRT2)) / n(v.dist);
        const spl = 20 * Math.log10(p / P_REF_PA);
        return [
          { label: 'MAX SPL AT DISTANCE', value: spl, quantity: 'spl', meaning: 'spl:level' },
          { label: 'PEAK VOLUME DISPLACEMENT (Vd) — cm³', value: n(v.sd) * n(v.xmax) * 1e6, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const near = pistonNearField(n(v.sd), n(v.f), n(v.dist), speedOfSoundAir(20));
        if (near) return [near];
        const p = (RHO0 * TWO_PI * n(v.f) * n(v.f) * n(v.sd) * (n(v.xmax) / Math.SQRT2)) / n(v.dist);
        const spl = 20 * Math.log10(p / P_REF_PA);
        return [
          `RMS pressure at full excursion (Xmax), p = 1.204·2π·${fmt(n(v.f))}²·${fmt(n(v.sd))}·(${fmt(n(v.xmax))}/√2) ÷ ${fmt(n(v.dist))} = ${fmt(p)} Pa.`,
          `SPL = 20·log₁₀(${fmt(p)} / 20µPa) = ${fmt(spl)} dB SPL (half-space, small signal).`,
          `Dropping an octave needs 4× the excursion for the same SPL — the physics behind big subs.`,
        ];
      },
    },
    {
      key: 'sealed',
      name: 'Sealed box resonance & Q',
      inputs: ['fs', 'qts', 'vas', 'vb'],
      formula: 'fc = fs·√(1 + Vas/Vb); Qtc = Qts·√(1 + Vas/Vb)',
      plainFormula:
        'The sealed-box resonance equals the driver’s free-air resonance times the square root of one plus the compliance-volume-to-box-volume ratio; the system Q equals the driver’s total Q times the same factor.',
      explain:
        'A sealed box acts as an air spring that raises both the driver’s resonance and its Q. The ratio of the driver’s compliance volume (Vas) to the box volume sets how much: a small box gives a peaky, higher-tuned system; a Qtc near 0.707 is maximally flat, and a bigger box is more damped.',
      keySymbols: ['·', '√', '/', 'fs', 'Q'],
      compute: (v) => {
        const k = Math.sqrt(1 + n(v.vas) / n(v.vb));
        return [
          { label: 'SYSTEM RESONANCE fc', value: n(v.fs) * k, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'SYSTEM Q (Qtc)', value: n(v.qts) * k, quantity: 'number' },
          { label: 'VAS / VB RATIO', value: n(v.vas) / n(v.vb), quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const k = Math.sqrt(1 + n(v.vas) / n(v.vb));
        return [
          `Vas/Vb = ${fmt(n(v.vas) / n(v.vb))}, so √(1 + Vas/Vb) = ${fmt(k)}.`,
          `fc = ${fmt(n(v.fs))} × ${fmt(k)} = ${fmt(n(v.fs) * k)} Hz; Qtc = ${fmt(n(v.qts))} × ${fmt(k)} = ${fmt(n(v.qts) * k)}.`,
          `Qtc ≈ 0.707 is maximally flat; higher (smaller box) is peaky, lower (bigger box) is more damped, and over-damped below 0.5.`,
        ];
      },
    },
    {
      key: 'portLength',
      name: 'Vented port length for a target tuning',
      inputs: ['fbTarget', 'av', 'vb', 'temp'],
      formula: 'Leff = c²·Av / ((2π·fb)²·Vb); Lv = Leff − 1.46·√(Av/π)',
      plainFormula:
        'The effective port length equals the speed of sound squared times the port area, divided by the product of the box volume and the square of two pi times the tuning frequency; the physical length is the effective length minus the end correction — 1.46 times the square root of the port area over pi.',
      explain:
        'In a vented (bass-reflex) box the port and the box air form a Helmholtz resonator tuned to fb. This finds the port length for a target tuning. The moving plug of air is acoustically longer than the physical port (the end correction), and a longer or narrower port tunes lower. If even a zero-length port of this area tunes below the target, no port length can reach it — a larger port area or a smaller box raises the tuning. Model: lumped Helmholtz resonator (box and port small next to the wavelength), net box volume, round port with one flanged and one free end; a port longer than about λ/12 is flagged.',
      keySymbols: ['c', '·', '/', 'π', 'x²', '√', '−', 'f'],
      note: 'End correction 1.46·√(Av/π) subtracted from the effective length (one flanged + one free end); real ports vary.',
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const leff = (c * c * n(v.av)) / (Math.pow(TWO_PI * n(v.fbTarget), 2) * n(v.vb));
        const corr = 1.46 * Math.sqrt(n(v.av) / Math.PI);
        const lv = leff - corr;
        // No port is shorter than nothing (hunt 6, 2026-10-03): a target above
        // what a ZERO-length port of this area reaches printed a confident
        // negative PHYSICAL PORT LENGTH — and the old words had the physics
        // backwards ("tunes higher … use a smaller port area"). The zero-length
        // port tunes BELOW the target; fb rises with a larger area or a
        // smaller box (fb₀ ∝ Av^¼ / √Vb).
        if (lv < 0) {
          const fb0 = (c / TWO_PI) * Math.sqrt(n(v.av) / (n(v.vb) * corr));
          return [
            {
              label: 'PHYSICAL PORT LENGTH',
              // Inputs only (hunt 9, 2026-10-03): a capped account reads ONLY
              // the refusal rows, for free. fb₀ fixes c²·Av/Vb, so with it
              // L = corr·((fb₀/fb)² − 1) answers EVERY reachable target — a
              // huge target leaked the paid answer. The figure rides an
              // unmarked row members see (as vdrop's THE FIGURES does).
              text: `No port length reaches ${fmt(n(v.fbTarget))} Hz — even a zero-length port of this area tunes below the target. Use a larger port area or a smaller box.`,
              refusal: true,
            },
            { label: 'THE FIGURES', text: `Even a zero-length port of this area tunes to about ${fmt(fb0)} Hz, below the target.` },
            // No length figure on a refused card (audit R2, 2026-10-23): it
            // printed an EFFECTIVE LENGTH of "4.060e-11 cm" beside the refusal.
          ];
        }
        const lambda = c / n(v.fbTarget);
        return [
          { label: 'PHYSICAL PORT LENGTH', value: lv, quantity: 'length', unit: 'cm' },
          { label: 'EFFECTIVE (ACOUSTIC) LENGTH', value: leff, quantity: 'length', unit: 'cm', chainable: false },
          ...(leff > lambda / 12 ? [{ label: 'MODEL LIMIT', text: portLongText(leff, lambda) }] : []),
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const leff = (c * c * n(v.av)) / (Math.pow(TWO_PI * n(v.fbTarget), 2) * n(v.vb));
        const corr = 1.46 * Math.sqrt(n(v.av) / Math.PI);
        // A port shorter than nothing is said in words, never as a negative
        // length (audit R2, 2026-10-23: "physical port -0.05825 m").
        if (n(v.fbTarget) > 0 && leff - corr < 0) {
          return [
            `Even a zero-length port of this area tunes BELOW the target — to about ${fmt((c / TWO_PI) * Math.sqrt(n(v.av) / (n(v.vb) * corr)))} Hz — so no port length works.`,
            `The tuning rises with a larger port area or a smaller box: use one of those to reach ${fmt(n(v.fbTarget))} Hz.`,
          ];
        }
        return [
          `Effective length Leff = ${fmt(c)}²·${fmt(n(v.av))} ÷ ((2π·${fmt(n(v.fbTarget))})²·${fmt(n(v.vb))}) = ${fmt(leff)} m.`,
          `Subtract the end correction 1.46·√(Av/π) = ${fmt(corr)} m, which leaves a physical port of ${fmt(leff - corr)} m (${fmt((leff - corr) * 100)} cm).`,
          `A longer or narrower port tunes LOWER.`,
        ];
      },
    },
  ],
};

export const WORKSPACES_SPEAKERS_ADV: Workspace[] = [CROSSOVER, LINEARRAY, DRIVER];
