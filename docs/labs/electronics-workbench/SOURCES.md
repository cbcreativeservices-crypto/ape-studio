# Electronics Workbench Lab: sources and unknowns (internal)

⏸ Electronics Workbench Lab is parked in the harness until the owner's Phase 6 go [MD:D89]

Internal record. Learners never see sources, makers, model names or citations
(DECISIONS.md E13; the DJ lab's rule). The facts must still be right; this file
is where they are checked.

Written 2026-12-14 night by DOC-1 (Claude, Opus 5.5) from what was on disk at
about 23:40: the engines in `src/screens/lab/electronics/engine/`, the bench
models in `benches/`, the lesson and case data in `data/`. The spec's own source
list (spec §18, R1 to R10) is described in DECISIONS.md; its full titles and links
are in the spec file in Downloads and were NOT re-read for this record. The
engine headers say the spec's numbers "were checked by calculation in the engine
tests"; that is a check of arithmetic, not of outside documents.

Status words used below:

- **exact (mathematics)**: follows from the formula; true for the ideal model.
- **standard value**: fixed by a published convention or standard.
- **TYPICAL value, varies by part**: a common figure for real parts; the lesson
  must say "about", "in this model" or "varies".
- **THIS MODEL's assumption**: a number the lab chose so the bench has one answer;
  it is never presented as a property of real parts.

"Calculator" means the app's Calculator Lab function the engine CALLS (the engines
never copy a calculator formula): `workspace/function`, from
`src/screens/lab/calc/workspaces/levels.ts` (`WORKSPACES_LEVELS`) or
`powerElec.ts` (`WORKSPACES_POWER_ELEC`).

Lessons are numbered 1 to 20; "Case 20" is Lesson 20's three-job case
(`data/case20.ts`); Cases A, B, C are the final cases.

## Fact clusters

