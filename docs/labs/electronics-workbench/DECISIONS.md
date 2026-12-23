# Electronics Workbench Lab — decision log

Spec: `C:\Users\profe\Downloads\Electronics_Workbench_Lab_Claude_Handoff.md` (2026-11-29).
Plan: `C:\Users\profe\Downloads\2026-12-14_ELECTRONICS_WORKBENCH_LAB_PLAN.md` (+ `.html`).
Must-do row: D89 (lab 3 of 3).

## 2026-12-14 — Phase 0 plan delivered; build started on the suggested answers

The owner was at work ("do not pause work; do not get stuck and stop"). The plan lists 23 HOLDs, each with a
suggested answer. **Every suggestion below is a DEFAULT, PAUSED for the owner's review [MD:D89].** The build uses
them so work does not stop; each is a small change if the owner rules otherwise. Nothing is in the Labs menu,
navigation or credit (Phase 8 = owner's go only).

| # | Decision | Default (PAUSED for review) |
|---|---|---|
| E1 | Required for everyone, or optional | Optional specialty lab, as the spec says: Training Lab, "Audio Electronics" category, listed first there. Not a Fundamentals lab, so not required for every credential. (Row D89 groups it with the required labs: this is the owner's call.) |
| E2 | Access | Members only, like the rest of the Training Lab. Free if E1 becomes "required for everyone". |
| E3 | Title, key, link | "Electronics Workbench"; subtitle "Build, measure and troubleshoot audio circuits"; link `labs/electronics-workbench`. Key: `tr_electronics_bench` if E23 is "one lab", else `tr_electronics_workbench` (`af_electronics_workbench` only if required for everyone). Set for good only at Phase 8. |
| E4 | Prerequisite | One line of text naming Grounding & Electrical Fundamentals. No lock. |
| E5 | Lesson 1 safety gate | No lock (labs never block navigation). Lesson 1's safety cards must all be right for its unit. |
| E6 | Version 1 size | 20 lessons + 3 final cases on curated circuits. No free wiring, saved projects, export, undo / redo. |
| E7 | Sandbox | Each lesson's bench is open for free play after its task; free play never banks a unit. No separate sandbox page. |
| E8 | Symbols | US style (zigzag resistor, curved-plate polarized capacitor), one set everywhere, each drawing with its KEY. |
| E9 | Breadboard view | Lesson 2 only. |
| E10 | Done rule | Lesson: hands-on task + three quick checks all right, unlimited retries. Case: three fixed jobs; a job passes with every required reading in the record, the right diagnosis, the right action, the retest readings, and the hazard card right; untimed, unlimited retakes, a retake is a fresh attempt. The case unit banks when all three jobs are passed. Never called a "quiz". No 80 % rule. |
| E11 | Typed numbers | None. Values are picked from keys; readings are written into the record by the bench. |
| E12 | Sound | None in version 1. No audio code in this lab. |
| E13 | Maker / agency / standards names | None in learner text. Source list below. |
| E14 | People and hands | None drawn. |
| E15 | Model wording | One "MODEL: …" line per bench (`model` field of each lesson), said once, printed whole under THE DRAWING. The display itself carries one short sentence (`MODEL_NOTE`): the rack cuts its note after two lines and every MODEL line is longer (seen cut in the browser 2026-12-15). |
| E16 | Reviewer | Owner names a qualified electronics / bench-safety reviewer before release; the ten critical items of spec §13 go to that reviewer. |
| E17 | Activation | As labs 1–2: server row inactive first; Comp A read-only check (ZIP in Downloads) once E3 is settled. |
| E18 | Tile | Plain glass tile until the owner supplies an image. |
| E19 | Links to other labs | Named in lesson text only; glossary chips as labs 1–2. No buttons. |
| E20 | One lab or two | One lab; the contents page shows the five sections. |
| E21 | Record of wrong actions | On the page, for that visit only. Nothing new stored on the server. |
| E22 | Lesson 18 | No temperatures and no seconds: what a good and a bad joint look like, and what to check. |
| E23 | Same lab as P12 "Electronics Bench & Repair Lab"? | ONE lab. The repo holds a spec the owner accepted on 2026-11-19 (`docs/labs/specs_2026_11_19/P12_ELECTRONICS_BENCH_REPAIR_LAB_SPEC.md`: members only, Audio Electronics, `tr_electronics_bench` + seven module keys, required by 13 credentials). Suggested: this build is that lab; at Phase 8 its five sections stand in for P12's module keys (A + C parts, B instruments, D active + blocks, E + cases faults and soldering); P12's extras (30-joint gallery, production module, heard symptoms, analyser) are later extensions. The key in `units.ts` is a working name nothing reads until then. |

## 2026-12-15 — found walking every guide and one job per case on screen (375 × 812)

| ID | What was seen | What the lab does now |
| --- | --- | --- |
| W1 | A guide step done with POWER on printed "POWER is ON. Set POWER to OFF before you change the circuit." (Lesson 2, steps 6 and 7): the bench page had handed the guide every locked key as "cannot be used". | The bench page hands the guide no lock list: a lock the student can lift is told by the key itself when it is tapped. The case page names LOG READING only, while it is dimmed (an action key has no lock note of its own). |
| W2 | Lesson 9: the + key could not move TIME off its 100 ms stop. A stop snapped within 3 % of the lane; one step of the 51-step lane is 2 %. | `fromLane` (bench/benchTypes.ts): on a stepped lane a stop reaches half a step at most (`STOP_REACH` stays 3 % for a free slider). |
| W3 | Lesson 20, guided step 1 names the HAZARD CHECK card, far down the page under the display. Nothing was lit on screen, so the guide's card lay over the whole strip of page under the display and the card it named could not be reached. | The job box (JOB · THE CUSTOMER REPORTS · NEXT) is a guide spot, `ew.20.symptom`: first in step 1's anchors, with its own tour card (`t_symptom`, "THE JOB’S SYMPTOM"). The guide's card moves up beside the display and the page scrolls freely. Step 1 reads: "Read JOB 1’s symptom in the box under the display. Then scroll the page down to the HAZARD CHECK card and pick the answer that fits JOB 1." |
| W4 | A stepped selector's dock key cut its value (Lesson 5 "ACRO…", Lesson 20 "WIPER …"). The rack shrinks a key value to 9 pt and no further. | `KeyOption.short`: the value as the narrow key shows it, seven characters at most; the lane and the display's readout keep the full name. Lesson 5 (SOURCE, R1, IN LOOP, 1 TO 1 …), Lesson 20 (TRACK, WIPER, TP3-0V), Case A (A1-B1 …). |

Pinned in `test/electronicsKeyStrip_20261214.test.ts`, describes 7 to 11.

## 2026-12-15 — expert + cognitive review (house rule: every lab, before handover)

Ten read-only reviewers on Opus 5.5 at high effort (six audio-electronics experts, EX-A to EX-F; four
cognitive-learning reviewers, CG-1 to CG-4), 210 rows, 5 marked HIGH (4 distinct faults). Eight fixer groups, one per
file-disjoint lesson group (FX0 to FX7), then the lead read every diff and checked on screen at 375 × 812.
Findings and fixes, old text next to new, are in the session notes (`EWREV_*.md`, `EWFIX_*.md`) and in the owner's
report `Downloads/2026-12-15_ELECTRONICS_WORKBENCH_EXPERT_COGNITIVE_REVIEW`.

| ID | Ruling (lead) | Why |
| --- | --- | --- |
| R1 | A guide may have up to 12 steps; Lesson 5 up to 16; Lesson 20 up to 20 (`test/support/electronicsLessonChecks.ts`). | Rule 64: a new fact gets its own card. Lesson 5 teaches three meter functions and the cable test one tap at a time; Lesson 20 walks JOB 1 from the hazard check to the retest. ⏸ PAUSED for the owner: the length. |
| R2 | The card lessons (1, 18) show THE DRAWING first, then WHY THIS MATTERS and KEY IDEAS (`pages/CardsLessonPage.tsx`). | CG-1-001: the cards name marks in a drawing the learner had not yet seen (rule 62). |
| R3 | Lesson 2: the schematic view always draws the circuit as designed; a wiring fault is drawn on the breadboard only. | Review finding: the schematic changed with the fault, so "compare the board with the schematic" had nothing to compare against. |
| R4 | Lesson 10: a transformer on STEADY DC shows no PRI reading and SEC 0 V. | EX-C-011 (HIGH): PRI read 1 V while the current limit was holding the source, which a source in current limit across a near-short winding cannot do. |
| R5 | Lesson 13 shows a base current, IB = IC ÷ 100, and says the 100 is assumed. | EX-D / CG-3: "you pick the collector current directly" hid what really controls a transistor. ⏸ PAUSED for the owner: the assumed figure 100. |
| R6 | Lesson 14 SINGLE SUPPLY is drawn with its input capacitor, bias resistor and the MID 2.5 V reference. | Review finding: the drawing left out the parts a single-supply stage needs to work. |
| R7 | Lesson 16: the scope reads the charge-and-drain model and prints the short formula's figure beside it; a SPECTRUM view is added. | Review finding: the lesson quoted the short formula as the reading where the formula is far off (large ripple), and Case C used a spectrum the lessons never taught. |
| R8 | Lesson 19 V DC readings use a 10 MΩ meter. | EX-E: board D's open TP3 read a floating value on an ideal meter. |
| R9 | Lesson 20's guide walks JOB 1 to "passed" (18 steps); Case A JOB 3 needs both of its readings. | CG-4: the guide stopped before the diagnosis, the repair and the retest, which are the lesson's point. |
| R10 | Zero current prints in the unit the lesson works in ("0 µA" on Lessons 9 and 10). Zero power stays "0 W". | EX-C-008 accepted. CG-1-015 / EX-D-003 ("0 mW") REJECTED: "0 W" is true, and Lesson 3 compares power with ratings in watts. |
| R11 | Lesson 17's false-pitch card says the sample-rate setting has been checked and is right. | FX6 raised it: without that line a wrong sample-rate setting was also a fair answer. ⏸ PAUSED for the owner: the added sentence. |
| R12 | Right answers are not the longest choice: at most one check per lesson, at most 20 of the lab's 60 (`test/electronicsReviewLead_20261215.test.ts`). | CG-2 / CG-4: in many checks the longest choice was the right one. |
| R13 | Lesson 20, guided step 8: the "pick POT TRACK" reminder shows only once TOOL is METER Ω (CasePage reports `track`). | Seen on screen by the lead: the reminder printed before the step's own taps, when the scope's PROBES lane has no POT TRACK position. |

The four HIGH faults (five rows) and what was done: EX-A-007, Lesson 4 said the voltage drops around ANY loop add up
to the source voltage, false for a loop with no source in it: reworded. EX-C-011: R4 above. EX-F-001 and CG-4-001,
Lesson 20's first key idea put confirming the symptom before the hazard check: hazards now come first everywhere.
CG-1-027, Lesson 5's KEY called the drawn circle-with-plus-and-minus source a "battery symbol": the KEY line and its
swatch now name the circle.

Rejected by the fixers, with the reviewer's id: EX-C-016 (write CH1/CH2 out in full: the cap label has no room and
the KEY names them); CG-3-013 (a placement preference); part of CG-1-025 (the resistor and LOAD share a zigzag on
purpose: both are resistances); the Lesson 7 part of CG-2-032 (the fix belongs in Lesson 8, where it was made).

Follow-ups, NOT done: one shared spectrum module for Lesson 16 and Case C (two copies today, pinned equal by test);
the header comments of `data/caseA.ts`, `caseB.ts`, `caseC.ts` were not swept for the new wording; "amps" vs
"amperes" was made consistent in Lesson 5 only. NOT VERIFIED: a real phone; text scale 1.6; the XLR face views
against a connector maker's drawing; the two audit passes the Grounding and Safety labs had.

### Second pass, same day: re-review of the changed text, an on-screen walk, fix round 3

"Fix, then re-review" (house rule). Four reviewers read only the changed text again (two expert, two cognitive:
EX2-A 0 HIGH / 4 MED / 6 LOW; EX2-B 2 HIGH / 7 MED / 10 LOW; CG2-A and CG2-B 0 HIGH), and walkers did each guide
step for real at 375 × 812 in their own tabs. The eight fixer groups then fixed what was confirmed (round 3).

| # | Ruling | Why |
|---|---|---|
| R14 | **The scope and the spectrum always show the charge-and-drain ripple** (`psu.ts` `model: 'charge_drain'`); the short formula is only the printed prediction. Lesson 16's healthy rail reads 95.31 mV (was 100 mV) and its spectrum 18 peaks (was 45); Case C's healthy rail reads 95.31 mV and 18 peaks. ⏸ PAUSED for the owner: it changes numbers he may have read. | EX2-B-02 (HIGH): at small ripple the "scope reading" was the short formula's own figure, so "the two agree" confirmed nothing, and a healthy supply drew more spectrum lines than a worn one. |
| R15 | A caption shown at both LINE settings is true at both (EX2-B-01 HIGH: "more than the 9 V rail itself" was false at 60 Hz, 8.333 V). A caption shown for several cases is picked by case (new state `e16_spectrum_huge`). | CG2-B-13 and the walker saw a 100 mA screen carrying the 10 mA numbers. |
| R16 | A kept-setting hint must be doable in the order printed: Lesson 9's POWER OFF step moved to the end; Lesson 16's hints put FAULT NONE (with POWER OFF) before POWER ON. | CG2-A-05; walker WK-C-16-04. |
| R17 | Lesson 13 IB SWING never shows a swing below 0 µA: at CURRENT 0 mA with a signal the cell becomes IB PEAK. The base wire glows whenever base current flows. | EX2-B (D53: an impossible value is never printed). |
| R18 | Safety wording that is this bench's rule says "on this bench" (Lesson 5 probes); a model gap is never presented as physics (Lesson 10 STEADY DC now says a real meter reads close to 0 V and this ideal bench shows no reading). | EX2-A-001, EX2-A-004. |
| R19 | "Pass band" has one meaning in Lesson 11 (the frequencies the filter passes); the level is "pass-band level". Lesson 8's graph axis is RESISTANCE BELOW WIPER. | EX2-B-07, CG2-B-01, EX2-A-003. |
| R20 | The key strip hides "▼ MORE" once it is scrolled to END OF THE KEY (`bench/KeyStripEW.tsx`, lead). | Walker WK-A-4-04. |
| R21 | Case A JOB 3: the drawing rings all three pins and the clamp after the repair; "re-terminate" is replaced by "solder all three wires to their pins again". Lesson 20: the state after the action is "Repair made" until a retest reading exists. | EX2-B-09, EX2-B-18, CG2-B-26. |

Rejected in round 3, with the reason: Case C's SHOULD cell cannot carry the word LARGEST (338.7 dp needed on a
319 dp strip, pinned by a test), so it shows "18 PEAKS" with "22.45 mV" under it; adding "stops 1 V short of each
rail" to Lesson 14's first quick check would give the answer away; a guide step for Lesson 8's task 4 would need
four settings changed in one step. Not this lab's files (shared guide shell, rack or kit; listed as follow-ups): the
end card's "GUIDE ME STEP BY STEP on EXPLORE" wording, a locked dock key reading LOCKED instead of its value, a
number and its unit wrapping onto two lines on the guide card, the lit ring a few px off at one step.

