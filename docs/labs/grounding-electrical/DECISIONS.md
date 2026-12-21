# Grounding & Electrical Fundamentals Lab — Owner decision log

Spec: `C:\Users\profe\Downloads\Grounding_Electrical_Lab_Claude_Handoff.md` (2026-11-28).
Plan: `C:\Users\profe\Downloads\2026-11-29_GROUNDING_ELECTRICAL_LAB_PLAN.md` (Phase 0, 2026-11-29).
Must-do row: D89 (split 2026-11-29 into three labs; this is the first).

## 2026-11-29 — Owner: "Accept all your HOLD suggestions as written."

| # | Decision | Ruling |
|---|---|---|
| D1 | Placement | New 4th Audio Fundamentals category "Electrical", after Signal. The Pro Audio Safety lab joins it later. |
| D2 | Access | Free for everyone (D74: first lab of each Fundamentals category is free). Guests may practise; saved progress and credit need an account (D57). |
| D3 | Activation | Server `labs` row (`af_grounding_electrical`, area `audio_fundamentals`) added the same day as the production OTA, after BOTH 1.0.1 store approvals. Preview channel only before that (MIKING_PUBLIC-style switch). |
| D4 | Existing learners | Audio Fundamentals credit holders keep it (server promote-only, migration 2026092203). Learners without it need this lab too. No notice beyond the list (optional one-time Dashboard line). |
| D5 | Capstone pass mark | At least 12 of 15 AND all 9 critical correct on the same attempt; unlimited retakes; no timer; no wait. Never called a "quiz". |
| D6 | Standards names | No standard/authority names (AES48, AES54, NEC, OSHA) in learner text. Connector family names (NEMA 5-15, IEC C13/C14) allowed. Sources stay in SOURCES.md. |
| D7 | Regions | US first (120 V / 60 Hz, American English) with the 230 V / 50 Hz example beside it; 50/60 Hz key in Lesson 10. |
| D8 | Breaker calculator | Separate small fix to `safeLoad` (src/screens/lab/calc/workspaces/powerElec.ts): the 80% figure becomes a "continuous-load limit (US 80% figure)" with an exceptions/local-rules caveat, never "safe". The lab links to it only after that fix. |
| D9 | Electrical reviewer | A qualified electrical reviewer approves safety statements, drawings and emergency text before release. **ANSWERED 2026-12-20: the owner reviews the lab himself** (checklist: Downloads/2026-12-20_GROUNDING_LAB_CRITICAL_STATEMENTS_CHECKLIST.html). OPEN: the owner's answers on it. |
| D10 | People in scenes | No person drawn touching equipment; no new hands (hands parked 2026-11-26). Text card + equipment; any person stands clear, existing figures only. |
| D11 | Sounds | Made in the app (fixed seed, 48 kHz); no recordings, no bucket upload. |
| D12 | Name and key | Title "Grounding & Electrical Fundamentals"; key `af_grounding_electrical` (permanent); deep link `labs/grounding-electrical`. |
| D13 | Capstone variety | Fixed scenarios in v1, no shuffling. |
| D14 | Later safety corrections | Earned credit stays; new attempts use the corrected item; logged in CORRECTIONS_LOG.md. |
| D15 | Tile picture | Plain glass tile until the owner supplies an image. |

## 2026-11-29 — Owner: "Yes, start Phase 1."

Phase 1 = this log + the read-only server check (Comp A brief:
`C:\Users\profe\Downloads\2026-11-29_FOR_COMP_A_GROUNDING_LAB_SERVER_CHECK.zip`). Phase 2 (lesson text) starts after the
server check returns and on the owner's go.

## 2026-11-29 — Owner: "Start Phase 2."

Lesson text, checks and the capstone written as data (`src/screens/lab/grounding/labTypes.ts`, `units.ts`,
`data/lesson01.ts`…`lesson12.ts`, `data/capstone.ts`, `data/index.ts`; content version 1), pinned by
`test/groundingElectricalContent_20261129.test.ts`. Review copy for the owner and the electrical reviewer:
`C:\Users\profe\Downloads\2026-11-29_GROUNDING_ELECTRICAL_LAB_LESSON_TEXT_FOR_REVIEW.md` (+ .html).
Not yet wired into the app (no route, no catalog row, no LAB_UNITS entry). Glossary names PAUSED until the
Comp A check returns.

## 2026-11-29 — Owner: "Start Phase 3."

Pure engines in `src/screens/lab/grounding/engine/` (idealResistiveLoad, evaluateDistribution,
evaluateFaultScenario, differentialSignal, evaluateRouting, evaluateCapstone + num helpers), pinned by
`test/groundingElectricalEngines_20261129.test.ts` (57 tests: every spec number, refusals, capstone §16 cases,
state-id mapping against the lesson data). Ohm's law / power calls the Calculator Lab's `ohmspower` function;
the continuous-load check is local (no shared calculator does noncontinuous + 1.25 × continuous).
**For the audio-expert review:** the routing-risk weights in `evaluateRouting.ts` are a coarse teaching model
written for this lab, not a value from the spec.

## 2026-11-29 — Owner: "Start Phase 4", "Yes, start pilot", "Yes, build the rest", "Yes, commit and push."

All 12 lesson pages + the capstone built in `src/screens/lab/grounding/` (GroundingElectricalLabScreen.tsx,
pages/, art/, groundingScreenGuides*.ts, engine/hum.ts), visible ONLY in the web harness
(`#labpreview/GroundingElectricalLab`): no Labs-menu row, no route, no credit wiring (Phase 6). Lesson 1 was the
owner-approved pilot; three builders then one browser checker (every page at 375×812, 375×667, desktop; controls
proven by function; text ≥ 9 pt). Lesson 10 LISTEN is locked ("Sound is off on this page…") until Phase 5.

