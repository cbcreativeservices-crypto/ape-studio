/**
 * Workspaces — Rooms & Acoustics, ADVANCED TIER (owner buildout 2026-08-07):
 * Eyring & Millington–Sette RT · QRD diffusers · Panel & Helmholtz absorbers ·
 * Transmission-Loss (mass law). These lean on strong `warnings` blocks: they
 * are teaching models, not standards-compliant measurements.
 */
import type { Workspace } from '../calcTypes';
import { AIR_TEMP_FIELD, fmt, RHO_AIR_20C, SABINE_K, speedOfSoundAir } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

/**
 * Panel (membrane) absorber, exact for its model (calc accuracy audit,
 * 2026-10-04): a limp mass m (kg/m²) on the air spring of a sealed, unfilled
 * cavity d (m) resonates at f₀ = (c/2π)·√(ρ₀/(m·d)) (Everest & Pohlmann,
 * Master Handbook of Acoustics, ch. 13). With air at 20 °C that constant is
 * 59.94 — the "60" of the rule of thumb. Filling the cavity with porous
 * material softens the spring toward about 50/√(m·d).
 */
const PANEL_K = (speedOfSoundAir(20) * Math.sqrt(RHO_AIR_20C)) / (2 * Math.PI);
const PANEL_K_TXT = fmt(PANEL_K, 4);

/** Largest prime N the QRD workspace accepts. Real diffusers use small primes
 *  (7…199); the compute/table loop N times on EVERY keystroke, so an unbounded
 *  N (e.g. 30 000 000) froze the JS thread and OOM-killed the app (B-058). */
const QRD_MAX_N = 199;

function isPrime(x: number): boolean {
  if (!Number.isInteger(x) || x < 2 || x > QRD_MAX_N) return false;
  for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
  return true;
}

/** The smallest surface that can enclose a volume is a sphere's:
 *  S = (36π)^(1/3)·V^(2/3) ≈ 4.836·V^(2/3) (the isoperimetric inequality). Less
 *  surface than that is no room at all (D53, audit R2 2026-10-23: 80 m² was
 *  accepted as the whole boundary of a 120 m³ room). */
const MIN_SURFACE_K = Math.cbrt(36 * Math.PI);
function surfaceTooSmall(V: number, S: number): string | null {
  const sMin = MIN_SURFACE_K * Math.pow(V, 2 / 3);
  return S < sMin
    ? `${fmt(S)} m² of surface cannot enclose ${fmt(V)} m³ — even a sphere needs about ${fmt(sMin)} m², and a box room at least ${fmt(6 * Math.pow(V, 2 / 3))} m². Check both numbers.`
    : null;
}

/** Well count for the QRD formulas — throws (→ runCompute's "no valid result"
 *  state) when N is out of range so the loops below are always bounded. */
function qrdN(v: number | number[]): number {
  const N = Math.round(n(v));
  if (!Number.isFinite(N) || N < 2 || N > QRD_MAX_N) throw new Error('N out of range');
  return N;
}

/** The mass-law product m·f (kg/m² × Hz) at which TL = 20·log₁₀(m·f) − 47
 *  reaches 0 dB: 10^(47/20) ≈ 224. Below it the formula goes NEGATIVE — a wall
 *  that makes sound louder — so the mass law no longer applies (calc hunt 13,
 *  2026-10-04, D53): a 2 kg/m² panel at 63 Hz printed TRANSMISSION LOSS
 *  "−0.98 dB", a 1 kg/m² blanket at 125 Hz "−5.1 dB". */
const MASS_LAW_ZERO_MF = Math.pow(10, 47 / 20);
const massLawTl = (m: number, f: number) => 20 * Math.log10(m * f) - 47;
/** Words for a mass/frequency pair below the mass law's 0 dB point, else null.
 *  Names only the inputs and the model's limit, never a computed TL. */
export function massLawBelowZero(m: number, f: number): string | null {
  if (!(m * f < MASS_LAW_ZERO_MF)) return null;
  return (
    `A ${fmt(m)} kg/m² panel at ${fmt(f)} Hz is outside the mass law: m × f = ${fmt(m * f)} is below about ` +
    `${fmt(MASS_LAW_ZERO_MF, 3)}, where the formula drops under 0 dB — and no wall makes sound louder. A panel ` +
    'this light at this frequency gives little isolation, set by its stiffness and its own resonance rather ' +
    'than its mass. Use a heavier panel or a higher frequency, or measure it.'
  );
}