### Round 4, same day: what the second on-screen walk found

Four walkers did the guides for Lessons 5, 7, 9, 11, 13, 14, 16, 18 and 20 step by step to GUIDE COMPLETE and worked
jobs in Cases A, B and C to "passed" (0 HIGH, 5 MED, 31 LOW; every quoted figure matched the screen). Fixed in round 4:

| # | Ruling | Why |
|---|---|---|
| R22 | A hint list must be doable top to bottom from ANY state, including after ‹ BACK from the end card: Lesson 16's hints each carry every tap they need (VIEW first, then POWER OFF with FAULT NONE, then POWER ON), pinned by a test that walks all 7 steps from all 96 bench states. | WK2-C-16-01. |
| R23 | Lesson 20 says where the SIGNAL is lost (between TP1 and TP2), never that the fault must sit there: a short on the far side of C1 also fits the record. | WK2-D-20-01: a NOTICE and the WHY on the same card disagreed. |
| R24 | Case C's SHOULD cell reads "LARGEST 22.45 mV" (bezel flex [6,7,7]; the second lines shrink to fit, never under 9 pt: 9.7 pt at 338 wide). The RMS sentence and "toward the right the lines sit too close together to tell apart" are in the KEY and the captions. | WK2-C-23-01, -23-02, -16-03: a bare figure, a note that was never rendered, a count that cannot be checked by eye. |
| R25 | A reading first taken after the action is tagged CHECK; CHECK AGAIN is only for a reading logged before it (`pages/CasePage.tsx`). | WK2-D-21-02. |
| R26 | Lesson 13: every wire that carries current for any part of the cycle glows. Lesson 14: with FEEDBACK OPEN the cell says the resistors set no gain. Lesson 7: a comparison caption shows only after that comparison has been made (new state `e07_tp_alone`). | WK2-B-13-01, WK2-B-14-01, WK2-A-7-03 / 7-04. |