**For the owner or reviewers (not blocking the commit):**
- Short phones (~667 tall): Lesson 1, 6 and 7 drawings shrink to ~0.6–0.7 and some labels still clip; FULL SCREEN is
  clean. Fix = a taller display under 760 tall, or a compact layout — owner's call.
- XLR mating faces (L6, L7 agree: male pin side, 1 upper left, 2 upper right, 3 bottom, key at top; female mirrored)
  and the NEMA 5-15 plug face (L2: ground pin down, narrow L left, wide N right) — electrical reviewer to confirm.
- L9 routes C and D share one blue ~25 px apart (letter badges tell them apart) — design call.
- L10 sound switch took 0.1–1.6 s in the web dev build — time it on a real phone.
- Walkthrough host is built into every page but not switched on (PagedLab has no walk slot yet).

## 2026-11-29 — Owner: "Start Phase 5", "Yes, tick it", "Yes, commit and push."

Lesson 10 LISTEN plays in-app-made 4 s examples (`audio/humExamples.ts`, `audio/humPlayer.ts`; seed 7, 48 kHz,
30 ms fades, DC removed, shared −6 dBFS reference + the −12 dB house ceiling ≈ −18 dBFS peak). Gate
(`requestAudioOutput`) → `startFenced` → play; stops on a second tap, a new start, a SOUND / REGION / A-B change,
page close (`useStopOnClose` — house policy) and silencing. No autoplay; completion never needs sound; gate declined →
one plain line, nothing locked. Verified in the local preview (owner allowed ticking the Sound Safety agreement there):
plays, stops, swaps and stops on leaving the page; no sound errors. Not verified: how it sounds, phones.
**For the owner:** learner wording "hold LISTEN" → "tap LISTEN" (the rack has no hold key); stopping mid-sound has no
fade, so a small click is possible.

## Server check results (Comp A, 2026-11-29 — read-only; full return in `SERVER_CHECK_RESULTS_2026_11_29.md`)

- `mark_lab_complete` RAISES `lab_not_found` when no ACTIVE `labs` row has the key (an inactive row counts as missing), so a completion stays unsent and is retried — the plan's "switch" works as assumed.
- `refresh_audio_fundamentals_credit` counts only active `audio_fundamentals` labs and is promote-only (a `complete` row keeps `complete` and its date); it never touches `credential_awards`.
- Trigger `trg_labs_recompute_af` (after INSERT / DELETE / UPDATE of `area`, `is_active`) recomputes EVERY learner with any lab progress.
- `lab_requirements_enforced()` is a constant `true` — not a usable switch.
- `labs.is_active` defaults to TRUE. 12 active Fundamentals labs; highest `sort_order` 110; `af_grounding_electrical` absent. Suggested `sort_order` 120 (after Gain Staging; matches the new category after Signal).
- Glossary: lesson link lists rewritten to exact live names only (Comp A's 57 + the cable lab's verified list); names not in the glossary are no longer linked (e.g. Isolation transformer, Twisted pair, Dimmer, Harmonics, Class I Equipment, Double Insulation, Extension cord, Volt-Ampere).

### PAUSED — activation detail for the owner (arises from the trigger above; refines D3)
Adding the ACTIVE row raises the Fundamentals requirement to 13 labs for every learner at once. A learner whose app version cannot get the lab (an older build whose fingerprint never receives the update) would then need a lab they cannot open, and their Final Exam stays closed. Suggestion: insert the row with `is_active = false` when the update ships, and switch it on only once every supported app version can open the lab (checked by fingerprint). Owner to rule before Phase 9.

## 2026-12-15 — Owner: "Yes, start Phase 6" (and D5: "Yes, in Phase 6: the Grounding subtitle shows and the interaction units are earned")

**Status: wired into the app, HIDDEN on store builds. Not published, no server row.**

- Route `GroundingElectricalLab`, deep link `labs/grounding-electrical` (step 1).
- Labs menu: the 4th Audio Fundamentals subject, **Safety & Electrical** (D1, renamed by Safety S2), after Signal; the
  Safety lab first, this lab second; free (D2); plain glass tile (D15).
- **Hidden until approved (D3):** `SAFETY_ELECTRICAL_PUBLIC = false` in `src/screens/lab/safetyElectricalGate.ts`
  (re-exported by `labCatalog.ts`). A store build has no subject, no row, no path entry and no UP NEXT card for it;
  development and the preview update (`EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW=1`, its own variable) show it. To release: set it to true and publish
  an update, on the owner's word.
- Learning path: its reserved slot, after Audio Connectors & Cable Selection and before Gain Staging; the Safety lab
  sits directly before it (**no owner ruling for Safety's place: question open**).
- Credit: key `af_grounding_electrical` (D12), one unit per page, `p1` to `p13`. A page's unit is earned when the page
  counts by its own done rule (every quick check right; the capstone on a pass, D5). The step names inside a page
  (`l01_sim`, `l01_check`, …) are not credit units. **Open (owner's D5):** a lesson's hands-on part is still not required
  for the lesson to count; that rule lives in the lesson pages.
- Subtitle shown on Lesson 1, above the rack (owner's D5; audit G-C-012).
- Guides: always on in the app (the route mounts the guide pages).
- Server: `docs/APE_GROUNDING_ELECTRICAL_LAB_SEED_2026_12_15.sql` is **WRITTEN, NOT RUN** (an inactive row, sort 120;
  Comp A, on the owner's go). Until an ACTIVE row exists `mark_lab_complete` answers `lab_not_found`, and the app keeps
  the finished lab unsent and retries it.
- Lab term popup: HOLD (no glossary row chosen), so no popup.
- Pins: `test/answers1215_P6_20261215.test.ts`, `test/phase6Routes_20261215.test.ts`.