const EYRING: Workspace = {
  id: 'eyring',
  name: 'Eyring & Millington RT',
  tagline: 'Reverberation time in absorptive rooms',
  section: 'rooms',
  reportPrefix: 'RT',
  intro:
    'Sabine’s reverberation formula overestimates RT60 once a room is fairly dead. Eyring corrects ' +
    'it by using −ln(1−ā) instead of the average absorption ā itself, which matters more as ā climbs. This workspace ' +
    'gives the Eyring RT60 and shows how far it departs from Sabine for the same room.',
  whyItMatters:
    'In a well-treated control room, studio, or broadcast booth the average absorption is high — ' +
    'exactly where Sabine is worst. Using Eyring keeps the predicted RT60 closer to what you would measure, so you don’t add more ' +
    'absorption than the room needs. A third formula, Millington–Sette, uses each surface’s own absorption coefficient instead of one average.',
  example:
    'A 120 m³ room, 160 m² of surface, average absorption ā = 0.30: Sabine RT60 = 0.161·120/(160·0.30) ' +
    '≈ 0.40 s; Eyring uses −ln(0.70) = 0.357, giving 0.161·120/(160·0.357) ≈ 0.34 s — about 16% shorter, ' +
    'and closer to what you’d measure.',
  mistakes: [
    'Using Sabine in a dead room — above ā ≈ 0.2 the RT60 it gives is too long. Eyring is the better estimate.',
    'Averaging absorption coefficients by area but forgetting that Millington–Sette weights each surface separately — one very absorptive surface gives a different result from the same total absorption spread over every surface.',
    'Treating any of these as measurements — they are calculated estimates. ISO 3382 is the standard for measuring RT60.',
  ],
  warnings:
    'Teaching estimates. Sabine RT60 = 0.161·V/(S·ā); Eyring RT60 = 0.161·V/(−S·ln(1−ā)); ' +
    'Millington–Sette replaces S·(−ln(1−ā)) with Σ Sᵢ·(−ln(1−αᵢ)). All assume a diffuse field and ' +
    'ignore air absorption. Formal RT60 is measured per ISO 3382.',
  glossary: ['Reverberation Time', 'RT60', 'Absorption Coefficient', 'Reverberation', 'Sabine equation'],
  fields: [
    { key: 'vol', name: 'ROOM VOLUME', quantity: 'volume', placeholder: '120', help: 'Length × width × height of the room.', positive: true, warn: { test: (x) => x <= 0, msg: 'Volume must be greater than zero.' } },
    { key: 'surf', name: 'TOTAL SURFACE AREA', quantity: 'area', placeholder: '160', help: 'Sum of all boundary surfaces (walls, floor, ceiling).', positive: true, warn: { test: (x) => x <= 0, msg: 'Surface area must be greater than zero.' } },
    { key: 'aBar', name: 'AVERAGE ABSORPTION (ā)', quantity: 'number', meaning: 'number:abs-avg', nonNegative: true, placeholder: '0.3', help: 'Area-weighted mean absorption coefficient, 0 (reflective) to ~1 (fully absorptive).', warn: { test: (x) => x <= 0 || x >= 1, msg: 'Average absorption must be above 0 and below 1.' } },
    { key: 'rtTarget', name: 'TARGET RT60', quantity: 'time', defaultUnit: 's', placeholder: '0.3', help: 'A reverberation time you want to design toward.', positive: true, warn: { test: (x) => x <= 0, msg: 'RT60 must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'eyring',
      name: 'RT60 — Eyring vs Sabine',
      inputs: ['vol', 'surf', 'aBar'],
      formula: 'Eyring: RT60 = 0.161·V / (−S·ln(1−ā))',
      plainFormula:
        'The Eyring reverberation time equals 0.161 times the room volume, divided by the surface area times minus the natural log of one minus the average absorption.',
      explain:
        'Sabine’s reverberation formula gives an RT60 that is too long once a room is fairly dead. Eyring corrects it by using −ln(1−ā) in place of the raw average absorption, which matters more as absorption climbs. This gives the Eyring RT60 and shows how far Sabine overestimates it for the same room. It assumes a diffuse field and ignores air absorption.',
      keySymbols: ['·', '/', '−', 'ln', 'ā'],
      refuse: (v) => surfaceTooSmall(n(v.vol), n(v.surf)),
      compute: (v) => {
        const V = n(v.vol);
        const S = n(v.surf);
        const a = n(v.aBar);
        // ā is a fraction strictly between 0 and 1 (calc check A, 2026-10-03):
        // ā ≥ 1 took the log of zero or of a negative — RT60 (EYRING) and the
        // over-estimate read "—" beside a confident Sabine figure, and ā = 1
        // printed an Eyring RT60 of 0 s. → the "check your inputs" state.
        if (!(a > 0 && a < 1)) throw new Error('average absorption must be between 0 and 1');
        const sabine = (SABINE_K * V) / (S * a);
        const eyring = (SABINE_K * V) / (-S * Math.log1p(-a));
        return [
          { label: 'RT60 (EYRING)', value: eyring, quantity: 'time', meaning: 'time:rt60', unit: 's' },
          { label: 'RT60 (SABINE)', value: sabine, quantity: 'time', unit: 's', chainable: false },
          // Over-estimate RELATIVE TO EYRING (bug pass 3, 2026-09-30): this was
          // (S − E)/S — how much SHORTER Eyring is (15.9 % for the placeholder
          // room) — under a label saying how far Sabine OVER-estimates
          // (0.4025 s vs 0.3385 s is 18.9 % over).
          { label: 'SABINE OVERESTIMATE', value: ((sabine - eyring) / eyring) * 100, quantity: 'percent', chainable: false },
        ];
      },
      steps: (v) => {
        const V = n(v.vol);
        const S = n(v.surf);
        const a = n(v.aBar);
        const sabine = (SABINE_K * V) / (S * a);
        const eyring = (SABINE_K * V) / (-S * Math.log1p(-a));
        return [
          `Sabine: 0.161 × ${fmt(V)} ÷ (${fmt(S)} × ${fmt(a)}) = ${fmt(sabine)} s.`,
          `Eyring uses −ln(1−ā) = −ln(${fmt(1 - a)}) = ${fmt(-Math.log1p(-a))} in place of ā.`,
          `Eyring: 0.161 × ${fmt(V)} ÷ (${fmt(S)} × ${fmt(-Math.log1p(-a))}) = ${fmt(eyring)} s — ${fmt(((sabine - eyring) / sabine) * 100)}% shorter than Sabine’s answer. Compared with Eyring’s answer, Sabine’s is ${fmt(((sabine - eyring) / eyring) * 100)}% too long.`,
        ];
      },
    },
    {
      key: 'absForRt',
      name: 'Average absorption for a target RT60 (Eyring, reverse)',
      inputs: ['vol', 'surf', 'rtTarget'],
      formula: 'ā = 1 − exp(−0.161·V / (S·RT60))',
      plainFormula:
        'The required average absorption equals one minus e raised to a power, where the power is negative 0.161 times the volume, divided by the surface area times the target reverberation time.',
      explain:
        'The reverse of the Eyring model: the area-averaged absorption a room needs to reach your target RT60. It rearranges the Eyring equation to solve for absorption, then multiplies that absorption by the room’s surface area. The result is the total you need when you multiply each surface’s area by its absorption coefficient (α) and add them all up.',
      keySymbols: ['ā', '−', 'e', '·', '/'],
      note: 'The area-averaged absorption the room needs to hit your target RT60, by the Eyring model.',
      refuse: (v) => {
        const V = n(v.vol);
        const S = n(v.surf);
        const small = surfaceTooSmall(V, S);
        if (small) return small;
        // ā = 1 is every surface absorbing all sound (audit R2, 2026-10-23):
        // a target that short printed "ā 1" as if it could be built.
        const a = 1 - Math.exp((-SABINE_K * V) / (S * n(v.rtTarget)));
        return a >= 1 ? 'That target needs every surface to absorb all the sound that hits it (ā = 1). No treatment can reach it — lengthen the target RT60.' : null;
      },
      compute: (v) => {
        const V = n(v.vol);
        const S = n(v.surf);
        const rt = n(v.rtTarget);
        const a = 1 - Math.exp((-SABINE_K * V) / (S * rt));
        const sabines = S * a; // total absorption in sabins (metric)
        return [
          { label: 'REQUIRED AVERAGE ABSORPTION ā', value: a, quantity: 'number', meaning: 'number:abs-avg' },
          { label: 'SUM OF AREA × α NEEDED (S·ā)', value: sabines, quantity: 'area', unit: 'm2', chainable: false },
        ];
      },
      steps: (v) => {
        const V = n(v.vol);
        const S = n(v.surf);
        const rt = n(v.rtTarget);
        const a = 1 - Math.exp((-SABINE_K * V) / (S * rt));
        return [
          `Rearranging Eyring: ā = 1 − exp(−0.161 × ${fmt(V)} ÷ (${fmt(S)} × ${fmt(rt)})) = ${fmt(a)}.`,
          `That is ${fmt(S * a)} m² of area × α spread over ${fmt(S)} m² of surface. Sabine would ask for ${fmt((SABINE_K * V) / rt)} m² for the same room and target — Eyring needs less because Sabine overestimates the reverberation time of a dead room.`,
        ];
      },
    },
  ],
};

const DIFFUSER: Workspace = {
  id: 'diffuser',
  name: 'QRD Diffuser',
  tagline: 'Quadratic-residue well depths & bandwidth',
  section: 'rooms',
  reportPrefix: 'QRD',
  intro:
    'A quadratic-residue diffuser (QRD) is a row of wells whose depths follow the sequence ' +
    'sₙ = n² mod N (the remainder after dividing n² by N), for a prime N. That number-theory pattern scatters sound evenly over a band. ' +
    'Enter the prime, the design (lowest) frequency, and the well width to get the well depths and the diffusion frequency range.',
  whyItMatters:
    'A diffuser breaks up strong reflections without deadening the room — it keeps energy and ' +
    'liveliness while killing flutter echo and harsh specular (mirror-like) reflections. The well DEPTHS set the LOW ' +
    'edge of diffusion; the well WIDTH sets the HIGH edge. If either one is wrong, the diffuser just reflects some of the sound you wanted it to scatter.',
  example:
    'N = 7, design frequency 500 Hz (λ ≈ 0.686 m at 20 °C), well width 5 cm: the deepest well ' +
    '(residue 4) is 4·0.686/(2·7) ≈ 0.196 m. Diffusion runs from ~500 Hz up to c/(2·0.05) ≈ 3.4 kHz.',
  mistakes: [
    'Choosing a non-prime N — the quadratic-residue trick only spreads energy evenly for PRIME N (7, 11, 13, 17, 19, 23…).',
    'Making wells too wide — the high-frequency limit is c/(2·width); wide wells stop diffusing at a lower frequency and just reflect above it.',
    'Sitting too close — a diffuser needs several wavelengths of distance to form its scattered field; in the near field it just adds comb filtering.',
  ],
  warnings:
    'Idealized QRD geometry: well depth dₙ = sₙ·λ₀/(2N) with sₙ = n² mod N, low edge ≈ the design ' +
    'frequency, high edge ≈ c/(2·well width). Real diffusers add fin thickness and finite-size ' +
    'effects; treat depths as a starting point.',
  glossary: ['Diffusion', 'Reflection (acoustics)', 'Wavelength', 'Comb Filtering', 'Standing wave'],
  fields: [
    { key: 'N', name: 'PRIME N (well count)', quantity: 'number', nonNegative: true, integer: true, placeholder: '7', help: 'Wells in one period (the repeating set) — MUST be prime (7, 11, 13, 17, 19, 23…).', warn: { test: (x) => !isPrime(x), msg: 'N must be a prime number no larger than 199 for a quadratic-residue diffuser. Common choices are 7, 11, 13 and 17.' } },
    { key: 'f0', name: 'DESIGN (LOW) FREQUENCY', quantity: 'frequency', placeholder: '500', help: 'Lowest frequency you want diffused — sets the deepest well.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be greater than zero.' } },
    { key: 'w', name: 'WELL WIDTH', quantity: 'length', defaultUnit: 'cm', placeholder: '5', help: 'Width of each well — sets the high-frequency diffusion limit.', positive: true, warn: { test: (x) => x <= 0, msg: 'Well width must be greater than zero.' } },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Sets the speed of sound.' },
  ],
  functions: [
    {
      key: 'qrd',
      name: 'Well depths & diffusion bandwidth',
      inputs: ['N', 'f0', 'w', 'temp'],
      formula: 'dₙ = (n² mod N)·λ₀/(2N); high edge = c/(2·width)',
      plainFormula:
        'Each well depth equals its residue (n squared, modulo N) times the design wavelength, divided by twice N; the high-frequency edge is the speed of sound divided by twice the well width.',
      explain:
        'A quadratic-residue diffuser is a row of wells whose depths follow the number-theory sequence n² mod N for a prime N; that pattern scatters sound evenly over a band. The well DEPTHS set the low edge of diffusion (the design frequency); the well WIDTH sets the high edge. N must be prime for the pattern to spread energy evenly.',
      keySymbols: ['λ', '·', '/', 'c', 'x²', 'x₁'],
      // Not a QRD unless N is prime (audit R2, 2026-10-23): N = 14 printed a
      // full well table beside "N must be a prime number".
      refuse: (v) =>
        isPrime(n(v.N))
          ? null
          : `${fmt(n(v.N))} is not a prime number from 2 to ${QRD_MAX_N}, so it cannot set up a quadratic-residue diffuser. Use a prime such as 7, 11, 13 or 17.`,
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const N = qrdN(v.N);
        const lam0 = c / n(v.f0);
        let maxRes = 0;
        for (let i = 0; i < N; i++) maxRes = Math.max(maxRes, (i * i) % N);
        const maxDepth = (maxRes * lam0) / (2 * N);
        const hi = c / (2 * n(v.w));
        return [
          { label: 'DEEPEST WELL', value: maxDepth, quantity: 'length', unit: 'cm' },
          { label: 'LOW DIFFUSION EDGE', value: n(v.f0), quantity: 'frequency', chainable: false },
          { label: 'HIGH DIFFUSION EDGE', value: hi, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'TOTAL PANEL WIDTH (one period)', value: N * n(v.w), quantity: 'length', unit: 'cm', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const N = qrdN(v.N);
        const lam0 = c / n(v.f0);
        return [
          `λ₀ = ${fmt(c)} ÷ ${fmt(n(v.f0))} = ${fmt(lam0)} m at ${fmt(n(v.temp))} °C.`,
          `Each well depth dₙ = (n² mod ${N}) × ${fmt(lam0)} ÷ (2 × ${N}) — see the WELL DEPTH SEQUENCE table.`,
          `Diffusion runs from the ${fmt(n(v.f0))} Hz design frequency up to c/(2·width) = ${fmt(c / (2 * n(v.w)))} Hz.`,
        ];
      },
      table: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const N = qrdN(v.N);
        const lam0 = c / n(v.f0);
        const rows: string[][] = [];
        for (let i = 0; i < N; i++) {
          const res = (i * i) % N;
          const depthM = (res * lam0) / (2 * N);
          rows.push([String(i), String(res), `${fmt(depthM * 100)} cm`]);
        }
        return { title: 'WELL DEPTH SEQUENCE', cols: ['Well n', 'n² mod N', 'Depth'], rows };
      },
    },
  ],
};