Left as designed, with the reason: Lesson 16's scope stays at 200 mV per division for the healthy ripple (the worn
capacitor's 722.4 mV is compared with 79.76 mV on one scale; 50 mV per division would draw a 2× growth for a 9×
reading). Tried and put back: a wider gap between the y-axis numbers and the plot (so a dot at the left edge cannot
cover the "0"): it moved every graph and failed 51 layout tests, so it is a follow-up for the panel kit, not a
review fix.

Follow-ups for SHARED code (not this lab's files; each needs its own ratchet and a sweep of every lab): the guide
card can sit on top of the drawing a step names on the two cards lessons (Lesson 18 steps 7 and 8); the "Explain
this screen" card scrolls with no hint when its text is longer than the card (its 410-character budget assumes 11
lines; Lesson 6 holds 7); a locked dock key reads LOCKED in place of its value; a step is marked done after ‹ BACK
when its setting is already in place; the rack reads a cell's second line aloud after a label that already says it
in words (Case B rails: a stray "−5 V"); the spectrum's line width (lines merge above about 1 kHz at 375 wide).

### Round 5, same day: what the third on-screen walk found

Four walkers did the guides not walked since their text changed (Lessons 2, 3, 6, 10, 12, 17, 19), walked Lessons 1,
4, 8, 14, 15, 16 and 20 again, went ‹ BACK through Lesson 16 from its end card one tap at a time, and worked two more
jobs each in Cases A and B (0 HIGH, 11 MED, 23 LOW; every quoted figure matched the screen). Fixed in round 5:

| # | Ruling | Why |
|---|---|---|
| R27 | A fact a sighted learner needs is in the VISIBLE caption, not only in the drawing's spoken label: Lesson 14 has a state `e14_off_open` whose caption says the resistors set no gain while the feedback path is open. | WK3-B-14-01. |
| R28 | An "Explain this screen" TRY THIS line names every setting its result depends on (Lesson 6: LOAD OPEN and the probe setting). | WK3-A-6-01, -6-02: true only with LOAD OPEN; the guide ends on LOAD 50 Ω. |
| R29 | A drawing behaves like the real board: Lesson 19 draws no return loop through the crack on board D (state `e19_return_open`), and a test checks every drawn loop runs through whole copper. | WK3-C-19-01 (rule 72). |
| R30 | The scope names its time base in the words of the lesson's own key: Lesson 6 prints "0.2 ms/div" (ScopePanel `timeBaseText`), not "200 µs/div". | WK3-A-6-04. |
| R31 | An axis number carries its unit: Lesson 8's y ticks read 0 Ω to 10 kΩ. A leader from a curve's end to its label is drawn in the dim ink, never the curve's colour. | WK3-B-8-01, -8-02. |
| R32 | Lesson 15's VIEW option is BALANCED (was DIFFERENTIAL): the word did not fit its key at 9 pt. The circuit is still called a differential receiver. ⏸ PAUSED for the owner (a learner-facing name). | WK3-D-15-01. |
| R33 | Case B's CLIP option is REF (was REFERENCE), the name the drawing and the hazard card already use: with REFERENCE the dock had to tighten and LOG READING was cut to "LOG RE…" at 375 wide. | WK3-D-B-01. |
| R34 | Lesson 20 steps 4, 5 and 15, the half-split key idea and quick check 1 say where the SIGNAL is lost (R23 swept). The case page's retest line ends "The job is done only when the new readings show it." | WK3-D-20-01, -B-03. |
| R35 | A refused pick: the NOTICE says what the key reads and what the bench did (Lesson 12: the RESISTOR key reads NONE, the bench refuses it, the drawing keeps the 330 Ω resistor). A NOTICE quotes the screen's own words (Lesson 2 "OPEN and NO RETURN"; Lesson 6 PK-PK 1 V and RMS 353.6 mV; Lesson 11 "the words at the left, just over the graph"). Lesson 7's record puts a reading taken again on top. Lesson 3's drawing says "SET 12 V". Lesson 1's cards 4 to 8 each end with a question. | The LOW rows of the third walk. |
| R36 | A guide step that names a card's own drawing ("look at the drawing just above the card") has as its spot the drawing and the card together: Lesson 18's cards page registers each card with its drawing as one spot `ew.18.<card>_block`, and the 8 Lesson 18 steps are anchored on it. The tap target stays the card (the shared check: a DO that says "pick" lists one). | WK5 (guide-engine check), Lesson 18 MED x 8. |
| R37 | A step whose NOTICE quotes a reading keeps every setting that reading needs, so "Show me" or an already-right setting never counts the step while the NOTICE is false: Lesson 3 LOAD 100 Ω keeps POWER OFF; Lesson 8 DIRTY WIPER keeps WITH POT, WIPER 50 %, LOG, SOURCE LOW and LOAD OPEN. Seen on screen after the fix: each step first asks for the missing setting, then completes with the NOTICE matching the readouts (0 mA and 0 W; OUT 100 mV). Swept for the whole lab by a new test (`test/electronicsNoticeTrue_20261215.test.ts`: at every step's done setting, every other dock control is put to each other value; wherever the step still counts, every number its NOTICE quotes must be on the display). The sweep found five more, fixed the same way: Lesson 3 VIEW CIRCUIT keeps POWER OFF and LOAD 1 kΩ; Lesson 4 POT circuit requires POT 50 % after the DO (POT is locked until then; seen on screen: "Next, to see the wiper at 50 %, drag the POT slider to 50 %."); Lesson 6 LOAD 50 Ω keeps COUPLING AC; Lesson 7 TP2 keeps JOB 1; Lesson 9's last POWER OFF keeps 16 V RIGHT WAY ("First, with POWER OFF, tap PART …"). Seven NOTICE numbers that name another setting (rule 73 comparisons) are listed in the test as such. | WK6-A MED x 2 (guide pass on the committed engine), then the sweep. |
| R38 | The guide never scrolls the page (a shared rule, pinned in test/walkthroughAlwaysReadable_20261204), so where a step's words point below the screen they say where to scroll: Lesson 18's eight card steps say "then scroll down to its answers and pick …"; Lesson 20's seven steps done in the dock whose NOTICE speaks of the SERVICE RECORD or the job box start "Scroll the page to …"; Lesson 5 step 14 (A DC) says "Scroll the page to THE BENCH DOES NOT ALLOW THIS, under the display" (WK6-A-5-01). Seen on screen: Lesson 20 step 3's DONE card. | WK6-B-18-01 (LOW), WK6-B-20-01 (MED, the part of HOLD 8 this lab's words can answer). |
| R39 | A step whose NOTICE describes the traces or the drawing has the drawing among its spots, so the shared engine keeps the drawing clear and gives up the readout strip (its 2026-11-29 rule): Lesson 14 steps 1, 2, 5, 6 and Lesson 13 steps 1, 2. Lesson 13 step 3 keeps the strip, because its NOTICE quotes IB 25 µA and the drawing does not print IB. Seen on screen at 375 x 812: scope and traces above the DONE card on Lesson 14 steps 1, 5, 6; 5 V and 1 kΩ in the drawing above it on Lesson 13 step 1. | The engine owner's note on WK6-B-14-01/02 and 13-03 (2026-12-15). |
| R40 | Comp B's accuracy audit of the three new labs (returned 2026-12-16; 420 numbers recomputed, none wrong in this lab) gave four findings, all applied: F-0015 (owner's ruling "Earth ground + PE", given in the Grounding and Safety session on 2026-12-16): bare "earth" is "earth ground" and Lesson 19's "safety earth" is "protective earth" (Lessons 2, 4, 14, 19, Cases B and C); F-0016: Lesson 15 says the signal "shows up as a difference between the two wires (here it is opposite on the two)", in step with Grounding Lesson 6; F-0014: Case A's re-solder action checks "that the solder has flowed onto each wire and its cup", not that the joint is bright (Lesson 18); F-0013: the resistor tolerance bands follow the 2016 color code, orange 0.05 %, yellow 0.02 %, gray 0.01 % (from a public summary, SOURCES.md U12; no lesson shows these bands). | Comp B findings F-0013 to F-0016. |
| R41 | Second independent bug-hunt pass (2026-12-16), two readers on new angles: do guides, cards and cases fit together (executed: 138 steps walked in order, 487 rule values, 205 tap targets, 102 questions / 359 choices, every case reading against the model), and the screens under real use (executed: about 2,000 settings drawn at 320 / 375 / 414 and landscape, 3,000 random moves per bench, lock traps to depth 3). Fixed: (1) five steps listed POWER ON before settings that change only with POWER OFF, so the card said "tap POWER and pick ON" then "with POWER OFF …" (Lesson 12 view_rectifier, line_50; Lesson 14 input_3v, feedback_open; Lesson 15 view_loading): POWER ON now last; (2) Lesson 17's BLOCK steps count only on their own symptom, and after ‹ BACK or Start at the card could be on another symptom with no words: the bench keeps `card` (symptom × 2, less 1 after a right pick) and each BLOCK step asks first for the BLOCKS view, then to bring the card to its symptom, or back to it (NONE once all four are traced); a learner following the card finishes each step from every reachable card position (test); (3) Lesson 9's coupling and timing steps keep 16 V RIGHT WAY before POWER ON (POWER is locked with the wrong part); (4) the guide's Show me changed a circuit control with POWER ON, which the dock refuses: the guide's setters now obey the same lock, and the seven steps whose own control is a circuit control keep POWER OFF first (Lesson 2 three WIRING picks, Lesson 4 add_load / pick_parallel / pick_pot, Lesson 5 cable_3_to_3), so the card leads with "tap POWER and pick OFF" and Show me sets it. Seen on screen at 375 × 812: Lesson 17 step 7 from the start and step 4 with all four traced, finished by following the card; Lesson 4 step 3 with POWER ON: Show me sets POWER OFF then LOAD 1 kΩ and the step counts. Ratchets: hint order, circuit steps keep POWER OFF, the guide's setters check the lock. Not changed (owner's call, HOLD 9): leaving a lesson and coming back shows the bench at its start settings and its YOUR TASK lines as not done, while the contents keep the lesson's credit. | Bug hunt 2 findings A-1, A-2, A-3, B-1; B-2 is HOLD 9. |
| R42 | HOLD 9 settled by the owner (2026-12-16, his words: "Remember the bench"). Leaving a lesson and coming back showed a fresh bench and every YOUR TASK line not done while CONTENTS showed the lesson done. Each page's working state now lives in `pages/pageMemory.ts` (`useEwMemory`, the Sound Systems lab's page-memory rule): bench lessons keep the bench settings, the YOUR TASK lines and the quick-check answers; card lessons keep the card answers and quick checks; case pages (and Lesson 20) keep the unit on the bench, its settings, every job's log, the last reading and the quick checks. Session only (nothing written to the device, D57); dropped when the session ledger's epoch moves (sign-out, account change, fresh Guest Mode) and on START OVER (PagedLab `onStartOver`), so a finished page never credits itself again for someone else or after a practice reset. Seen in the browser: Lesson 4, Lesson 18 and Lesson 20 came back as left; START OVER brought Lesson 4 back fresh. Pinned in test/electronicsReviewLead_20261215 (HOLD 9 describe). | Owner's ruling on HOLD 9 (bug hunt 2's B-2). |
| R43 | Narrow phones, 2026-12-16 (no change). All 23 pages measured in the browser at 360 x 640 and 320 x 640, every letter of page text against the screen edge and its own box: nothing off the screen, nothing cut. The rack's hidden dock-key measuring row and the end-of-line space of Lesson 8's two-line title at 320 only look like faults. The drawings are painted (no page text) and are held by the tests at 338 and 353 (EW width ruling); 320 is under their floor and was not looked at. XLR face views: four pinout pages and the Neutrik NC3MXX datasheet give no face drawing, so they stay NOT VERIFIED. | Lead's own check; nothing changed. |
| R44 | Clean-checkout failure (2026-12-20, reported by the Room Designer session). Three source ratchets asserted "LF only"; a fresh Windows checkout writes CRLF, so they failed on a clean worktree while passing here. Nothing was uncommitted. Each now asserts one kind of line ending per file. Commit 52eea38c (gate 31,456/0). |
| R45 | Phase 6, owner's go 2026-12-20 (his tap, "Yes, start Phase 6"). JS only, behind the lab's own hidden switch `src/screens/lab/electronicsBenchGate.ts` (`ELECTRONICS_BENCH_PUBLIC = false`; shows in dev or with `EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW=1`). Labs-menu row FIRST under Audio Electronics, members only, plain glass tile (E18); first on the training path's stage 12; route `ElectronicsWorkbenchLab` (MemberGated, guides on: `ElectronicsWorkbenchLabRoute`), deep link `labs/electronics-workbench`; members-only in EVERY state (MEMBER_ONLY_EXTRA_ROUTES), so the deep link never opens it unlocked while the row is hidden; credit `tr_electronics_bench` (all-modules: every page done, PagedLab `labDoneKey`), required by NO credential; glossary popup on HOLD; exposure-checked. Seed regenerated with a "do not run for this key" note. Pinned by test/electronicsPhase6_20261220. Not done: the server `labs` row (Comp A, read-only check first), switching it on (owner's go), a phone. |