| # | Fact cluster | Where the app's number comes from | Used on | Source | Status |
|---|---|---|---|---|---|
| F1 | Ohm's law and power: I = V ÷ R, P = V × I = V² ÷ R | Calculator `ohmspower/pFromVZ`, called by `supply.ts` (benchSupply), `diode.ts` (ledCircuit), `transistor.ts` (mosfetSwitch), `reactance.ts` (inductorOnSource). `network.ts` solveDc holds its own nodal algebra (no calculator solves a whole network); its header says its tests cross-check it against the calculator functions | 2, 3, 5, 10, 12, 13, 20 | basic circuit theory | exact (mathematics) |
| F2 | Series and parallel resistance; a parallel path changes an in-circuit Ω reading | `network.ts` solveDc and equivalentResistance (own algebra); Calculator `electronics/parallelR` called by `filter.ts` and `loading.ts` | 4, 5, 8, 11, 20; Lesson 19's Ω table (data only, see U1) | basic circuit theory | exact (mathematics) |
| F3 | The voltage divider and loading: Vout = Vin × R2 ÷ (R1 + R2); a load across the lower leg lowers the output | Calculator `electronics/divider`, called by `signal.ts` (dividerRatio: generator into a load, chain attenuator), `loading.ts`, `filter.ts` (loaded pass band), `stages.ts` (sourceLoading); `network.ts` for Lesson 4's loaded divider and Case 20's wiper | 4, 6, 7, 8, 15, 20 | basic circuit theory | exact (mathematics). The LOG taper (10 % of the track at half rotation, two straight pieces) is THIS MODEL's assumption, labeled an illustration |
| F4 | Meter rules: volts across, current in series with the red lead in the A jack, no Ω or continuity on a powered circuit, the A jack across a source is a short, "no stable reading" on a point with no path | `meter.ts` readMeter refusals (`ohms_on_powered`, `current_jack_across_source`, `wrong_jack_for_volts`, `wrong_jack_for_current`, `wrong_jack_for_ohms`, `needs_two_points`, `current_needs_series`); `case20.ts` (`ohms_on_powered`) | 5, 20; Lesson 19 and Cases A, B (data only) | spec §3 and R1 (a meter maker's guide, per DECISIONS.md; NOT re-read); otherwise general engineering reference, NOT individually checked | the rules: general engineering reference, NOT individually checked. `BEEP_THRESHOLD_OHMS` 30 Ω: THIS MODEL's assumption (learner text says only "below 500 Ω", lesson05 header). `METER_INPUT_10M` 10 MΩ: TYPICAL value, varies by part |
| F5 | Resistor color bands and tolerance: digits, multiplier, tolerance band; a value never starts with black | `resistors.ts` decodeFourBand, `BAND_COLORS` | 3; Lesson 19 board A's bands (data only) | the resistor color code standard IEC 60062 | standard value (see U12 on gray, orange and yellow tolerance bands) |
| F6 | Preferred values (E12 list) | `resistors.ts` `E12_OHMS`, 100 Ω to 100 kΩ, 37 values | 3, 4, 5 (sliders) | the preferred number series for resistors, IEC 60063 | standard value |
| F7 | Power rating is a limit, not a target; derating is the maker's data sheet's call | `resistors.ts` ratingCheck, `DERATING_NOTE`; `rc.ts` capacitorFit, `MARGIN_NOTE` | 3, 9 | general engineering reference, NOT individually checked | the comparison is exact (mathematics); the model gives NO margin number on purpose |
| F8 | RC time constant and the charge curve: τ = R × C; 63.2 % at τ, 99.3 % at 5τ | Calculator `electronics/rcTau` (τ), closed form in `rc.ts` rcAt and curve | 9 | basic circuit theory | exact (mathematics) |
| F9 | Reactance: XL = 2πfL, Xc = 1 ÷ (2πfC); an ideal inductor is a wire to steady DC | Calculator `electronics/xl` and `electronics/xc`, called by `reactance.ts`; `electronics/xc` also by `case20.ts` c1AtTestSignal | 9 (coupling capacitor), 10, 20 | basic circuit theory | exact (mathematics) |
| F10 | Transformer turns ratio and impedance: Vs = Vp ÷ N, Zp = N² × RL; only a changing current transfers | Calculator `transformer/zFromRatio` and `transformer/ratioFromZ` (from `WORKSPACES_POWER_ELEC`), called by `reactance.ts` transformer | 10 | basic circuit theory | exact (mathematics) for the ideal part. The switch-on pulse width (`SWITCH_ON_PULSE.tauS` 0.0005 s) is THIS MODEL's assumption (an illustration) |
| F11 | First-order filter cutoff and slope: fc = 1 ÷ (2πRC), −3.0103 dB and ±45° at fc, slope toward 6.02 dB per octave; a load raises the cutoff | Calculator `electronics/rcCutoff`, `electronics/parallelR`, `electronics/divider`, `level/ampToDb`, called by `filter.ts`; `rc.ts` couplingCap uses `electronics/rcCutoff` | 9, 11 | basic circuit theory | exact (mathematics) |
| F12 | Diode drop and rectification: half-wave pulses at the line frequency, a bridge at twice it; one drop half-wave, two drops in a bridge | `diode.ts` rectifier, rectified, rectifiedWave | 12, 16, Case C | basic circuit theory | the pulse rate and the drop count: exact (mathematics). `RECT_DIODE_DROP_V` 0.7 V: TYPICAL value, varies by part (THIS MODEL holds it fixed; lesson12 never states it as a fact) |
| F13 | LED resistor sizing: I = (Vs − Vf) ÷ R; no resistor means nothing limits the current | `diode.ts` ledCircuit, Calculator `ohmspower/pFromVZ` | 12, 13 (the switch view's 330 Ω LED) | basic circuit theory | the formula: exact (mathematics). `LED_FORWARD_VOLTS_DEFAULT` 2 V and `LED_RATED_AMPS` 0.02 A: TYPICAL value, varies by part (a red indicator LED) |
| F14 | Transistor regions and headroom: cutoff, active, saturation; centered bias gives equal room; the stage inverts | `transistor.ts` commonEmitter, headroom, collectorWave | 13 | basic circuit theory | the arithmetic: exact (mathematics). `CE_VSAT_V` 0.2 V and the given-current method: THIS MODEL's assumption. `MOSFET_MODEL_THRESHOLD_V` 2 V: THIS MODEL's assumption |
| F15 | Op-amp gain and output limits: non-inverting 1 + Rf ÷ Rg, inverting −Rf ÷ Rin; the output stops short of the rails; a single supply needs a mid-rail reference | `opamp.ts` closedLoopGain, opampOutput, inputSwing, outputWave (own algebra: no calculator has op-amp gain) | 14; Lesson 19 (data only); Case B (engine variants, no bench yet) | basic circuit theory | the gains: exact (mathematics). Output limits ±4 V on ±5 V and 1 V to 4 V on 5 V, the 2.5 V reference: THIS MODEL's assumption |
| F16 | Summing and differential stages: coherent signals add as phasors, unrelated ones as power; a differential receiver keeps the difference and rejects what both wires share | `stages.ts` summingAmp, uncorrelatedSum, differentialReceiver (CMRR ratio through Calculator `level/dbToAmp`) | 15 | basic circuit theory | exact (mathematics). Any CMRR figure is an input the caller gives (Lesson 15 uses the ideal receiver) |
| F17 | Source loading and buffers: a high source impedance into a low input loses level; a buffer with a high input impedance keeps it; an output has a lowest load | `stages.ts` sourceLoading (Calculator `electronics/divider`, `level/ampToDb`), outputLoadCheck | 8, 15; 17 (output buffer symptom) | basic circuit theory | the divider: exact (mathematics). `INSTRUMENT_SOURCE_OHMS`, `LOW_INPUT_OHMS`, `BUFFER_INPUT_OHMS`, `STAGE_MIN_LOAD_OHMS` and Lesson 15's 10 kΩ, 10 kΩ, 1 MΩ: THIS MODEL's assumption |
| F18 | Reservoir ripple, the short formula ΔV ≈ I ÷ (f × C), and when it is only rough | `psu.ts` reservoirRipple and rippleWave (`model: 'short_formula'` on Lesson 16, `'auto'` for Case C); the simplified charge and discharge model in `diode.ts` reservoirSolve | 12 (smoothing), 16, Case C | general engineering reference, NOT individually checked (the formula is the common small-ripple approximation) | the formula: exact (mathematics) under its stated conditions. `PSU_APPROX_FRACTION` 0.05, `PSU_SHORT_FORMULA_LIMIT_FRACTION` 0.5, `RIPPLE_APPROX_FRACTION` 0.1: THIS MODEL's assumption |
| F19 | Regulator dropout and heat: P = (Vin − Vout) × I; below the dropout the output follows the input | `psu.ts` regulatorCheck | 16 | basic circuit theory for the heat | the heat: exact (mathematics). `REG_DROPOUT_V` 2 V and `REG_HEAT_LIMIT_W` 1 W: THIS MODEL's assumption (real dropout varies by part) |
| F20 | Sampling, the Nyquist limit and aliasing: f_alias = abs(f − fs × round(f ÷ fs)), Nyquist = fs ÷ 2 | `sampling.ts` aliasFrequency, samples, aliasWave, sampleView | 17 | the sampling theorem (basic signal theory) | exact (mathematics). fs 8 kHz and the ideal brick-wall filter: THIS MODEL's assumption |
| F21 | Clipping at full scale: a wave clipped at the converter stays clipped whatever the later digital volume; an amplifier clips at its output limit | `sampling.ts` quantize, converterChain, sampleView; `opamp.ts` (clamp); `transistor.ts` (clamp) | 13, 14, 17; Case B | basic signal theory | the behavior: exact (mathematics). `ANALOG_STAGE_LIMIT_V` 10, `CONVERTER_FULL_SCALE_V` 2, `DAC_FULL_SCALE_V` 2, `OUTPUT_STAGE_LIMIT_V` 5, `LESSON17_LEVEL_PEAK_V`: THIS MODEL's assumption |
| F22 | Decibels: 20 × log10 of a voltage ratio, 10 × log10 of a power ratio; 2× = +6.02 dB, half power point −3.01 dB | Calculator `level/ampToDb`, `level/powToDb`, `level/dbToAmp`, called by `signal.ts`, `chain.ts`, `filter.ts`, `loading.ts`, `stages.ts`, `sampling.ts`, `psu.ts` | 6, 7, 8, 11, 15, 17 | basic circuit theory | exact (mathematics) |
| F23 | RMS of a wave: sine peak ÷ √2, square peak, triangle peak ÷ √3; with an offset √(RMS² + offset²) | Calculator `ohmspower/peakToRms` and `ohmspower/rmsToPeak` (sine), called by `signal.ts`; square and triangle held in `signal.ts` `RMS_FACTOR` (no calculator has them) | 6, 7, 10, 15, 20 | basic circuit theory | exact (mathematics) |
| F24 | Scope reading: divisions, probe factor (×10 probe with the scope on ×1 reads ten times small), AC coupling removes DC, trigger must sit inside the wave | `scope.ts` scopeView, scopeTrace, acCoupledOffsetAt | 6, 7, 16, 20 | spec R2, R3 (scope and probe tutorials, per DECISIONS.md; NOT re-read) | the arithmetic: exact (mathematics). `AC_COUPLING_CUTOFF_HZ` 10 Hz: THIS MODEL's assumption (illustrative; a real scope's figure is in its data) |
| F25 | Scope reference clip: it is joined to wall-power ground through the scope's cord, so it goes only on the marked reference point; a differential probe measures between two other points | `scope.ts` checkClip, `CLIP_NOT_ON_REFERENCE_MESSAGE` | 6; Cases B, C (data only) | spec §3 and R2, R3 (NOT re-read); general engineering reference, NOT individually checked | general engineering reference, NOT individually checked (no number) |
| F26 | Signal generator output resistance: the level is the open-circuit value; 50 Ω into 50 Ω halves it | `signal.ts` `GEN_SOURCE_OHMS`, generatorOutput | 6 | general engineering reference, NOT individually checked | 50 Ω: standard value for bench generators (the model labels the open-circuit level; real generators may label the 50 Ω load level, said in the header) |
| F27 | Current-limited bench supply: constant voltage until the limit, then constant current | `supply.ts` benchSupply | 3, 10 (the limit holding a DC short) | general engineering reference, NOT individually checked | exact (mathematics) for the ideal supply |
| F28 | XLR conductor roles: pin 1 shield, pins 2 and 3 the signal pair; continuity end to end and isolation between pins | `cable.ts` cableCircuit, expectedTable, diagnose | 5, 18 (connector card), Case A | general engineering reference, NOT individually checked | the pin roles: standard value. `CONDUCTOR_OHMS` 0.2 Ω and `BRIDGE_OHMS` 0.1 Ω: THIS MODEL's assumption (Lesson 5 passes 0 Ω; Case A's data asks for 0.3 Ω and 0.2 Ω) |
| F29 | Wall-power frequency 50 or 60 Hz; full-wave ripple at 100 or 120 Hz | `diode.ts` `RECT_LINE_HZ`, `psu.ts` `PSU_RIPPLE_HZ`, `CASE_C_RIPPLE_HZ` 100 | 12, 16, Case C | general engineering reference, NOT individually checked | standard value |
| F30 | Soldering and board practice: what a good and a bad joint look like, a look is a clue not proof, lead-free solder still makes fumes, never solder in powered equipment; no temperatures and no seconds (E22) | no engine; `data/lesson18.ts` cards; `data/lesson19.ts` board (bridge, lifted pad, missing bypass capacitor, reversed electrolytic) | 18, 19 | spec R8 (solder fume guidance) and R9 (lead overview), per DECISIONS.md; NOT re-read | general engineering reference, NOT individually checked (no number on purpose) |
| F31 | Bench fault-finding order: hazard check first, then readings in signal order, a stage is proven by the reading before it right and the reading after it wrong, diagnose only with the evidence in, act with POWER OFF, then measure again | `chain.ts` provenFault and locateFault (`READING_TOLERANCE` 0.05); `cable.ts` diagnose (all three through paths and every pair isolated before naming a fault); `case20.ts`; `pages/caseFlow.ts` | 7, 20; Cases A, B, C | spec §12 and §13 (NOT re-read); general engineering reference, NOT individually checked | the order: general engineering reference, NOT individually checked. The ±5 % match: THIS MODEL's assumption |
| F32 | Stop-work hazards: an exposed wall-power section, a tube amplifier chassis, stored charge in real equipment, a cracked cover with bare metal: stop, leave it, report; the lab teaches no discharge method and no wall-power or tube step | no engine; `data/lesson01.ts` (critical cards), `data/case20.ts` job 3, `data/caseC.ts` job 3, `pages/caseFlow.ts` (nothing on the bench works before the hazard check is right) | 1, 20, Case C; recalled in 9 (power off does not empty a capacitor) | spec §3 and §13; the Grounding & Electrical lab (protective earth); NOT re-read | owner and spec build rule (no number). The ten critical items go to the qualified reviewer the owner names (E16) |

