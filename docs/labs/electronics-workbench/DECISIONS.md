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