Rejected: a KEY line for the crack on Lesson 19's board D (the crack is the clue to find; no fault clue has a KEY line).

More follow-ups for SHARED code found in this round (not this lab's files): the end card says "✓ ALL TASKS DONE"
while YOUR TASK rows the guide never reaches stay ○ (Lessons 8, 17, 19; the words are the owner's, in
`src/features/lab/walkthrough/segue.ts`); the readout strip's shrink-to-fit does not run on a fresh web load
(`src/screens/lab/rack/BezelReadouts.tsx`; Case C's "LARGEST …" lines run 1 px into the cell's padding at 338 wide,
nothing cut); a dock key that needs more than an even share gets exactly its width, so half a pixel can cut a
one-line action key (`src/screens/lab/rack/dockFit.ts`); once, the dock fell to one row of seven keys for about a
second (Lesson 12, not reproduced). In this lab's own panel kit, left for one clean change: the DIRTY labels row costs
Lesson 8's plot about 14 dp of height.

### Render check of round 5, same day (after commit 51729258)

Two walkers checked every round-5 change on screen at 375 wide, and at 353 and 338 where width mattered; the lead
re-checked Case B's dock and Lesson 15's scope at 353 and 338. Every round-5 change rendered as written (Lessons 1, 2,
3, 6, 7, 8, 11, 12, 14, 15, 16, 17, 18, 19, 20; Cases B and C; Lessons 14, 15, 16, 19 and 20 walked to GUIDE COMPLETE
again). No src change came out of it. Left as LOW notes:

- Case B's LOG READING key was reported cut at 353 and 338 ("LOG REA…"). The lead's check: it is the first paint of a
  background browser tab; once the page paints, the key reads LOG READING whole at 9.1 px inside its key at both
  widths. Not a fault of the lab; the dock's fit lands one paint late (shared `rack/DockButton.tsx`).
- Lessons 7 and 11 print "200 µs/div" and "10 µs/div"; Lesson 6 prints "0.2 ms/div" because its TIME / DIV key says
  0.2 ms (R30). Lessons 7 and 11 have no time-base key, so nothing on their pages disagrees. Left.
- Lesson 15 at 338 wide: "100 mV/div" sits against its tag's right border (the tag's pad is 1 dp by design). Whole,
  tight. Panel-kit follow-up with the tick gap.
