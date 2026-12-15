# Electronics Workbench Lab: the engine models (internal)

⏸ Electronics Workbench Lab is parked in the harness until the owner's Phase 6 go [MD:D89]

Internal document. Nothing here is shown to learners. The code is the source of
truth; this file states it in words so a reviewer can check it. Written 2026-12-14
night by DOC-1 (Claude, Opus 5.5) from the files on disk at about 23:40.

- Engines: `src/screens/lab/electronics/engine/` (24 files on 2026-12-15; the 20 described below plus `board.ts`,
  `caseA.ts`, `caseB.ts`, `caseC.ts`: see "State on 2026-12-15")
- Bench models (settings in, readouts out): `src/screens/lab/electronics/benches/`
- Lesson and case data: `src/screens/lab/electronics/data/`
- Sources and unknowns: `docs/labs/electronics-workbench/SOURCES.md`
- Decisions (every default PAUSED for the owner's review): `docs/labs/electronics-workbench/DECISIONS.md`

State on 2026-12-15 (after the expert + cognitive review; lead, Claude Fable 5.2). The paragraphs written on
2026-12-14 said "20 engine files, no `board.ts`, Lesson 19 has no bench model, the cases have no bench model". None
of that is true any more:

- 24 engine files. `board.ts` (Lesson 19's four boards: nets, DC levels, the Ω table, the signal view) is used by
  `benches/lesson19Model.ts` and `lesson19Layout.ts`. `caseA.ts`, `caseB.ts`, `caseC.ts` are used by
  `benches/caseAModel.ts`, `caseBModel.ts` (+ `caseBLayout.ts`) and `caseCModel.ts`. All three cases and Lesson 20's
  case are registered in `pages/registry.tsx` `CASE_BENCHES`.
- `board.ts` V DC readings (TP3 to TP4) go through `readMeter` with a real meter's input resistance,
  `METER_INPUT_10M` (10 MΩ), so board D's TP3 reads 0 V where the ideal meter read a floating value (review EX-E).
- `psu.ts` gained `rippleSpectrum(p)` (add-only) and a third ripple model, `model: 'charge_drain'` (ruling R14,
  second review, 2026-12-15): the simplified charge-and-drain model at EVERY ripple size. Lesson 16's RIPPLE scope,
  its SPECTRUM view and Case C's rail all read it; the short formula is only the figure printed as "SHORT FORMULA
  PREDICTS". Why: `model: 'auto'` hands back the short formula's own instant-recharge sawtooth while the ripple is at
  most 5 % of the rail, so "the formula predicts 100 mV and the scope reads 100 mV" was the formula agreeing with
  itself, and the healthy rail drew more spectrum lines (45) than the worn one (31). `'auto'` and `'short_formula'`
  are unchanged and no page reads them for a scope or spectrum any more.
  The figures the pages quote, scope reading then short formula. At 100 Hz ripple (50 Hz wall power): 95.31 mV /
  100 mV with 1000 µF and 10 mA; 854.5 mV / 1 V with 100 mA or 100 µF; 5.646 V / 10 V with 100 mA and 100 µF.
  At 120 Hz ripple (60 Hz wall power): 79.76 mV / 83.33 mV; 722.4 mV / 833.3 mV; 4.996 V / 8.333 V.
  Spectrum (lines above the noise floor, largest line RMS): healthy 18 peaks, 22.45 mV at 100 Hz (18 peaks,
  18.72 mV at 120 Hz); 100 µF or 100 mA 31 peaks, 219.5 mV (29 peaks, 183.7 mV); both 50 peaks, 1.709 V (49 peaks,
  1.495 V; its own state `e16_spectrum_huge`). Case C: healthy rail 95.31 mV on the scope, 18 peaks with 22.45 mV
  largest; healthy output 953.1 µV; injected noise at the output 20.95 mV, its 2 kHz line 7.069 mV; the failed
  capacitor's figures are unchanged (854.5 mV, 31 peaks, 219.5 mV).
  `caseC.ts` keeps its own private `transform` (the same DFT) and exports `largestLine`; Lesson 16 carries small
  copies of Case C's spectrum panel pieces, pinned equal by `test/electronicsReviewFX6_20261215.test.ts`.
  FOLLOW-UP (not done): one shared spectrum module for Lesson 16 and Case C.
- `transistor.ts` gained `CE_CURRENT_GAIN = 100` and `baseCurrentFor(ic)`: DISPLAY ONLY. Lesson 13 shows IB and
  IB SWING as collector current ÷ 100 and says the figure is assumed (real parts vary widely). The stage's own
  arithmetic does not use it.
- `fmt.ts` `fmtAmps(a, digits, zeroUnit)`: a zero prints in the unit the lesson works in ("0 µA" on Lessons 9
  and 10 through `lesson08Model.microAmps`, "0 mA" elsewhere).
- `scope.ts` probe mismatch message now says the voltages read ten times too small or too large and that the
  time and frequency readings stay true.
- Lesson 2's schematic always draws the circuit AS DESIGNED (`DESIGN_02`); a wiring fault shows on the breadboard
  view only, and the schematic view says the board does not match it (state `e02_fault_on_schematic`).
- Lesson 10's transformer on STEADY DC: PRI shows no reading (the current limit holds the source), SEC 0 V.
- Lesson 11 `FREQ_STOP_REACH = 0.01`: the FREQ fader catches the corner frequency within 1 % of its travel.
- The per-lesson MODEL lines in the table below were re-read from `data/` on 2026-12-15 (15 rows changed).

The engine sections further down were written on 2026-12-14 and were NOT rewritten on 2026-12-15: where one
disagrees with the list above, the list and the code win.

Every engine is pure TypeScript with zero React, Node-loadable and deterministic,
keeps SI units inside, and returns a refusal `{ ok: false, reason, message }` (the
message is learner text) instead of a number whenever a result would be impossible
or out of range. Only `fmt.ts` turns a value into readout text.

## One model per lesson

Each lesson's `model` field (`data/lessonNN.ts`), quoted exactly. It is said once,
under the drawing.

| Lesson | Title | MODEL line |
|---|---|---|
| 1 | Meet the electronics workbench | MODEL: a drawn, typical electronics bench. Real benches differ in layout and equipment, and each workplace sets its own rules. |
| 2 | Read a schematic, build a circuit | MODEL: ideal parts. The source holds exactly 5 V, the wires and the closed switch have no resistance, the open switch passes no current, and the resistor is exactly 1 kΩ. A real circuit will read a little differently. |
| 3 | Ohm’s law, power and ratings | MODEL: ideal parts. The supply holds exactly 12 V until it reaches its LIMIT, the wires have no resistance, and the resistor keeps its marked value however hot it would get. A real circuit will read a little differently. |
| 4 | Series, parallel and voltage dividers | MODEL: ideal parts. The source holds exactly 10 V, the wires have no resistance, each resistor is exactly 1 kΩ, and the potentiometer is a 2 kΩ track that changes evenly along its length, so POT 50 % puts the wiper at the middle. A real circuit will read a little differently. |
| 5 | The digital multimeter and cable testing | MODEL: ideal parts and wires (each whole cable wire reads 0 Ω); POWER OFF turns the 5 V source off and opens the switch; the meter is ideal, drawing no current on V DC and dropping no voltage on A DC, and in BEEP mode it shows only BEEP or OL. |
| 6 | Signal generator and oscilloscope | MODEL: an ideal generator fixed at a 1 kHz sine, 1 V peak with nothing connected, behind a 50 Ω output resistance; the scope draws no current, its trigger (which starts each trip of the trace across the screen at the same point on the wave) is fixed on the rising edge, AC coupling is shown after it has settled, and the probe is ideal. |
| 7 | Measurement literacy and signal tracing | MODEL: an ideal 1 kHz generator swinging from −1 V to +1 V (1 V peak) feeds an ideal attenuator that passes one fifth, an ideal gain stage (gain 2, output resting at 4.5 V DC on a 9 V supply) and an output stage that passes the signal to the load unchanged and blocks the DC; the scope is AC coupled, its RMS readout leaves out the DC level, and it sets its own VOLTS / DIV at each test point (1 V, 200 mV, 500 mV and 500 mV at TP1 to TP4). |
| 8 | Resistors, potentiometers and loading | MODEL: ideal resistors, a 1 V RMS test signal and a 10 kΩ potentiometer. SOURCE LOW is 0 Ω. The LOG taper is an illustration: real parts follow different curves. |
| 9 | Capacitors and RC time constants | MODEL: an ideal 10 µF capacitor with no leakage and no internal resistance, a 10 kΩ resistor, and a 5 V supply that switches on in an instant. DISCHARGE always starts from a full 5 V. |
| 10 | Inductors and transformers | MODEL: an ideal 10 mH inductor and an ideal 2 to 1 transformer, with no winding resistance, no losses and no core limits, fed by a 1 V RMS source with a current limit. The switch-on pulse on STEADY DC is an illustration: its shape shows that the pulse happens once and dies away, but its timing is not measured. |
| 11 | Passive filters | MODEL: an ideal resistor and capacitor driven by an ideal test signal source with no resistance of its own. Real parts sit only near their marked values. |
| 12 | Diodes, LEDs and rectifiers | MODEL: each diode is a fixed voltage drop one way and an open switch the other way; the LED drops 2 V; the rectifier runs from an isolated AC source of 6 V peak, never from wall power. On FULL-WAVE, CH1 shows the source as if it were measured on its own. On a real scope the two probes’ 0 V clips are joined inside the scope, so with one clip on the bridge’s input and the other on its − output, the scope itself would join those two points and short one of the bridge’s diodes. |
| 13 | Transistors: switch and amplifier | MODEL: a teaching model of one NPN transistor. You pick its collector current directly (in a real circuit the current into the base sets it), and in this model the collector cannot go below 200 mV. IB, the base current, is shown as the collector current ÷ 100: this model assumes a current gain of 100 (the collector current is 100 times the base current); a real transistor’s gain varies from part to part and with temperature. The MOSFET is an ideal switch that is fully on with 5 V on its gate in this model. |
| 14 | Op-amps, feedback and gain | MODEL: an ideal op-amp with no speed, bandwidth or noise limits. In this model its output cannot come closer than 1 V to either supply rail: ±4 V on ±5 V rails, and 1 V to 4 V on a single 5 V rail. In SINGLE SUPPLY, MID is an exact 2.5 V and C passes the whole signal. |
| 15 | Preamps, buffers and summing | MODEL: ideal op-amp stages and exact resistors. In this model the pickup is a 100 mV source with 10 kΩ of source impedance, the input it feeds is 10 kΩ, and the buffer has a 1 MΩ input impedance and a gain of exactly 1. The interference here is a steady +200 mV on both wires; real interference such as hum (a low buzz from wall power) rises and falls, and drops out the same way when it is equal on both wires. |
| 16 | DC power supplies and ripple | MODEL: ideal parts after the rectifier; the wall-power side is not modeled. The rail charges to 9 V at each recharge, and between recharges the load draws a steady current from the capacitor. The scope and the spectrum show that model, and the scope’s note gives the short formula’s prediction beside it. The spectrum’s noise floor is set at 500 µV. The regulator’s own small current is ignored, and in this model the regulator needs at least 2 V more at its input than at its output. |
| 17 | The analog / digital boundary | MODEL: a teaching converter that samples 8,000 times a second (8 kHz), far slower than the rate the phone plays sound at, with an ideal anti-alias filter that removes everything above 4 kHz and passes everything below. Real converters usually sample much faster first and do most of this filtering inside the converter chip; the drawing shows the filter as its own block to make its job visible. The samples are drawn without the converter’s rounding, which is far too fine to see at this size. |
| 18 | Soldering and connector workmanship | MODEL: drawings of joints and connectors, not photographs, and no real iron. Each drawing shows one clear fault or none; a real joint can have several faults at once. |
| 19 | Circuit boards and part identification | MODEL: ideal parts and an ideal op-amp whose output can reach 0 V and +9 V. The meter on V DC has a real meter’s 10 MΩ input. With POWER OFF, Ω readings are shown once they settle, with no path through U1 or any capacitor. Any spikes in the scope view are a drawing with no scale: on a real board a missing bypass capacitor may show nothing at this light load, or may let the chip break into a fast oscillation (a fast, unwanted swing of its own), and the drawn spikes stand for that. A real board reads a little differently. |
| 20 | Systematic troubleshooting | MODEL: ideal parts on a low-voltage board, with a 1 V RMS, 1 kHz test signal into TP1. The scope reads V RMS. With POWER OFF the test signal is unplugged, so the meter reads the unit’s own parts. Ω readings are shown once they settle: with C1 in the path, a real meter’s reading creeps for up to a minute first. A real unit reads a little differently. |

The cases carry the same field (`data/caseNN.ts`):

| Case | Title | MODEL line |
|---|---|---|
| Case 20 (Lesson 20's case) | Troubleshooting: three jobs on one unit | identical to Lesson 20's line above |
| A | Dead audio cable | MODEL: an ideal meter and a simple cable; in this model a good conductor reads 0.3 Ω from end to end, a stray strand of wire between two pins reads 0.2 Ω, and a break reads OL. A wire that breaks when the cable is bent reads OL here for as long as it is bent; a real one often flickers between OL and a low reading as the cable moves. A real cable and a real meter read a little differently. |
| B | Preamp with the wrong output | MODEL: an ideal op-amp on ±5 V rails whose output stops at +4 V and −4 V (a limit assumed for this model, not a real part’s figure); the coupling capacitor passes 1 kHz with no loss, and the Ω reading across Rf with POWER off shows Rf alone, where a real in-circuit reading can be lower because other parts sit in parallel with it. |
| C | Noise in an audio device | MODEL: a DC supply after its rectifier, with a 10 mA load. The ripple is at 100 Hz: a full-wave rectifier on 50 Hz wall power gives 100 Hz, and on 60 Hz wall power it would give 120 Hz. The bench follows the capacitor as it charges and drains, and with a healthy 1000 µF reservoir capacitor the rail ripple reads 95.31 mV peak to peak. The simple ripple formula, load current ÷ (ripple frequency × capacitance), assumes the capacitor refills in an instant, so the formula predicts more: 100 mV peak to peak for 1000 µF, a little more than the bench reads, and 1 V peak to peak for a 100 µF capacitor, where the bench reads 854.5 mV. Once the ripple is large, the formula is only rough. The spectrum’s noise floor is set at 500 µV. |

## Who uses which engine

From the imports in `benches/` (and `art/`, `dev/`). `data/` imports no engine.
Lessons 1 and 18 are card pages with no engine. Added since 2026-12-14: `board.ts` → lesson19;
`caseA.ts` → caseA; `caseB.ts` → caseB; `caseC.ts` → caseC and lesson16 (noise floor and spectrum range);
`psu.ts` → lesson16 and caseC; `transistor.ts` → lesson13.

| Engine | Bench models that import it |
|---|---|
| `network.ts` | lesson02, lesson03, lesson04, lesson05, case20 (also `art/schematic/sheet.ts`) |
| `supply.ts` | lesson03 |
| `resistors.ts` | lesson03 |
| `meter.ts` | lesson05 (also `art/panels/geometry.ts`; called inside `case20.ts`) |
| `cable.ts` | lesson05 (Case A planned) |
| `loading.ts` | lesson04, lesson08 |
| `signal.ts` | lesson06, lesson07, lesson09, lesson11, lesson15, case20 |
| `scope.ts` | lesson06, lesson07, lesson16 (also `art/panels/ScopePanel.tsx`, `geometry.ts`; called inside `case20.ts`) |
| `chain.ts` | lesson07 |
| `rc.ts` | lesson09 |
| `reactance.ts` | lesson09, lesson10 |
| `filter.ts` | lesson11 (also `dev/ArtCheckScreen.tsx`) |
| `diode.ts` | lesson12, lesson16 (its wave helpers are shared by opamp, psu, sampling, stages, transistor) |
| `transistor.ts` | lesson13 |
| `opamp.ts` | lesson14 (Case B planned) |
| `stages.ts` | lesson15 |
| `psu.ts` | lesson16 (Case C planned) |
| `sampling.ts` | lesson17 |
| `case20.ts` | case20 (Lesson 20) |
| `fmt.ts` | every bench model |

## network.ts: the linear DC network solver

**Models.** A small ideal DC circuit of resistors, ideal voltage sources, switches,
wires and opens, solved by modified nodal analysis with Gaussian elimination and
partial pivoting. Nets joined by 0 Ω parts merge; a net with no path to the
reference reads `null` (floating), never 0 V. With power off every source is
REMOVED (an open output). `equivalentResistance` removes the sources, applies a 1 V
test source and returns R = 1 V ÷ I, or `{ open: true }` (the meter's OL).

**Assumed constants.** None exported. Assumptions in the header: ideal parts; a
source has no internal resistance and no limit (the limit lives in `supply.ts`); an
ammeter in series is a 0 Ω wire with no burden voltage; where 0 Ω parts form a loop
the current is shared as if each had the same tiny resistance.

**Ranges.** Any finite volts; ohms finite and above 0 (the bench uses 100 Ω to
10 MΩ); bench-sized circuits (tens of parts).

**Refusals.** `duplicate_id`, `bad_value`, `no_reference`,
`reference_not_in_circuit`, `shorted_source`, `conflicting_sources`,
`sources_in_parallel`, `net_not_in_circuit` (equivalentResistance only),
`unsolvable` (a guard).

**Used by.** Lessons 2, 3, 4, 5, 20 (through `meter.ts`, `cable.ts`, `case20.ts`).

## supply.ts: the current-limited bench supply

**Models.** An ideal supply driving one resistive load: constant voltage while
V ÷ R is within the limit, else constant current at the limit with V = limit × R.
POWER off is an open output. I and P come from the Calculator's
`ohmspower/pFromVZ`.

**Assumed constants.** None beyond the ideal supply (no switching time, no
overshoot, no ripple, no output resistance).

**Ranges.** `SUPPLY_VOLTS_RANGE = { min: 0, max: 12 }`;
`SUPPLY_LIMIT_RANGE = { min: 0.001, max: 1 }` (or `null` for no limit);
`SUPPLY_LOAD_RANGE = { min: 0, max: 10e6 }` (or an open load).

**Refusals.** `not_a_number`, `volts_out_of_range`, `limit_out_of_range`,
`load_out_of_range`, `short_no_limit` (a 0 Ω load with no limit).

**Used by.** Lesson 3.

## resistors.ts: color code, power rating, E12 values

**Models.** (a) A four-band color code: nominal = (10 × d1 + d2) × multiplier,
min and max from the tolerance. (b) A rating check: power ÷ rated power; over 1 is
"over", otherwise "within its NOMINAL rating only", with the derating note. (c) The
E12 list.

**Constants (standard values, not assumed).** `BAND_COLORS`: black 0 ×1; brown 1
×10 1 %; red 2 ×100 2 %; orange 3 ×1e3; yellow 4 ×1e4; green 5 ×1e5 0.5 %; blue 6
×1e6 0.25 %; violet 7 ×1e7 0.1 %; gray 8 ×1e8 0.05 %; white 9 ×1e9; gold ×0.1 5 %;
silver ×0.01 10 %. `E12_OHMS`: the 12 mantissas 100, 120, 150, 180, 220, 270, 330,
390, 470, 560, 680, 820 times 1, 10 and 100, plus 100000 (37 values).
`DERATING_NOTE` (text, no number on purpose).

**Ranges.** The twelve colors; power at or above 0 W; rating above 0 W.

**Refusals.** `unknown_color`, `not_a_digit` (gold or silver as a digit),
`leading_zero` (black first), `not_a_tolerance` (a color with no tolerance
meaning), `not_a_number`, `bad_power`, `bad_rating`.

**Used by.** Lesson 3 (bands 1 kΩ brown, black, red, gold; 100 Ω brown, black,
brown, gold; the ¼ W and 2 W rating check).

## meter.ts: the digital multimeter

**Models.** A simulated meter that measures a `network.ts` circuit: V DC across two
nets (signed), A DC in series in place of a part's lead (an ideal 0 Ω ammeter), Ω
through equivalentResistance with every source removed (parallel paths included),
BEEP below a threshold. Leads with no conducting path read "no stable reading" in
words while a source is on; with no source on anywhere every point reads 0 V.

**Assumed constants.** `BEEP_THRESHOLD_OHMS = 30` (this model meter's continuity
setting, "not a universal number"). `METER_INPUT_10M = 10e6` (the optional
voltmeter input resistance; the default meter is ideal). `OL = 'OL'`.

**Ranges.** `inputOhms` finite and above 0, or null, undefined or Infinity (ideal).

**Refusals** (checked in this order). `bad_setting`, any `network.ts` refusal,
`probe_not_on_circuit`, `no_such_part`, `current_jack_across_source`,
`ohms_on_powered`, `wrong_jack_for_volts`, `wrong_jack_for_current`,
`wrong_jack_for_ohms`, `needs_two_points`, `current_needs_series`. Mode OFF is a
no-reading result, not a refusal.

**Used by.** Lesson 5; Lesson 20 (Ω readings inside `case20.ts`).

## cable.ts: an XLR cable on the meter

**Models.** A disconnected three-conductor cable built as a `network.ts` circuit,
pin numbers only (pin 1 shield, pins 2 and 3 the pair). Conditions `good`,
`open_pin2`, `swap_2_3`, `bridge_2_3` (at end A), `intermittent_pin3` (open only
while `flexed`). `diagnose` names a condition only when the readings rule out every
other one AND all three through paths and every pair's isolation are in; pin 1 alone
never names anything.

**Assumed constants.** `CONDUCTOR_OHMS = 0.2` and `BRIDGE_OHMS = 0.1` (this model's
defaults; both are parameters: Lesson 5 passes 0 Ω, Case A's data asks for 0.3 Ω
and 0.2 Ω). `CABLE_OHMS_MAX = 1000`. `CABLE_CONDITIONS` and `CONDITION_LABEL`
(learner names of the five conditions). A reading matches the model within 1e-6
relative (1e-9 Ω absolute).

**Ranges.** Each ohm value finite, 0 Ω to 1 kΩ.

**Refusals.** `bad_condition`, `bad_ohms`, `bad_point`, `bad_reading`.

**Used by.** Lesson 5 (cables a to e); Case A (planned, no bench model yet).

## loading.ts: source into load, and the potentiometer

**Models.** A source resistance Rs into a load RL (ratio RL ÷ (Rs + RL) through the
Calculator's `electronics/divider`; ratio 1 with no load). A potentiometer of total
Rt with wiper position x, linear or log taper, optionally loaded (RL across the lower
leg through `electronics/parallelR`). Faults: `open_wiper` (unloaded output FLOATING,
said in words; loaded output 0 V, ratio 0, no dB level) and `dirty_wiper` (seeded
dropout spots that behave like an open wiper).

**Assumed constants.** The log taper is a labeled illustration, f(x) = 0.2·x up to
x = 0.5, then 0.1 + 1.8·(x − 0.5) (10 % at half rotation), with `LOG_TAPER_NOTE`.
`dirtyWiperSpots(seed = 1)`. Step lists: `SOURCE_STEPS_OHMS = [0, 100, 600, 1_000, 10_000]`,
`LOAD_STEPS_OHMS = [600, 1_000, 10_000, 100_000, 1_000_000]`,
`POT_STEPS_OHMS = [10_000, 50_000, 100_000]`,
`POSITION_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]`.

**Ranges.** `SOURCE_OHMS_RANGE = { min: 0, max: 100_000 }`;
`LOAD_OHMS_RANGE = { min: 100, max: 10_000_000 }` or none;
`POT_OHMS_RANGE = { min: 1_000, max: 1_000_000 }`; position 0 to 1; seed a whole
number 0 to 2³²−1.

**Refusals.** `not_a_number`, `source_out_of_range`, `load_out_of_range`,
`pot_out_of_range`, `position_out_of_range`, `seed_out_of_range`, `unknown_taper`,
`unknown_fault`, `volts_out_of_range`.

**Used by.** Lesson 4 (the 2 kΩ linear pot), Lesson 8.

## signal.ts: test signals and the signal generator

**Models.** Ideal sine, square and triangle (no rise time, noise or distortion),
the ONE waveform every display reads. The generator is an ideal source behind a
fixed output resistance; its LEVEL is the open-circuit peak, and a load forms a
divider with it. RMS: sine through the Calculator's `ohmspower/peakToRms`, square =
peak, triangle = peak ÷ √3; with an offset √(RMS² + offset²). Also the shared
helpers `refuse`, `checkRange`, `calcFunction`, `ampToDb` and `powToDb` (Calculator
`level`), `dividerRatio` (Calculator `electronics/divider`), `peakFromRms`
(Calculator `ohmspower/rmsToPeak`).

**Assumed constants.** `GEN_SOURCE_OHMS = 50`. `RMS_FACTOR` (sine from the
calculator; `square: 1`; `triangle: 1 / Math.sqrt(3)`). Step lists:
`FREQ_STEPS_HZ = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000]`,
`PEAK_STEPS_V = [0, 0.1, 0.2, 0.5, 1, 2, 5]`,
`OFFSET_STEPS_V = [-5, -2, -1, 0, 1, 2, 5]`,
`GEN_LOAD_OPTIONS = ['open', 50, 600, 10_000, 1_000_000]`.

**Ranges.** `FREQ_RANGE = { min: 1, max: 100_000 }`; `PEAK_RANGE = { min: 0, max: 5 }`;
`OFFSET_RANGE = { min: -5, max: 5 }`; `PHASE_RANGE = { min: -360, max: 360 }`;
`SOURCE_OHMS_RANGE = { min: 0, max: 10_000 }`;
`LOAD_OHMS_RANGE = { min: 1, max: 10_000_000 }` or open;
`RENDER_N_RANGE = { min: 2, max: 262_144 }`; `RENDER_SPAN_MAX_S = 10`.

**Refusals.** `not_a_number`, `unknown_wave`, `freq_out_of_range`,
`peak_out_of_range`, `offset_out_of_range`, `phase_out_of_range`,
`source_out_of_range`, `load_out_of_range`, `rms_out_of_range`, `n_out_of_range`,
`span_out_of_range`.

**Used by.** Lessons 6, 7, 9, 11, 15, 20.

## scope.ts: the oscilloscope screen

**Models.** What the screen shows of a `signal.ts` wave: 10 by 8 divisions, 0 V on
the center line; displayed = true × (scope setting ÷ probe factor); DC coupling shows
everything, AC coupling removes the offset (settled view; an illustrative first-order
high-pass decays the offset after the switch); a trigger level must lie strictly
inside the displayed wave or the view is `untriggered`; a trace past ±4 divisions
runs off the screen (the wave itself is not clipped). The reference clip is allowed
only on the circuit's marked reference point. Also phaseBetween for two sines.

**Assumed constants.** `AC_COUPLING_CUTOFF_HZ = 10` (illustrative);
`AC_SETTLE_TAU_S = 1 / (2 * Math.PI * AC_COUPLING_CUTOFF_HZ)`;
`AC_SETTLE_SECONDS = tidy(5 * AC_SETTLE_TAU_S)`. `DIVS_X = 10`, `DIVS_Y = 8`.
`TIME_DIV_STEPS_S` (1-2-5 steps, 1 µs to 1 s), `VOLTS_DIV_STEPS_V` (1-2-5 steps,
1 mV to 10 V), `TRIGGER_LEVEL_STEPS_V = [-5, -2, -1, -0.5, 0, 0.5, 1, 2, 3, 5]`.
`CLIP_NOT_ON_REFERENCE_MESSAGE` (learner text). Probe loading and probe bandwidth are
not modeled.

**Ranges.** TIME / DIV 1 µs to 1 s, VOLTS / DIV 1 mV to 10 V (any value inside is
accepted); `TRIGGER_LEVEL_RANGE = { min: -100, max: 100 }` (screen volts); signals
as `signal.ts`.

**Refusals.** `clip_not_on_reference`, `not_a_number`, `not_sine` (phaseBetween),
`offset_out_of_range`, `time_div_out_of_range`, `volts_div_out_of_range`,
`time_out_of_range`, `trigger_out_of_range`, `unknown_coupling`, `unknown_probe`,
`unknown_slope`, plus any `signal.ts` refusal.

**Used by.** Lessons 6, 7, 16, 20.

## chain.ts: the three-stage chain with four test points

**Models.** Generator, TP1, an unloaded attenuator, TP2, an ideal gain stage biased
at half a 9 V supply, TP3, an ideal output coupling capacitor into a load, TP4.
Overall TP4 ÷ TP1 = 0.4 (−7.96 dB). Faults: `open_path` at `openAt` (every point
after it reads no signal, but each is held by a resistor or the bias, so 0 V is a
real reading) and `wrong_gain` (gain 4). `provenFault`: a stage is proven by the
point before it matching the healthy chain and the point after it not matching; NO
FAULT by TP1 and TP4 both matching.

**Assumed constants.** `ATTEN_R1_OHMS = 40_000`, `ATTEN_R2_OHMS = 10_000` (ratio
0.2); `GAIN_OK = 2`; `GAIN_WRONG = 4`; `SUPPLY_V = 9`; `BIAS_V = 4.5`;
`LOAD_OHMS = 10_000`; `READING_TOLERANCE = 0.05`;
`INPUT_RMS_STEPS_V = [0.05, 0.1, 0.2, 0.5, 1, 2]`. Ideal rails 0 V to 9 V.

**Ranges.** `INPUT_RMS_RANGE = { min: 0, max: 2 }`; readings 0 to 20 V RMS; waves as
`signal.ts`.

**Refusals.** `no_input`, `input_out_of_range`, `not_a_number`, `unknown_fault`,
`unknown_open_at`, `level_out_of_range`, `power_out_of_range`,
`reading_out_of_range`, `bad_readings`.

**Used by.** Lesson 7 (JOB 1 passes `openAt: 'tp3_tp4'`).

## rc.ts: RC charge, discharge, part choice and the coupling capacitor

**Models.** Closed-form RC transients (τ from the Calculator's `electronics/rcTau`):
charge v = V(1 − e^(−t/τ)), discharge v = V·e^(−t/τ), current positive into the +
plate. Stored energy ½CV². Part choice: a polarized part reversed is refused, a
rating below the circuit voltage is refused, otherwise it fits with `MARGIN_NOTE`.
A coupling capacitor `ok` (a first-order high-pass, cutoff from
`electronics/rcCutoff`), `open` (no signal) or `short` (the DC passes too).

**Assumed constants.** Ideal capacitor (no leakage, no ESR). couplingCap defaults:
`capFarads` 10e-6, `inputOhms` 10_000, `freq` 1000, `signalRms` 0.5,
`inputDcVolts` 4.5 (Lesson 9 passes its own: 1 V peak on 2.5 V DC, from
`benches/lesson09Model.ts` `COUPLING_09`). Step lists `R_STEPS_OHMS = [1_000, 10_000, 100_000]`,
`C_STEPS_F = [1e-6, 10e-6, 100e-6]`, `V_STEPS = [1, 5, 9, 12]`,
`TAU_MULTIPLES = [0, 1, 2, 3, 4, 5]`. `MARGIN_NOTE` (no margin number on purpose).

**Ranges.** `R_RANGE = { min: 100, max: 1_000_000 }`; `C_RANGE = { min: 1e-9, max: 1e-3 }`;
`V_RANGE = { min: 0, max: 12 }`; `T_RANGE = { min: 0, max: 1000 }`;
`CURVE_N_RANGE = { min: 2, max: 4096 }`; coupling input 1 kΩ to 1 MΩ, f 1 Hz to
100 kHz, signal 0 to 5 V RMS, DC −12 V to +12 V; rating 1 to 100 V, circuit voltage
0 to 50 V.

**Refusals.** `not_a_number`, `r_out_of_range`, `c_out_of_range`, `v_out_of_range`,
`t_out_of_range`, `n_out_of_range`, `unknown_mode`, `unknown_orientation`,
`unknown_state`, `rating_out_of_range`, `circuit_volts_out_of_range`,
`freq_out_of_range`, `signal_out_of_range`, `dc_out_of_range`.

**Used by.** Lesson 9.

## reactance.ts: reactance, inductors and the ideal transformer

**Models.** XL = 2πfL and Xc = 1 ÷ (2πfC) (Calculator `electronics/xl`,
`electronics/xc`), inductor energy ½LI². An ideal transformer (perfect coupling, no
losses, no magnetizing current, no saturation): Vs = Vp ÷ N, Zp = N²·RL (Calculator
`transformer/zFromRatio`, cross-check `transformer/ratioFromZ`), Pin = Pout. Steady
DC gives 0 V on the secondary; an ideal inductor on steady DC is a wire, so the
source's limit sets the current (amps `null`). Windings `separate` (isolated signal)
or `shared` (autotransformer, not isolated); isolation of the signal is not a safety
statement.

**Assumed constants.** `SWITCH_ON_PULSE = { atS: 0.002, tauS: 0.0005, windowS: 0.01 }`
(the switch-on pulse's width is an illustration; only its height Vp ÷ N comes from
the model). Step lists `L_STEPS_H = [1e-3, 10e-3, 100e-3]`,
`F_STEPS_HZ = [100, 1000, 10_000]`, `TURNS_PRESETS` (1:1, 2:1, 1:2, 4:1),
`XFMR_LOAD_STEPS = ['open', 150, 600, 10_000]`, `PRIMARY_V_STEPS = [0.5, 1, 2]`.
Notes `ISOLATION_NOTE_SEPARATE`, `ISOLATION_NOTE_SHARED`, `STEADY_DC_NOTE`,
`INDUCTOR_DC_NOTE`.

**Ranges.** `L_RANGE = { min: 1e-6, max: 10 }`; `C_RANGE = { min: 1e-9, max: 1e-3 }`;
`F_RANGE = { min: 1, max: 100_000 }`; `I_RANGE = { min: 0, max: 1 }`;
`TURNS_RANGE = { min: 1, max: 10_000 }`; `PRIMARY_V_RANGE = { min: 0, max: 10 }`;
`XFMR_LOAD_RANGE = { min: 1, max: 1_000_000 }` or open; source volts on an inductor
0 to 10 V; `TRACE_N_RANGE = { min: 2, max: 4096 }`.

**Refusals.** `not_a_number`, `l_out_of_range`, `c_out_of_range`,
`freq_out_of_range`, `i_out_of_range`, `turns_out_of_range`,
`primary_out_of_range`, `load_out_of_range`, `volts_out_of_range`,
`z_out_of_range`, `n_out_of_range`, `unknown_input`, `unknown_windings`.

**Used by.** Lesson 10; Lesson 9 (the coupling capacitor's Xc).

## filter.ts: first-order RC filters

**Models.** An ideal 0 Ω source into a series element and a shunt element; low-pass
(output across C) and high-pass (output across R); magnitude, phase, a log sweep and
the slope per octave. A load RL across the output: the low-pass pass band drops to
RL ÷ (R + RL) and both cutoffs move up to 1 ÷ (2π·(R ∥ RL)·C). Calculator calls
`electronics/rcCutoff`, `electronics/parallelR`, `electronics/divider`,
`level/ampToDb`. An electrical model only, not a loudspeaker's acoustic response.

**Assumed constants.** None (ideal R and C). Step lists `R_STEPS_OHMS = [100, 1_000, 10_000, 100_000]`,
`C_STEPS_F = [1e-9, 10e-9, 100e-9, 1e-6, 10e-6]`, `LOAD_STEPS_OHMS = [1_000, 10_000, 100_000]`.

**Ranges.** `R_RANGE = { min: 100, max: 100_000 }`; `C_RANGE = { min: 1e-9, max: 10e-6 }`;
`LOAD_RANGE = { min: 100, max: 1_000_000 }` or none; `FREQ_RANGE = { min: 1, max: 100_000 }`
(at most 4096 per call); `SWEEP_RANGE = { min: 20, max: 20_000 }`;
`SWEEP_N_RANGE = { min: 2, max: 2001 }`.

**Refusals.** `not_a_number`, `unknown_type`, `r_out_of_range`, `c_out_of_range`,
`load_out_of_range`, `freq_out_of_range`, `freqs_out_of_range`, `n_out_of_range`.

**Used by.** Lesson 11.

## diode.ts: LED with a resistor, rectifiers and smoothing

**Models.** (a) An LED as a fixed forward voltage when it conducts:
I = (Vs − Vf) ÷ R through the Calculator's `ohmspower/pFromVZ`; reversed or below Vf
is 0 A, dark; no resistor is refused. (b) A rectifier from an isolated 6 V peak AC
source: half-wave (one diode, pulses at f) or bridge (two drops, pulses at 2f), ideal
or constant-drop diodes. A smoothing capacitor with a resistive load in steady state,
solved per pulse in closed form (`reservoirSolve`), with the short formula
ΔV ≈ I ÷ (f_pulse × C) reported beside it. Shares `checkWave` and `timeAxis` with
other engines.

**Assumed constants.** `LED_FORWARD_VOLTS_DEFAULT = 2`; `LED_RATED_AMPS = 0.02`;
`LED_EXAMPLE = { supplyVolts: 5, forwardVolts: 2, resistorOhms: 330, reversed: false }`;
`RECT_SOURCE_PEAK_V = 6`; `RECT_DIODE_DROP_V = 0.7`;
`RECT_SOURCE_LABEL = 'an isolated 6 V AC source'`; `RECT_LINE_HZ = [50, 60]`;
`RIPPLE_APPROX_FRACTION = 0.1` (the short formula "holds" while ΔV is at most 10 % of
the peak); `WAVE_LIMITS = { tEndMax: 1, nMin: 2, nMax: 20_000, tMax: 10 }`. Notes
`LED_MODEL_NOTE`, `LED_REVERSE_NOTE`, `RECT_MODEL_NOTE`.

**Ranges.** `LED_SUPPLY_RANGE = { min: 0, max: 12 }`;
`LED_FORWARD_RANGE = { min: 1.5, max: 3.5 }`;
`LED_RESISTOR_RANGE = { min: 100, max: 10_000 }` (or null / 0 = missing);
`RECT_CAP_RANGE_F = { min: 10e-6, max: 4700e-6 }`;
`RECT_LOAD_RANGE_OHMS = { min: 100, max: 100_000 }`; waves tEnd above 0 and at most
1 s, n 2 to 20000, t 0 to 10 s.

**Refusals.** `no_series_resistor`, `not_a_number`, `supply_out_of_range`,
`forward_volts_out_of_range`, `resistor_out_of_range`, `unknown_mode`,
`unknown_diode_model`, `line_hz_out_of_range`, `capacitance_out_of_range`,
`load_out_of_range`, `time_out_of_range`, `time_span_out_of_range`,
`sample_count_out_of_range`.

**Used by.** Lesson 12 (smoothing 100 µF into 1 kΩ, `benches/lesson12Model.ts`
`RECT_SMOOTHING`); Lesson 16 (the rectifier picture).

## transistor.ts: the common-emitter stage and the MOSFET switch

**Models.** (a) An NPN common-emitter stage with the collector current GIVEN (base
drive not modeled): Vc = Vcc − Ic × Rc, clamped at the saturation voltage; regions
cutoff, active, saturation; headroom up to cutoff and down to saturation; a swinging
collector current clips at 5 V on top and the saturation voltage on the bottom.
(b) A MOSFET as an ideal switch: off at or below the threshold, fully on (0 Ω) above
it; load current through the Calculator's `ohmspower/pFromVZ`, held at a supply
limit when one is given.

**Assumed constants.** `CE_VCC_V = 5`; `CE_RC_OHMS = 1000`; `CE_VSAT_V = 0.2`;
`CE_IC_MAX_A = (CE_VCC_V - CE_VSAT_V) / CE_RC_OHMS` (4.8 mA);
`CE_CENTERED_BIAS_A = (CE_VCC_V - CE_VSAT_V) / (2 * CE_RC_OHMS)` (2.4 mA, Vq 2.6 V);
`CE_IC_POSITIONS_A = [0, 0.0025, 0.0048]`;
`CE_BIAS_POSITIONS_A = [0.001, CE_CENTERED_BIAS_A, 0.004]`;
`CE_SWING_POSITIONS_A = [0.0005, 0.001, 0.002, 0.003]`; `CE_SWING_MAX_A = 0.005`;
`MOSFET_MODEL_THRESHOLD_V = 2`. Notes `CE_MODEL_NOTE`, `CE_REGION_MEANING`,
`MOSFET_THRESHOLD_NOTE`.

**Ranges.** Ic 0 to 4.8 mA (commonEmitter); bias 0 to 4.8 mA and swing 0 to 5 mA
(the swing view); `CE_FREQ_RANGE = { min: 20, max: 20_000 }`;
`MOSFET_GATE_RANGE = { min: 0, max: 10 }`; `MOSFET_SUPPLY_RANGE = { min: 1, max: 12 }`;
`MOSFET_LOAD_RANGE = { min: 10, max: 10_000 }`;
`MOSFET_LIMIT_RANGE = { min: 0.01, max: 3 }` or null.

**Refusals.** `not_a_number`, `collector_current_out_of_range`,
`bias_out_of_range`, `swing_out_of_range`, `frequency_out_of_range`,
`gate_out_of_range`, `supply_out_of_range`, `load_out_of_range`,
`limit_out_of_range`.

**Used by.** Lesson 13 (gate 0 V or 5 V, 330 Ω LED resistor, Vcc 5 V).

## opamp.ts: the op-amp stage and Case B

**Models.** Ideal closed-loop gains (buffer 1, non-inverting 1 + Rf ÷ Rg, inverting
−Rf ÷ Rin); the demand ref + G × vin clamped to the output limits. Dual ±5 V supply,
or a single 5 V rail with a buffered 2.5 V reference (a circuit reference, not
ground and not protective earth). `inputSwing` refuses an input that, riding on the
reference, passes a rail. Faults `feedback_open` (the output goes to a limit with the
sign of the input; exactly 0 V in sits at the HIGH limit) and `input_coupling_open`
(the output shows only the DC reference). Case B: four fixed variants.

**Assumed constants.** `OPAMP_DUAL_RAIL_V = 5`; `OPAMP_DUAL_OUT_LIMIT_V = 4`;
`OPAMP_SINGLE_RAIL_V = 5`; `OPAMP_SINGLE_REF_V = 2.5`; `OPAMP_SINGLE_OUT_MIN_V = 1`;
`OPAMP_SINGLE_OUT_MAX_V = 4`. A tiny positive input offset decides the 0 V case.
`CASE_B_TARGET_GAIN = 2`; `CASE_B_VARIANTS = ['correct', 'rf_30k', 'input_coupling_open', 'input_overdriven']`;
`CASE_B_PARAMS`: all non-inverting, Rg 10_000, dual supply; `correct` Rf 10_000 and
0.5 V peak; `rf_30k` Rf 30_000 and 0.5 V peak; `input_coupling_open` Rf 10_000, 0.5 V
peak, fault `input_coupling_open`; `input_overdriven` Rf 10_000 and 3 V peak. Notes
`OPAMP_MODEL_NOTE`, `OPAMP_SINGLE_REF_NOTE`.

**Ranges.** `OPAMP_R_RANGE = { min: 1_000, max: 100_000 }`;
`OPAMP_INPUT_PEAK_RANGE = { min: 0, max: 5 }`;
`OPAMP_FREQ_RANGE = { min: 20, max: 20_000 }` (default 1 kHz).

**Refusals.** `not_a_number`, `unknown_config`, `unknown_supply`, `unknown_fault`,
`unknown_variant`, `resistor_out_of_range`, `input_out_of_range`,
`frequency_out_of_range`, plus the shared wave refusals from `diode.ts`.

**Used by.** Lesson 14; Case B (planned, no bench model yet).

## stages.ts: summing, differential, loading and output load

**Models.** (1) An inverting summing amplifier of up to four coherent sines as
phasors: Vout = −Rf × Σ(Pi ÷ Ri). (2) Unrelated sources add as power:
Vout(RMS) = Rf × √(Σ(Vi(RMS) ÷ Ri)²) (`UNCORRELATED_FORMULA`). (3) An ideal
differential receiver (unity differential gain), with an optional finite CMRR through
the Calculator's `level/dbToAmp`. (4) Source loading, direct or through a unity
buffer (Calculator `electronics/divider`, `level/ampToDb`). (5) An output load check
against a lowest specified load.

**Assumed constants.** `INSTRUMENT_SOURCE_OHMS = 100_000`; `LOW_INPUT_OHMS = 10_000`;
`BUFFER_INPUT_OHMS = 10_000_000`; `STAGE_MIN_LOAD_OHMS = 2_000`;
`DIFF_EXAMPLE = { plusSignal: 0.1, minusSignal: -0.1, commonMode: 0.2 }`;
`SUM_MAX_INPUTS = 4`. The loading defaults are not Lesson 15's: the lesson passes its
own 10 kΩ source, 10 kΩ input, 1 MΩ buffer and 100 mV source.

**Ranges.** `STAGE_R_RANGE = { min: 1_000, max: 100_000 }`;
`SUM_PEAK_RANGE = { min: 0, max: 1 }`; `SUM_PHASE_RANGE = { min: -360, max: 360 }`;
`STAGE_FREQ_RANGE = { min: 20, max: 20_000 }`; uncorrelated Vi 0 to 1 V RMS;
differential signals −1 to 1 V, common mode −5 to 5 V,
`DIFF_CMRR_RANGE_DB = { min: 20, max: 120 }` or null;
`LOADING_SOURCE_RANGE = { min: 100, max: 1_000_000 }`;
`LOADING_LOAD_RANGE = { min: 1_000, max: 10_000_000 }`;
`LOADING_BUFFER_INPUT_RANGE = { min: 10_000, max: 100_000_000 }`;
`LOADING_SOURCE_VOLTS_RANGE = { min: 0, max: 10 }`; output load 1 Ω to 10 MΩ,
minimum 1 Ω to 100 kΩ.

**Refusals.** `not_a_number`, `input_count_out_of_range`, `input_out_of_range`,
`phase_out_of_range`, `resistor_out_of_range`, `resistance_zero_or_negative`,
`frequency_out_of_range`, `signal_out_of_range`, `common_mode_out_of_range`,
`cmrr_out_of_range`, `source_out_of_range`, `load_out_of_range`,
`buffer_input_out_of_range`, `source_volts_out_of_range`.

**Used by.** Lesson 15.

## psu.ts: reservoir ripple, the linear regulator and Case C

**Models.** (1) Reservoir ripple by the short formula ΔV ≈ I ÷ (f × C)
(`RIPPLE_APPROX_FORMULA`), with `approximationHolds` while ΔV is at most 5 % of the
rail. (Since 2026-12-15 Lesson 16 and Case C read `model: 'charge_drain'`: see "State on 2026-12-15" above; the
rest of this paragraph describes `'auto'` and `'short_formula'`, which no page reads now.) `model: 'auto'` reports the simplified charge and discharge model
(`diode.ts` reservoirSolve with a straight-line discharge) when the formula does not
hold; `model: 'short_formula'` (Lesson 16) always reports the formula, flags it rough,
and gives NO number past half the rail. rippleWave draws a sawtooth (or the
simplified wave) and its AC-coupled version. (2) A linear regulator:
P = (Vin − Vout) × I, `regulating` while Vin − Vout is at least the dropout, else
`dropout` (the output follows Vin − dropout), a heat note above a limit. (3) Case C:
rail ripple reduced by the stage's supply rejection (Calculator `level/dbToAmp`) plus
any interference times the stage gain; output noise p-p = the sum of the components'
p-p.

**Assumed constants.** `PSU_RAIL_DEFAULT_V = 9`; `PSU_APPROX_FRACTION = 0.05`;
`PSU_SHORT_FORMULA_LIMIT_FRACTION = 0.5`; `PSU_RIPPLE_HZ = [100, 120]`;
`RIPPLE_CONDITIONS` (text); `REG_DROPOUT_V = 2`; `REG_HEAT_LIMIT_W = 1`;
`REG_EXAMPLE = { vinVolts: 9, voutVolts: 5, loadAmps: 0.1 }`;
`CASE_C_VARIANTS = ['nominal', 'failed_capacitor', 'injected_noise']`;
`CASE_C_LOAD_A = 0.01`; `CASE_C_RIPPLE_HZ = 100`;
`CASE_C_RAIL_V = PSU_RAIL_DEFAULT_V`; `RESERVOIR_NOMINAL_F = 1000e-6`;
`RESERVOIR_FAILED_F = 100e-6`; `CASE_C_PSRR_DB = 40`; `CASE_C_STAGE_GAIN = 2`;
`INJECTED_NOISE_HZ = 2_000`; `INJECTED_NOISE_PEAK_V = 0.005`. Quiescent current
ignored; no wall-power input modeled anywhere.

**Ranges.** `PSU_LOAD_RANGE_A = { min: 0.001, max: 0.5 }`; ripple 100 or 120 Hz;
`PSU_CAP_RANGE_F = { min: 10e-6, max: 10_000e-6 }`;
`PSU_RAIL_RANGE_V = { min: 3, max: 15 }`; `REG_VIN_RANGE = { min: 0, max: 24 }`;
`REG_VOUT_RANGE = { min: 1.5, max: 15 }`; `REG_AMPS_RANGE = { min: 0, max: 1 }`.

**Refusals.** `not_a_number`, `load_out_of_range`, `ripple_hz_out_of_range`,
`capacitance_out_of_range`, `rail_out_of_range`, `unknown_model`,
`beyond_short_formula`, `vin_out_of_range`, `vout_out_of_range`,
`unknown_variant`, plus the shared wave refusals from `diode.ts`.

**Used by.** Lesson 16 (`model: 'short_formula'`); Case C (planned, no bench model
yet).

## sampling.ts: the analog and digital boundary

**Models.** (1) Aliasing: f_alias = abs(f − fs × round(f ÷ fs)), Nyquist fs ÷ 2. (2)
Samples and the continuous sine. (3) A uniform mid-tread quantizer over −FS to +FS;
past the range the end code holds (clipped). (4) A fixed converter chain with three
separate limits: a wave clipped at the converter stays clipped whatever the later
digital volume (Calculator `level/dbToAmp`). (5) Which block to test for each of five
symptoms (`blockFor`). (6) The sampling close-up: an ideal brick-wall anti-alias
filter, samples held at full scale, the ideal band-limited reconstruction through the
samples, and the same samples turned down afterward. The demonstration sample rate is
this drawing's only; nothing plays sound.

**Assumed constants.** `ANALOG_STAGE_LIMIT_V = 10`; `CONVERTER_FULL_SCALE_V = 2`;
`DAC_FULL_SCALE_V = 2`; `OUTPUT_STAGE_LIMIT_V = 5`;
`LESSON17_LEVEL_PEAK_V = { normal: 1.5, too_hot: 3 }`; `TURN_DOWN_RATIO = 0.5`;
`TURN_DOWN_DB = ampToDb(TURN_DOWN_RATIO)` (−6.0206 dB, Calculator `level/ampToDb`);
`ALIAS_EXAMPLE = { freqHz: 5_000, sampleRateHz: 8_000 }`; `SAMPLES_MAX = 4096`;
`CHAIN_BLOCKS` (seven blocks), `BLOCK_LABEL`, `TEST_POINTS` (TP1 to TP6), `SYMPTOMS`
(`alias_frequency`, `clipped_at_any_volume`, `clicks_and_pitch_wobble`,
`steps_and_high_hash`, `clips_into_load`). `SAMPLING_NOTE` (text).

**Ranges.** `FREQ_RANGE_HZ = { min: 0, max: 100_000 }`;
`FS_RANGE_HZ = { min: 1_000, max: 192_000 }`; samples n 1 to 4096;
`QUANT_BITS_RANGE = { min: 2, max: 24 }`; `QUANT_FS_RANGE_V = { min: 0.1, max: 10 }`;
chain input 0 to 20 V peak, analog gain 0.1 to 10, digital volume −60 to 0 dB,
output stage gain 0.5 to 4; close-up f and fs whole hertz with N at most 4096,
A 0 to 20 V, FS 0.1 to 10 V, volume −60 to 0 dB.

**Refusals.** `not_a_number`, `frequency_out_of_range`,
`sample_rate_out_of_range`, `sample_count_out_of_range`, `not_whole_hertz`,
`bits_out_of_range`, `full_scale_out_of_range`, `input_out_of_range`,
`analog_gain_out_of_range`, `digital_volume_out_of_range`,
`output_gain_out_of_range`, `unknown_filter`, `unknown_symptom`, plus the shared
wave refusals from `diode.ts`.

**Used by.** Lesson 17 (fs 8 kHz; FREQ 1, 3, 5 kHz; four of the five symptoms).

## case20.ts: Lesson 20's service-bench unit

Written 2026-12-14 night by builder BENCH-E2. Complete on disk; not marked as still
being edited.

**Models.** The unit in `data/case20.ts`, built as a `network.ts` circuit solved on
the RMS amplitude (the network is linear): GEN 1 V RMS, 1 kHz, ideal (0 Ω) into TP1;
RV1 10 kΩ linear, wiper at half (its wiper contact is its own part, so an open wiper
is that part opened); C1 10 µF coupling, TP2 to TP3 (a wire for the signal, since
its 15.92 Ω at 1 kHz changes the level by about 1.3 × 10⁻¹⁰; always open on Ω); R1
1 MΩ, TP3 to 0 V; U1 a gain-1 buffer with no input current. POWER OFF: GEN unplugged,
U1 off, scope flat 0 V. Scope readings through `scope.ts` and `signal.ts`; Ω through
`meter.ts`. Faults `none`, `open_wiper`, `open_c1`.

**Assumed constants.** `CASE20_GEN_RMS_V = 1`; `CASE20_GEN_HZ = 1000`;
`CASE20_RV1_OHMS = 10_000`; `CASE20_RV1_WIPER = 0.5`; `CASE20_C1_FARADS = 10e-6`;
`CASE20_C1_RATED_V = 25`; `CASE20_R1_OHMS = 1e6`; `CASE20_U1_GAIN = 1`;
`CASE20_SCOPE` = TIME / DIV 0.2e-3, VOLTS / DIV 0.5, DC coupling, probe ×1, scope set
×1, trigger 0 V rising, clip on the 0 V net; `CASE20_TRACE_POINTS = 200`. Lists
`NET`, `CASE20_FAULTS`, `CASE20_TOOLS`, `SCOPE_POINTS`, `METER_POINTS`,
`METER_ACROSS` (pot_track TP1 to 0 V, wiper_track TP2 to 0 V, tp3_0v TP3 to 0 V),
`SCOPE_NET`. Learner texts `POINT_NOT_FOR_SCOPE`, `POINT_NOT_FOR_METER`,
`OHMS_ON_POWERED`.

**Readings (from its header).** Healthy: TP1 1 V, TP2 to TP4 498.8 mV; Ω 10 kΩ,
5 kΩ, 1 MΩ. `open_wiper`: TP2 to TP4 0 V; wiper to track OL. `open_c1`: TP2 500 mV,
TP3 and TP4 0 V; Ω as healthy.

**Ranges.** The fixed lists only; nothing is continuous.

**Refusals.** `bad_setting`, `point_not_for_tool`, `ohms_on_powered`,
`no_stable_reading` (a guard), and any `network.ts`, `meter.ts`, `signal.ts` or
`scope.ts` refusal passed on.

**Used by.** Lesson 20 (`benches/case20Model.ts`).

## fmt.ts: readout text

**Models.** The ONE place a value becomes text: rounds to 4 significant figures
FIRST, then picks the engineering unit (µV, mV, V; µA, mA, A; Ω, kΩ, MΩ; and so on);
the minus sign is U+2212; a space before the unit. Decibels two decimals, signed;
degrees one decimal, signed.

**Assumed constants.** `NO_READING = '—'` (printed for any value that is not a
finite number; the caller shows the refusal's words beside it). A zero current reads
"0 mA" (the bench's working unit).

**Ranges and refusals.** None: anything not finite prints `NO_READING`.

**Used by.** Every bench model and the panel art.