## UNKNOWNS / NOT VERIFIED

Anything a lesson states that the engines do not compute, or that this record
could not confirm. Never drawn or stated as known.

- U1 (CLOSED 2026-12-15): Lesson 19's board now has an engine, `engine/board.ts`, and a bench model,
  `benches/lesson19Model.ts`. The figures first kept only in `data/lesson19.ts`'s header (DC levels 9 V, 4.5 V,
  3.462 V on board B; the Ω table 100 kΩ, 19.09 kΩ, 9.091 kΩ, 110 kΩ, 0 Ω, OL; the signal gain 2 and 11) are
  computed there and pinned by `test/electronicsBenchE1_20261214.test.ts`. The hand check of 2026-12-14 still
  agrees (9 × 6.25 kΩ ÷ 16.25 kΩ = 3.462 V; 10 kΩ ∥ 100 kΩ = 9.091 kΩ; R4 + 9.091 kΩ = 19.09 kΩ). V DC readings
  use a 10 MΩ meter input (`METER_INPUT_10M`), a typical figure for a digital multimeter, not one maker's.
- U2: Cases A, B and C: the engines hold their variants (`cable.ts` diagnose,
  `opamp.ts` `CASE_B_PARAMS` and caseBReadings, `psu.ts` noiseEvidence), but no
  bench model wires them yet (`pages/registry.tsx` `CASE_BENCHES` is empty). Every
  case reading is therefore the data file's word until a bench model computes it.