- Lesson 3's drawing does not lay out again when the open page is resized without a reload. Not a phone case.
- Shared guide shell: a step replayed after ‹ BACK or "Start at N" says "You set VIEW to BALANCED." when the setting
  was already in place (Lessons 15, 16); once, two rings lit locked keys a step does not name (Lesson 12, not
  reproduced).

One thing that broke outside this lab: at 10:45 an uncommitted refactor in the Grounding lab moved `CheckCard` out of
`grounding/pages/lessonPartsA.tsx`, which `electronics/pages/lessonParts.tsx` imports, and the whole Electronics
preview rendered blank until that session restored the export (11:04). The node tests do not type-check, so nothing
failed. **Rule from it:** this lab borrows parts from the Grounding lab, so a ratchet in
`test/electronicsReviewLead_20261215.test.ts` reads every named import and re-export that leaves
`src/screens/lab/electronics/` for another lab's file and fails when the name is no longer exported there.

### Guide-engine check (WK5), same day, on the Grounding session's uncommitted shared guide changes

A walker checked, at 375 x 812 in its own tab, the four guide-engine changes the Grounding and Safety session made in the shared
walkthrough host (not committed when checked). Result: 0 HIGH, 8 MED, 9 LOW.
- "Show me" on a step that is already right completes it in 0.7 to 1.2 s (Lessons 2, 6, 12, 16), with no false DONE; Lesson 12's
  refused pick (NONE) is handled. START OVER (PRACTICE) asks "Start a fresh practice run?" and resets the lesson.
