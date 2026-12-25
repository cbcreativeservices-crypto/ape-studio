/**
 * Workspace: Sound & Wave — frequency · period · wavelength · speed of sound.
 * The EXEMPLAR workspace: every other workspace file follows this pattern.
 * Consolidates spec calculators 1, 2, 3, 4 and 12 (owner inventory 2026-07-29).
 */
import type { Workspace } from '../calcTypes';
import { AIR_TEMP_FIELD, fmt, snapWhole, speedOfSoundAir } from '../calcUnits';

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

export const WS_WAVE: Workspace = {
  id: 'wave',
  name: 'Sound & Wave',
  tagline: 'Frequency · period · wavelength · speed of sound',
  section: 'waves',
  intro:
    'These four quantities come up again and again in audio work. Pick what you are trying ' +
    'to determine, enter what you know, and the lab shows the result, the worked steps, and why ' +
    'you would care on a real job.',
  whyItMatters:
    'Wavelength connects a sound’s frequency to real distances: it decides room-mode ' +
    'frequencies, speaker spacing, mic-placement interference, and absorber depth. Period is the ' +
    'time one cycle takes: it helps you work with delays, LFOs (slow control waves), and digital processing.',
  example:
    'A 100 Hz tone at 20 °C: speed of sound ≈ 343 m/s, so λ = 343 ÷ 100 ≈ 3.43 m (11.3 ft). Its ' +
    'quarter wavelength ≈ 0.86 m — that is why a porous absorber needs roughly that depth (or an ' +
    'air gap) to reach down to 100 Hz, and why a mic 0.86 m from a wall picks up a dip near 100 Hz.',
  mistakes: [
    'Using 1130 ft/s and 343 m/s interchangeably without tracking units — keep one system per calculation.',
    'Forgetting temperature: from a cold morning load-in (10 °C) to a hot show (30 °C), the speed of sound changes ~3.5% — enough to throw off alignment.',
    'Confusing period (time of ONE cycle) with wavelength (LENGTH of one cycle) — both belong to the same wave, but one is a time and the other is a length.',
    'Working out the lowest room mode as if the room length were one full wavelength — in that mode (the first axial mode), the room length is HALF a wavelength (f = c ÷ 2L).',
  ],
  warnings:
    'Speed of sound here is the classroom dry-air model c = 331.3·√(1 + T/273.15). Humidity and ' +
    'pressure shift it slightly (<1% in normal rooms); formal room-acoustic measurement is the ' +
    'domain of ISO 3382, not this teaching tool.',
  glossary: ['Frequency', 'Wavelength', 'Period', 'Sound Wave', 'Speed of sound', 'Standing wave'],
  fields: [
    { key: 'f', name: 'FREQUENCY', quantity: 'frequency', meaning: ['frequency:point', 'frequency:edge'], positive: 'FREQUENCY must be above 0 — a 0 Hz tone has no cycles, so it has no period or wavelength.', placeholder: '100', help: 'Cycles per second of the tone or band of interest.' },
    { key: 't', name: 'PERIOD', quantity: 'time', meaning: 'time:period', defaultUnit: 'ms', positive: true, placeholder: '10', help: 'Time for ONE complete cycle.' },
    { key: 'temp', name: 'AIR TEMPERATURE', quantity: 'temperature', signed: true, ...AIR_TEMP_FIELD, placeholder: '20', help: 'Sets the speed of sound in the classroom dry-air model.' },
    { key: 'dist', name: 'DISTANCE', quantity: 'length', meaning: ['length:boundary', 'length:pathdiff', 'length:wavelength'], positive: true, placeholder: '3.43', help: 'A physical distance — boundary gap, driver spacing, room dimension.' },
    {
      key: 'fKnown',
      name: 'FREQUENCY',
      quantity: 'frequency',
      meaning: ['frequency:point', 'frequency:edge'],
      positive: 'FREQUENCY must be above 0 — at 0 Hz nothing cycles, so there are no cycles to count.',
      placeholder: '1000',
      help: 'The frequency whose cycles you are counting over the distance.',
    },
  ],
  functions: [
    {
      key: 'period',
      name: 'Period from frequency',
      inputs: ['f'],
      formula: 'T = 1 / f',
      plainFormula: 'Period equals one second divided by the frequency.',
      explain:
        'Frequency is how many cycles happen each second; period is how long a single cycle lasts. They are reciprocals, so as frequency rises the period shrinks. Enter a frequency in hertz to get the time of one cycle — the basis for delay times, LFO rates, and sample timing.',
      keySymbols: ['T', '/', 'f'],
      compute: (v) => {
        const f = n(v.f);
        return [
          { label: 'PERIOD', value: 1 / f, quantity: 'time', meaning: 'time:period', unit: 'ms' },
          { label: 'CYCLES PER SECOND', value: f, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const f = n(v.f);
        return [
          `One cycle takes 1 second divided by the number of cycles per second.`,
          `T = 1 ÷ ${fmt(f)} Hz = ${fmt(1 / f)} s = ${fmt(1000 / f)} ms.`,
        ];
      },
    },
    {
      key: 'freq',
      name: 'Frequency from period',
      inputs: ['t'],
      formula: 'f = 1 / T; ω = 2π·f',
      plainFormula:
        'Frequency equals one divided by the period; angular frequency equals two pi times the frequency.',
      explain:
        'This is the period calculation in reverse: from the time one cycle takes, you get how many cycles fit in a second. It also gives angular frequency (ω) — the same rate in radians per second, the form used in filter, phase, and reactance math, where one full cycle is 2π radians.',
      keySymbols: ['ω', 'π', '·', '/', 'T', 'f'],
      compute: (v) => {
        const f = 1 / n(v.t);
        return [
          { label: 'FREQUENCY', value: f, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'ANGULAR FREQUENCY ω (rad/s)', value: 2 * Math.PI * f, quantity: 'number', chainable: false },
        ];
      },
      steps: (v) => {
        const f = 1 / n(v.t);
        return [
          `f = 1 ÷ ${fmt(n(v.t))} s = ${fmt(f)} Hz.`,
          `Angular frequency (radians per second, used in filter/phase/reactance math): ω = 2π·f = 2π × ${fmt(f)} = ${fmt(2 * Math.PI * f)} rad/s.`,
        ];
      },
    },
    {
      key: 'speed',
      name: 'Speed of sound from temperature',
      inputs: ['temp'],
      formula: 'c = 331.3 · √(1 + T/273.15)',
      plainFormula:
        'The speed of sound equals 331.3 meters per second times the square root of one plus the temperature in Celsius divided by 273.15.',
      explain:
        'Sound travels faster in warmer air. This classroom dry-air model gives the speed from temperature alone (273.15 shifts Celsius onto the absolute Kelvin scale). Use it to convert between distance and time — the basis of delay alignment and the “about a foot per millisecond” rule of thumb.',
      // T here is air TEMPERATURE (°C), not the key's "period" — so it's left out
      // of the symbol list; the FORMULA ELEMENTS block names it instead.
      keySymbols: ['c', '·', '√', '/'],
      note: 'Classroom dry-air model — humidity/pressure effects (<1% typical) are left out.',
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        return [
          { label: 'SPEED OF SOUND', value: c, quantity: 'speed' },
          { label: 'TRAVEL PER MILLISECOND', value: c / 1000, quantity: 'length', unit: 'cm', chainable: false },
          { label: 'DELAY PER METER', value: 1 / c, quantity: 'time', unit: 'ms', chainable: false },
          { label: 'DELAY PER FOOT', value: 0.3048 / c, quantity: 'time', unit: 'ms', chainable: false },
        ];
      },
      steps: (v) => {
        const t = n(v.temp);
        const c = speedOfSoundAir(t);
        return [
          `c = 331.3 × √(1 + ${fmt(t)}/273.15) = ${fmt(c)} m/s.`,
          `Handy field numbers: sound covers ${fmt(c / 1000)} m (≈ ${fmt(c / 304.8)} ft) every millisecond — near room temperature, "about 1 ms per foot" is the classic rule of thumb.`,
        ];
      },
    },
    {
      key: 'wavelength',
      name: 'Wavelength from frequency',
      inputs: ['f', 'temp'],
      formula: 'λ = c / f',
      plainFormula: 'Wavelength equals the speed of sound divided by the frequency.',
      explain:
        'Wavelength (λ) is the physical length of one cycle in air — low notes have long waves, and high notes have short waves. It ties electrical audio to real space: room-mode frequencies, speaker spacing, mic-to-boundary interference, and how deep an absorber must be to affect a given frequency.',
      keySymbols: ['λ', '/', 'c', 'f'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const l = c / n(v.f);
        return [
          { label: 'WAVELENGTH λ', value: l, quantity: 'length', meaning: 'length:wavelength' },
          { label: 'HALF WAVE λ/2', value: l / 2, quantity: 'length', meaning: 'length:wavelength' },
          { label: 'QUARTER WAVE λ/4', value: l / 4, quantity: 'length', meaning: 'length:wavelength' },
          { label: 'EIGHTH WAVE λ/8', value: l / 8, quantity: 'length', chainable: false },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const f = n(v.f);
        return [
          `At ${fmt(n(v.temp))} °C the speed of sound is ${fmt(c)} m/s.`,
          `λ = ${fmt(c)} ÷ ${fmt(f)} = ${fmt(c / f)} m — the physical length of one cycle in air.`,
          `λ/2 = ${fmt(c / f / 2)} m matters for room modes and driver spacing; λ/4 = ${fmt(c / f / 4)} m for absorber depth and boundary cancellations.`,
        ];
      },
    },
    {
      key: 'distToFreq',
      name: 'Frequencies that fit a distance (reverse)',
      inputs: ['dist', 'temp'],
      formula: 'f = c / λ — with λ, λ/2, λ/4 read as the distance',
      plainFormula:
        'Frequency equals the speed of sound divided by the wavelength — reading a given distance as a full, half, or quarter wavelength.',
      explain:
        'This is the wavelength calculation in reverse. Instead of asking how long a frequency’s wave is, it asks at which frequencies THIS distance is a full, half, or quarter wave. Those are the frequencies most affected by a boundary gap, driver spacing, or room dimension.',
      keySymbols: ['λ', '/', 'c', 'f'],
      note: 'Shows the frequencies at which THIS distance is a full, half, or quarter wave.',
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = n(v.dist);
        return [
          { label: 'FULL-WAVE FREQUENCY', value: c / d, quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'HALF-WAVE FREQUENCY (room-mode f₁ for this dimension)', value: c / (2 * d), quantity: 'frequency', meaning: 'frequency:point' },
          { label: 'QUARTER-WAVE FREQUENCY (boundary cancellation)', value: c / (4 * d), quantity: 'frequency', meaning: 'frequency:point' },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const d = n(v.dist);
        return [
          `c = ${fmt(c)} m/s at ${fmt(n(v.temp))} °C.`,
          `This distance is one FULL wave of ${fmt(c / d)} Hz, a HALF wave of ${fmt(c / (2 * d))} Hz (a room ${fmt(d)} m long has its first axial mode there), and a QUARTER wave of ${fmt(c / (4 * d))} Hz (with a source or mic this far from a boundary, the reflection cancels the direct sound most near this frequency and its odd multiples).`,
        ];
      },
    },
    {
      key: 'cycles',
      name: 'Cycles fitting in a distance',
      inputs: ['fKnown', 'dist', 'temp'],
      formula: 'cycles = d / λ; phase = cycles × 360°',
      plainFormula:
        'The number of cycles equals the distance divided by the wavelength; the phase equals that number of cycles times 360 degrees.',
      explain:
        'Counts how many wavelengths fit in a path length, then turns the leftover fraction of a cycle into a phase angle (one whole cycle is 360°). This is how a path-length difference between two arrivals becomes a phase offset at a given frequency — the root of comb filtering and alignment errors.',
      keySymbols: ['λ', '/', '×', '°'],
      compute: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const lam = c / n(v.fKnown);
        const cycles = n(v.dist) / lam;
        // Whole up to float noise is whole (P17): 2.9999999999999996 cycles is a
        // 0° residual, not 360°.
        const frac = snapWhole(cycles) - Math.floor(snapWhole(cycles));
        return [
          { label: 'CYCLES IN THE DISTANCE', value: cycles, quantity: 'number', chainable: false },
          { label: 'TOTAL PHASE ROTATION', value: cycles * 360, quantity: 'angle', chainable: false },
          { label: 'RESIDUAL PHASE OFFSET', value: frac * 360, quantity: 'angle', meaning: 'angle:phase' },
        ];
      },
      steps: (v) => {
        const c = speedOfSoundAir(n(v.temp));
        const f = n(v.fKnown);
        const lam = c / f;
        const cycles = n(v.dist) / lam;
        return [
          `λ = ${fmt(c)} ÷ ${fmt(f)} = ${fmt(lam)} m.`,
          `${fmt(n(v.dist))} m ÷ ${fmt(lam)} m = ${fmt(cycles)} cycles; the fraction left over (${fmt((snapWhole(cycles) - Math.floor(snapWhole(cycles))) * 360)}°) is the phase offset between two arrivals with this path difference at ${fmt(f)} Hz.`,
        ];
      },
    },
  ],
};