- U3: Case C's spectrum readings ("peaks at 100 Hz, 200 Hz and 300 Hz", "no peaks
  above the noise floor") are not computed by any engine: `psu.ts` models the rail
  ripple as ONE component at the ripple frequency and has no noise floor constant.
- U4: Case B's Ω reading across Rf with POWER off (30 kΩ or 10 kΩ, "Rf alone") is
  not computed by any engine (`opamp.ts` has no resistance reading).
- U5: Case A's strain-relief readings (`ca_sr_a`, `ca_sr_b`) and "bent at end A
  versus end B" are not representable in `cable.ts`, which has one `flexed` flag
  for the whole cable.
- U6: Lessons 1 and 18 (decision cards) state bench and soldering practice with no
  engine behind them. Their sources (spec R8, R9, R10) were NOT re-read.
- U7: "A real meter's input is about 10 MΩ" (Lesson 5 points): TYPICAL, not checked
  against any one meter.
- U8: "0.7 V is only a rough figure for some silicon diodes" (Lesson 12 quick check):
  TYPICAL, not checked against any data sheet.
- U9: A real scope's AC-coupling corner and its probe loading are not modeled
  (`scope.ts` uses an illustrative 10 Hz and an ideal probe).
- U10: Real audio-taper ("log") potentiometer curves: maker-specific; the lab's is
  an illustration and says so.