- A tall part with no tap target: the guide card sits above it and its top shows (Lesson 1).
- MED x 8, Lesson 18: every step says "look at the drawing just above the card", but only the question card was ringed; the
  drawing was above the screen (steps 1 to 3) or under the guide card (steps 4 to 8). Fixed on this side by R36 (the spot is
  the drawing and the card). Seen on screen after the fix: with the card as the tap target the engine still shows the card and
  leaves the drawing above the screen, because it keeps a tap target whole and uncovered and the spot (about 693 px) is taller
  than the page area (682 px). With no tap target it is right (guide card 142 to 295, drawing from 307, step 7 completes with
  "You wired by the molded pin numbers."), but the shared check refuses a "pick" step with no tap target. So the anchors are
  in place and the last part is a rule for the shared engine: a step whose spot is taller than the page and holds its tap
  target is placed as a tall part. Sent to the Grounding and Safety session (local_50efe5d4) on 2026-12-15. ⏸ OPEN until that
  engine rule lands; Lesson 18 picks it up with no change here.
- Engine rule landed (8a1e0903, the Grounding session). Checked on screen in a VISIBLE pane (no shim), all 8 Lesson 18 steps done
  for real at 375 x 812, to ALL TASKS DONE: steps 1, 2, 3, 5, 6, 7, 8 right (guide card at the top, card and drawing whole
  under it). Step 4 not: its spot (647 px) is shorter than the page (682 px), so the rule does not fire, and the old placement
  puts the drawing's top 126 px under the header (the solder ball the DO names is hidden). At 430 x 932 (page 826 px) steps 6
  to 8 fire the rule; steps 1 and 2 lose 40 px and 3 px of the drawing under the header; 3 to 5 are whole. Reported to the
  engine's owner: fire the rule when the spot and the guide card do not fit together.
- Done in 63650ed7 (the spot plus the guide card's fixed minimum height against the page). Checked on screen, visible pane, no
  shim, each step fresh and unanswered: all 8 Lesson 18 steps right at 375 x 812 (guide card from 142, the spot from 288 to 307,
  the drawing whole) and at 430 x 932 (guide card from 118 or 131, the spot from 264 or 277). Closed.
- Guide pass on the committed engine (WK6-A, Lessons 1 to 10, every guide to its end at 375 x 812): 0 HIGH, 2 MED (fixed, R37),
  6 LOW. "Show me" on an already-right step passed 25 times (DONE in 1.0 to 2.3 s, kept settings set first). LOWs left for the
  shared engine: the DONE card's top slides about 20 px under the header (Lesson 1); Lesson 1 step 6's card foot 59 px below the
  screen; Lesson 1 step 1's ring 6 px past the screen edge; the DONE card covers the drawing its NOTICE names (Lesson 3 step 6,
  Lesson 8 step 3). In this lab: Lesson 5 step 14's NOTICE quotes the "THE BENCH DOES NOT ALLOW THIS" block, which is on the
  page but needs a scroll (left: the block is below the dock and the NOTICE names it).
- Shared, told to that session: Lesson 16 step 3 asks to set FAULT when it is already set and locked; "You picked …" lines
  after Show me; the DONE card's top sits about 20 px under the two-line header; Lesson 5's cards cover the meter; 259 old
  "Maximum update depth exceeded" console errors (none raised during the steps).
- Environment only: in a hidden pane `requestAnimationFrame` runs 0 frames and smooth scroll never moves the page; the walkers
  shimmed both in their own tab to see placement at all.