const ABSORBER: Workspace = {
  id: 'absorber',
  name: 'Panel & Helmholtz Absorbers',
  tagline: 'Tuned low-frequency absorber resonance',
  section: 'rooms',
  reportPrefix: 'ABS',
  intro:
    'Porous absorption struggles at low frequencies; tuned absorbers fill the gap. A PANEL (membrane) absorber ' +
    'flexes a mass over a sealed air gap; a HELMHOLTZ (perforated-panel) absorber makes the ' +
    'air in its holes resonate against the air in the cavity. Both are tuned to a target frequency — here is the math.',
  whyItMatters:
    'Low-frequency room problems need absorbers that WORK at low frequencies, and thin porous foam doesn’t. ' +
    'Panel and Helmholtz resonators put absorption in the band where a room mode or a boom builds up, using ' +
    'depth and mass instead of meters of foam.',
  example:
    'Panel absorber: a 5 kg/m² membrane over a 5 cm gap tunes to 59.9/√(5·0.05) ≈ 120 Hz. ' +
    'Perforated Helmholtz: with 5% open area, a 10 cm cavity, a 12 mm panel and 8 mm holes, it tunes near 285 Hz.',
  mistakes: [
    'Building a panel absorber with a leaky (non-sealed) cavity — it only works if the trapped air is the spring.',
    'Packing a Helmholtz cavity full of dense material — a little damping broadens the resonance, but too much kills it.',
    'Expecting a razor-sharp notch — real tuned absorbers have a useful bandwidth of roughly an octave around f₀, not a single frequency.',
  ],
  warnings:
    'Lumped-element models. Panel: f₀ = (c/2π)·√(ρ₀/(m·d)) = 59.9/√(m·d) for air at 20 °C ' +
    '(m in kg/m², d in m) — a limp panel over a sealed, unfilled cavity; porous fill in the cavity ' +
    'lowers it toward 50/√(m·d), and a stiff panel tunes higher. Perforated-panel Helmholtz: ' +
    'f₀ = (c/2π)·√(P / (d·(t + 0.8·D))) (P = open-area fraction, d = cavity depth, t = panel ' +
    'thickness, D = hole diameter; 0.8·D is the end correction of both hole ends). Both hold while ' +
    'the cavity depth and hole spacing are small next to the wavelength. Real Q depends on damping ' +
    'and construction — measure the built absorber.',
  glossary: ['Absorption Coefficient', 'Resonance', 'Room Mode', 'Standing wave', 'Reverberation'],
  fields: [
    { key: 'mass', name: 'PANEL MASS (kg/m²)', quantity: 'number', nonNegative: true, placeholder: '5', help: 'Surface mass of the membrane, kilograms per square meter.', positive: true, warn: { test: (x) => x <= 0, msg: 'Mass must be greater than zero.' } },
    { key: 'gap', name: 'AIR GAP DEPTH', quantity: 'length', defaultUnit: 'cm', placeholder: '5', help: 'Depth of the sealed air cavity behind the panel.', positive: true, warn: { test: (x) => x <= 0, msg: 'Gap must be greater than zero.' } },
    // D53 (audit R2, 2026-10-23): 0 % is no Helmholtz absorber, and no panel is
    // more than 100 % holes — both refused in words, never "0 Hz" / "284700 Hz".
    { key: 'openPct', name: 'PERFORATION (open area)', quantity: 'percent', nonNegative: true, positive: 'A Helmholtz absorber needs holes — enter an open area above 0 %, or use the panel absorber card.', range: [0, 100], rangeMsg: 'Open area cannot be more than 100 % — the holes cannot add up to more than the panel. Most perforated panels are 1 to 20 % open.', placeholder: '5', help: 'Fraction of the panel that is open holes, in percent.', warn: { test: (x) => x <= 0 || x >= 100, msg: 'Open area must be between 0 and 100%.' } },
    { key: 'depth', name: 'CAVITY DEPTH', quantity: 'length', defaultUnit: 'cm', placeholder: '10', help: 'Depth of the air cavity behind the perforated panel.', positive: true, warn: { test: (x) => x <= 0, msg: 'Depth must be greater than zero.' } },
    { key: 'thick', name: 'PANEL THICKNESS', quantity: 'length', defaultUnit: 'mm', placeholder: '12', help: 'Thickness of the perforated panel.', positive: true, warn: { test: (x) => x <= 0, msg: 'Thickness must be greater than zero.' } },
    { key: 'hole', name: 'HOLE DIAMETER', quantity: 'length', defaultUnit: 'mm', placeholder: '8', help: 'Diameter of each perforation.', positive: true, warn: { test: (x) => x <= 0, msg: 'Hole diameter must be greater than zero.' } },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Air temperature sets the speed of sound for the Helmholtz result.' },
  ],
  functions: [
    {
      key: 'panel',
      name: 'Panel (membrane) absorber resonance',
      inputs: ['mass', 'gap'],
      formula: 'f₀ = (c/2π)·√(ρ₀ / (m · d)) ≈ 59.9 / √(m · d)',
      plainFormula:
        'The resonant frequency equals the speed of sound over two pi, times the square root of the air density divided by the product of the panel mass and the air-gap depth — about 59.9 divided by the square root of mass times depth for air at 20 °C.',
      explain:
        'A panel (membrane) absorber flexes a mass over a sealed air gap, resonating at a low frequency where thin porous foam fails. A heavier panel or a deeper gap tunes it lower. It works across roughly a half-octave on either side of this frequency, and only if the cavity is sealed so the trapped air acts as the spring.',
      keySymbols: ['≈', '/', '√', '·', 'f', 'x₁'],
      compute: (v) => {
        const f0 = PANEL_K / Math.sqrt(n(v.mass) * n(v.gap));
        return [
          { label: 'RESONANT FREQUENCY', value: f0, quantity: 'frequency', meaning: 'frequency:point' },
          // A BAND, not f₀ again (bug pass 2, 2026-09-30): this row printed the
          // resonance a second time under a label promising a range.
          { label: 'USEFUL BAND (≈ ±½ oct)', text: `${fmt(f0 / Math.SQRT2)}–${fmt(f0 * Math.SQRT2)} Hz` },
        ];
      },
      steps: (v) => {
        const f0 = PANEL_K / Math.sqrt(n(v.mass) * n(v.gap));
        return [
          `f₀ = ${PANEL_K_TXT} ÷ √(${fmt(n(v.mass))} kg/m² × ${fmt(n(v.gap))} m) = ${fmt(f0)} Hz.`,
          `A heavier panel or a deeper gap tunes LOWER; the absorber works from roughly half an octave below ${fmt(f0)} Hz to half an octave above it.`,
        ];
      },
    },
    {
      key: 'helmholtz',
      name: 'Perforated-panel Helmholtz resonance',
      inputs: ['openPct', 'depth', 'thick', 'hole', 'temp'],
      formula: 'f₀ ≈ (c/2π)·√(P / (d·(t + 0.8·D)))',
      plainFormula:
        'The resonant frequency is about the speed of sound over two pi, times the square root of the open-area fraction divided by the product of the cavity depth and the effective neck length.',
      explain:
        'In a Helmholtz (perforated-panel) absorber, the air in the holes resonates against the air in the cavity behind the panel. More open area or shorter necks (the holes through the panel) tune it higher; a deeper cavity tunes it lower. The effective neck length adds a little (0.8 × hole diameter) to the panel thickness because the moving plug of air extends past the holes.',
      keySymbols: ['≈', 'c', '/', 'π', '·', '√', 'f', 'x₁'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const P = n(v.openPct) / 100;
        const d = n(v.depth);
        const t = n(v.thick);
        const D = n(v.hole);
        const f0 = (c / (2 * Math.PI)) * Math.sqrt(P / (d * (t + 0.8 * D)));
        return [
          { label: 'RESONANT FREQUENCY', value: f0, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'EFFECTIVE NECK LENGTH', value: t + 0.8 * D, quantity: 'length', unit: 'mm', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const P = n(v.openPct) / 100;
        const d = n(v.depth);
        const t = n(v.thick);
        const D = n(v.hole);
        const neck = t + 0.8 * D;
        const f0 = (c / (2 * Math.PI)) * Math.sqrt(P / (d * neck));
        return [
          `Open-area fraction P = ${fmt(P)}; effective neck length = t + 0.8·D = ${fmt(t)} + 0.8×${fmt(D)} = ${fmt(neck)} m.`,
          `f₀ = (${fmt(c)}/2π)·√(${fmt(P)} ÷ (${fmt(d)} × ${fmt(neck)})) = ${fmt(f0)} Hz.`,
          `More open area or shorter necks tune HIGHER; a deeper cavity tunes LOWER.`,
        ];
      },
    },
  ],
};

const TRANSMISSION: Workspace = {
  id: 'transloss',
  name: 'Transmission Loss',
  tagline: 'Mass-law sound isolation',
  section: 'rooms',
  reportPrefix: 'TL',
  intro:
    'When a sound passes through a single wall or panel, the amount it gets quieter is called transmission ' +
    'loss (TL). For a simple limp panel (one with little stiffness) it follows the MASS LAW: a heavier panel and a higher ' +
    'frequency both mean more isolation — about 6 dB for every doubling of either.',
  whyItMatters:
    'Isolation is where studios and venues spend real money. The mass law sets the best case for a single ' +
    'wall: it tells you the low-frequency isolation a given wall mass can buy, why bass leaks first, and why ' +
    'doubling drywall only adds ~6 dB. Real walls often measure below it — you need mass, decoupling, and air gaps to do better.',
  example:
    'A 25 kg/m² wall at 125 Hz: TL ≈ 20·log₁₀(25·125) − 47 ≈ 23 dB. The same wall at 1 kHz: ' +
    'TL ≈ 41 dB. Doubling the mass to 50 kg/m² adds ~6 dB everywhere.',
  mistakes: [
    'Expecting the mass law to hold everywhere — near the panel’s coincidence (critical) frequency, TL dips sharply below the prediction.',
    'Adding a second identical layer (leaf) tight against the first — you gain mass (~6 dB) but not the far bigger benefit of a decoupled, air-gapped double wall.',
    'Quoting one TL number as if isolation were flat — by the mass law it rises ~6 dB/octave, so bass is most often the weakest link.',
  ],
  warnings:
    'Field-incidence mass law: TL = 20·log₁₀(m·f) − 47 (m in kg/m², f in Hz) — the normal-incidence ' +
    'mass law less about 5 dB for sound arriving from all directions (Long, Architectural Acoustics, ' +
    'ch. 9). It describes a single limp panel only: it holds above the panel’s own resonance and ' +
    'below about half its coincidence (critical) frequency. Near that frequency stiffness takes over and TL dips ' +
    'well below this line — neither edge is computed here, because both need the panel’s stiffness. ' +
    'Near 0 dB (m·f below about 400) the simplified form departs from the full mass law by more ' +
    'than 0.5 dB; below m·f ≈ 224 the calculator gives no answer. Flanking paths are ignored. Rated partition ' +
    'performance is measured (ASTM E90 / STC, ISO 10140), not computed here.',
  glossary: ['Transmission Loss', 'Decibel', 'Sound Isolation', 'Mass Law', 'Frequency'],
  fields: [
    { key: 'mass', name: 'PANEL MASS (kg/m²)', quantity: 'number', meaning: 'number:panel-mass', nonNegative: true, placeholder: '25', help: 'Surface mass of the wall/panel, kilograms per square meter.', positive: true, warn: { test: (x) => x <= 0, msg: 'Mass must be greater than zero.' } },
    { key: 'f', name: 'FREQUENCY', quantity: 'frequency', meaning: ['frequency:point', 'frequency:edge'], placeholder: '125', help: 'The frequency you want the isolation at.', positive: true, warn: { test: (x) => x <= 0, msg: 'Frequency must be greater than zero.' } },
    { key: 'tlTarget', name: 'TARGET TRANSMISSION LOSS', quantity: 'db', nonNegative: true, placeholder: '40', help: 'An isolation figure (in dB) you want to achieve.', positive: true, warn: { test: (x) => x <= 0, msg: 'Target TL must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'massTL',
      name: 'Transmission loss from mass & frequency',
      inputs: ['mass', 'f'],
      formula: 'TL ≈ 20·log₁₀(m · f) − 47',
      plainFormula:
        'The transmission loss in dB is about twenty times the base-ten log of the panel mass times the frequency, minus 47.',
      explain:
        'This is how much quieter a sound gets as it passes through a single limp wall, worked out with the field-incidence mass law. A heavier wall and a higher frequency both mean more isolation — about 6 dB for every doubling of either. That is why bass leaks first and why doubling drywall only adds ~6 dB. It holds between the panel’s own resonance and about half its coincidence frequency; it ignores stiffness, the coincidence dip, and flanking paths, so real walls can measure well below it.',
      keySymbols: ['≈', '·', 'log₁₀', '−', 'f'],
      compute: (v) => {
        const m = n(v.mass);
        const f = n(v.f);
        const outside = massLawBelowZero(m, f);
        if (outside) return [{ label: 'OUTSIDE THE MASS LAW', text: outside, refusal: true }];
        const tl = massLawTl(m, f);
        return [
          { label: 'TRANSMISSION LOSS', value: tl, quantity: 'db' },
          { label: 'TL ONE OCTAVE UP', value: massLawTl(m, f * 2), quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const m = n(v.mass);
        const f = n(v.f);
        const outside = massLawBelowZero(m, f);
        if (outside) return [outside];
        const tl = massLawTl(m, f);
        return [
          `TL = 20·log₁₀(${fmt(m)} × ${fmt(f)}) − 47 = ${fmt(tl)} dB.`,
          `The mass law adds ~6 dB per octave and ~6 dB per doubling of mass, so it predicts the weakest isolation in the bass.`,
        ];
      },
      table: (v) => {
        const m = n(v.mass);
        const rows = [125, 250, 500, 1000, 2000, 4000].map((f) => [
          f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`,
          // A band below the mass law's 0 dB point is said in words, never a
          // negative TL (calc hunt 13, see MASS_LAW_ZERO_MF).
          massLawBelowZero(m, f) ? 'outside the mass law' : `${fmt(massLawTl(m, f))} dB`,
        ]);
        return { title: 'MASS-LAW TL BY BAND', cols: ['Frequency', 'TL'], rows };
      },
    },
    {
      key: 'massForTL',
      name: 'Panel mass for a target TL (reverse)',
      inputs: ['tlTarget', 'f'],
      formula: 'm = 10^((TL + 47)/20) / f',
      plainFormula:
        'The required panel mass equals ten raised to the quantity (target transmission loss plus 47) over twenty, then divided by the frequency.',
      explain:
        'The reverse of the mass-law calculation: the surface mass a wall needs to reach a target isolation at a given frequency. If the mass it demands is impractical, use decoupling and an air gap instead of more drywall. The mass law alone cannot describe how much those help.',
      keySymbols: ['x²', '/', 'f'],
      // A target whose mass overflows (audit R2, 2026-10-23) got the generic
      // "check for zeros" error, which names the wrong cause.
      refuse: (v) =>
        Number.isFinite(Math.pow(10, (n(v.tlTarget) + 47) / 20))
          ? null
          : 'That target is far beyond any real wall — the mass it needs is larger than any number this app can show. Enter a smaller target.',
      compute: (v) => {
        const tl = n(v.tlTarget);
        const f = n(v.f);
        const m = Math.pow(10, (tl + 47) / 20) / f;
        return [
          { label: 'REQUIRED PANEL MASS (kg/m²)', value: m, quantity: 'number', meaning: 'number:panel-mass' },
          { label: 'MASS IN lb/ft²', value: m * 0.204816, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const tl = n(v.tlTarget);
        const f = n(v.f);
        const m = Math.pow(10, (tl + 47) / 20) / f;
        return [
          `m = 10^((${fmt(tl)} + 47)/20) ÷ ${fmt(f)} = ${fmt(m)} kg/m² (${fmt(m * 0.204816)} lb/ft²).`,
          `If that mass is impractical, use decoupling and an air gap instead of more drywall. The mass law alone can’t describe how much those help.`,
        ];
      },
    },
  ],
};

export const WORKSPACES_ROOMS_ADVANCED: Workspace[] = [EYRING, DIFFUSER, ABSORBER, TRANSMISSION];