- U11: Real op-amp output limits, regulator dropout, LED forward voltage, transistor
  saturation voltage and MOSFET gate voltage for full conduction: all per part. The
  lab's values are THIS MODEL's.
- U12: The resistor color code's tolerance bands. CHANGED 2026-12-16 (Comp B F-0013):
  `resistors.ts` now gives orange 0.05 %, yellow 0.02 %, gray 0.01 %, the 2016 edition
  (IEC 60062) as summarized in a public reference; gray 0.05 % was an older maker
  convention and some charts still show it. Read from a summary, not the paid standard
  itself. No lesson shows these bands today (Lesson 3 uses gold).
- U13: Lesson 19 board E's supply spikes: a drawn illustration with no scale (its
  MODEL line says so). No number exists.
- U14: The width of the transformer's switch-on pulse on steady DC (Lesson 10): an
  illustration; a real part's pulse depends on its winding resistance and inductance.
- U15: Nothing in this lab plays sound (E12). No audible claim is made or checked.
- U16: The qualified electronics and bench-safety reviewer (E16) has not been named;
  the spec's ten critical items (§13) are not yet reviewed by such a person.
- U17: The outside documents R1 to R10 (spec §18) were not re-read for this record or,
  per DECISIONS.md, by the build.

## Wording rules the facts obey

- No maker, brand, model or part-number names in learner text (E13). A scan of
  `data/`, `benches/` and `engine/` on 2026-12-14 night found none. Generic class
  names only ("op-amp, 8 pins", "electrolytic", "film").
- No agency or standards names in learner text (E13). The names in this file are
  for the record only.
- Never a "safe" verdict. A part or a reading is "inside its rating" or "over
  rating", never "safe"; a hazard answer ends in stop, leave it, report. A scan of
  `data/` found no "safe" in learner text.
- Suggested starting points, never rules: the lab says "in this model", "about",
  "varies", "the maker's data sheet decides", and gives no universal margin
  (resistor power, capacitor voltage) and no universal threshold (continuity beep).
- No temperatures, no seconds, no "hold for N" in soldering text (E22).
- "Wall power", never "mains" (build rule).
- Every assumed number is named as this model's ("in this model"), and an assumed
  value is never stated as a fact about real parts (for example the 0.7 V diode drop
  and the 2 V LED drop).
- An impossible or refused result is words, never a number (D53): the engines
  return `{ ok: false, reason, message }` and `fmt.ts` prints `NO_READING` for any
  value that is not a finite number.
- Knowledge, never skills: a screen is not practice with a real iron or a real meter.