WK6-B (Lessons 11-20 and Cases A-C on the committed engine, 2026-12-15): 0 HIGH, 7 MED, 17 LOW. Show me on an already-right step completes on every step that has it; Lesson 18 keeps the card above the drawing on every step. The 7 MED all belong to the shared guide engine and were sent to its owner (local_50efe5d4) the same day: (1) the DONE card settles over the lit spot its NOTICE names when the card fits neither above nor below it, and the page does not scroll to make room (Lesson 12 step 4, reproduced on screen: strip 442..485, card about 230..600; Lesson 13 step 4; Lesson 14 steps 1, 5, 6; Lesson 17 step 2); (2) when the tap target is in the dock, the DONE card never brings an off-screen spot into view (Lesson 20 LOG READING steps: the SERVICE RECORD stays at y 2068; reordering the step's spots changes nothing, tried and reverted); (3) after a pick made with the page scrolled 96..140 px, Lesson 20 steps 1 and 11 squeeze the DONE card to one NOTICE line. No change in this lab's files for these. Later the same day: the engine fixed (3) (c807064b; Lesson 20 steps 1 and 11 seen whole on screen); (1) is the owner's HOLD N16 and (2) HOLD N17 in the Grounding and Safety session's questions; Lesson 14 and 13's part of (1) is answered on this side by R39, and (2) by R38's wording. The full walk report is EWWALK6_WK6-B.md in the session notes.

### Build rules taken from the spec (not open)
- Every circuit is a low-voltage MODEL and says so. No wall-power, tube or high-voltage procedure anywhere.
- Circuit changes (a part swapped, a fault repaired, a lead moved to another jack, a topology key) are refused while
  POWER is ON, with the reason and the next step. The supply's own knobs (VOLTS, LIMIT) and the instruments' settings
  work with power on, as on a real bench.
- A refused action shows words, never a number: the meter's current jack across a source; ohms / continuity on a
  powered circuit; the scope's reference clip anywhere but the marked reference point; an LED with no resistor; a
  circuit with no reference point; a shorted source.
- In a case, an intercepted bench action is remediated in place (the learner does the right thing and goes on). A
  wrong answer on the hazard card fails that job's attempt; the job can be retaken at once.
- Engines CALL the Calculator Lab where it has the formula (Ohm's law, series / parallel, divider, reactance, RC
  cutoff, RC time constant, transformer ratio, decibels); they hold their own formula only where no calculator exists.
- Wording: "wall power" (never "mains", a British word the content tests reject).

### The shared bench vocabulary (dock labels are the same on every page that has the control)
`POWER` (OFF / ON) · `VOLTS` and `LIMIT` (the bench supply) · `METER` (OFF, V DC, A DC, Ω, BEEP) · `RED LEAD`
(VΩ JACK / A JACK) · `PROBES` (which two points) · `TIME / DIV`, `VOLTS / DIV`, `COUPLING` (DC / AC), `PROBE`
(×1 / ×10), `SCOPE SET` (×1 / ×10), `CLIP` (the scope's reference clip) · `WAVE`, `FREQ`, `LEVEL`, `OFFSET` (the
signal generator) · `FAULT` · `VIEW`. Readouts in the bezel always show the number beside its word.

### Source list (spec §18; names stay out of learner text, E13)
R1 multimeter use guide (meter maker); R2 oscilloscope and probe tutorial; R3 probes primer; R4, R5 open physics
textbook, circuits and RC chapters; R6 op-amp single-supply biasing note; R7 amplifier design note; R8 solder fume
guidance (UK regulator); R9 lead overview (US agency); R10 the lab 1 handoff. Full titles and links are in the spec.
The spec's numbers were checked by calculation in the engine tests; the outside documents were NOT re-read.

### How the pages are built (lead, 2026-12-14 night)
- ONE page per kind, not one per lesson: `pages/BenchLessonPage.tsx` (Rack Unit bench lessons 2 to 17 and 19),
  `pages/CardsLessonPage.tsx` (decision-card lessons 1 and 18; Lesson 18 has one drawing per card), `pages/CasePage.tsx`
  (Lesson 20 and the final cases A, B, C). A lesson supplies a BENCH (`benches/lessonNN.tsx`, the drawing) over a pure
  MODEL (`benches/lessonNNModel.ts`: settings in, states / readouts / spoken summary / scene out). The drawing holds no
  logic and no numbers; every number comes from `engine/` through the model, and the model is what the node tests walk.
- Dock control kinds: `keys` (2 to 6 options, sticky), `steps` (5 to 12 named positions on the lane, for example the
  meter's nine probe positions), `slider`, `action`. A control that changes the circuit is locked while POWER is ON,
  with the reason on the key. An option that is always refused (the scope's clip on the output, an LED with no
  resistor) stays selectable: the bench shows the refusal state and "no reading" until it is set back.
- A lesson's TASK (2 to 4 lines) is proved by states the learner really reached; a lesson counts once the task and the
  three quick checks are done. NEXT never waits for either.
- CASE FLOW (`pages/caseFlow.ts`, pure, `test/electronicsCaseFlow_20261214.test.ts`): hazard check, then readings
  logged to a service record, then a diagnosis (offered only once the needed readings are logged), then an action,
  then the same readings again to verify. Nothing on the bench can be touched before the hazard check is right. On the
  stop-work job the stop choice passes the job and no reading is offered. Any action that changes a part is refused
  while POWER is ON, whether it is the right part or not. JOB is locked while POWER is ON, and a job change returns the
  bench to its start settings.
- Lesson 20 runs on the case page (its case is `data/case20.ts`), with the lesson's reading, quick checks and guide.
- GUIDES: the words stay in each lesson's data (`tour`, `walkthrough`); `pages/guides/guideNN.ts` adds the finish
  (opening card, done lines, kept settings, tap targets, ending) through the shared `kit/guideFinish.ts`, plus the
  page's "explain this screen" guide. `pages/electronicsGuides.ts` is the one place pages and tests read them from;
  `test/walkthroughElectronics_20261214.test.ts` holds the lab-wide rules.
- ⏸ Harness only until the owner's go for Phase 6 [MD:D89]: two dev previews (`#labpreview/ElectronicsWorkbenchLab`,
  `#labpreview/ElectronicsWorkbenchLabGuide`); no Labs-menu row, no route, no credit, no server change.

## 2026-12-20 — the owner's answers (tap choices in the Grounding plan session, 21:10 / 20:14)

| Item | Owner's answer |
|---|---|
| E1 | Optional specialty lab, members only, Training Lab > Audio Electronics. Not required for everyone (row D89's "required" applies to Grounding and Safety only). |
| E23 / E3 | ONE lab: this build IS P12; key `tr_electronics_bench`. The old working key `tr_electronics_workbench` is gone. P12's seven `eb_` module keys and its 13 credential requirements are NOT built: this build reports one whole-lab key, and no credential requires it (a separate owner decision if wanted). |
| E2, E4–E22 | Accept every suggested default as built. |
| Review HOLDs 1–7 | Keep all as built. |
| HOLD 8 (N16) / N17 | Keep the 11-29 rule (the card covers the strip, its words never scroll); no window scroll. No engine change. |
| E16 | The owner reviews the lab himself: checklist of the spec §13 critical items in Downloads (2026-12-20_ELECTRONICS_WORKBENCH_CRITICAL_ITEMS_CHECKLIST). It carries six new HOLDs (C1–C6) found while building it. |
| Phase 6 | YES (R45). Plus a Comp A READ-ONLY server check for `tr_electronics_bench` (no server writes). |

## 2026-12-20 (late evening): the owner tapped "Apply C1–C6"

| HOLD | Done |
|---|---|
| C1 | Case A hazard card: says what an Ω or BEEP test on a plugged-in cable does (wrong reading, possible damage), not that the bench refuses it. |
| C2 | Case C hazard card: "On this bench the clip stays on REF." |
| C3 | Lesson 1: removing the protective earth on low-voltage work is a dangerous choice. |
| C4 | Lesson 9: "empty the moment the power goes off" and "empty one time constant after" are dangerous choices. |
| C5 | Lesson 20: only a fuse of the TYPE and rating the maker specifies goes back in. |
| C6 | `rc.ts` capacitorFit refuses a rating equal to the circuit voltage. No bench offers one, so no learner sees a change. |
| C7 | DONE 2026-12-22 (owner: "Add the card"): Lesson 1 card "The same fault again", a STOP-WORK DECISION between the wall-power card and the tube amplifier card. A second blown fuse after a repair means stop, leave it off and report. Guide step 8 of 9. The builders' 4–8 card limit is now 4–9. |
