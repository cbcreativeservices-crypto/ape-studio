# Pro Audio Safety Lab — decision log

Spec: `C:\Users\profe\Downloads\Professional_Audio_Safety_Lab_Claude_Handoff.md` (2026-11-29).
Must-do row: D89 (lab 2 of 3).

## 2026-12-01 — Owner: "instead of me spending time reviewing, i want you to spend your time (and tokens) building the next lab (saftey). Once both are built i will review both"

Build go given. The owner chose to review both labs together, so the decisions below are **DEFAULTS chosen to
match the owner's Grounding & Electrical rulings (D1–D15, 2026-11-29) — all PAUSED for the owner's review.**
Each is a one-line change if the owner rules otherwise.

| # | Decision | Default (PAUSED for review) |
|---|---|---|
| S1 | Title, key | "Pro Audio Safety Lab"; key `af_pro_audio_safety`; deep link `labs/pro-audio-safety`. (The topic 3060 "Pro Audio Safety" keeps its name; the word "Lab" tells them apart.) |
| S2 | Placement | Audio Fundamentals, the same new category as Grounding & Electrical, renamed **"Safety & Electrical"**, with this lab FIRST and Grounding second. |
| S3 | Access | Free for everyone; guests may practise; saved progress and credit need an account (same as Grounding D2). |
| S4 | Required inspections | Two contrasting guided inspections are required (Recording studio + Touring/load-in); the other six are open practice. |
| S5 | Final assessment | 18 scenario decisions (12 critical): pass = every critical right AND ≥ 15 of 18; plus a final unmarked inspection: every critical hazard found and addressed, ≥ 80% of the other required items, and no unsafe action on a safe distractor. Untimed, unlimited retakes. Never called a "quiz". |
| S6 | Remediation | Immediate: a wrong critical answer stops the scenario, explains, links the lesson, and the learner retakes (no forced lesson re-completion). |
| S7 | Sound | None. The lab teaches hearing with visual simulations only (spec §3); no audio code. |
| S8 | Activation | Same as Grounding: server row added inactive first, switched on only when every supported app version can open the lab. |
| S9 | Standards names | Not in learner text, except where the spec needs the model's label in optional "More detail" (the exposure model is "a recommended occupational exposure model, not a legal compliance meter"). |
| S10 | People in scenes | No person drawn touching a hazard; hands parked; people shown as the existing figures standing clear, or as text. |
| S11 | Reviewers | Owner + audio-expert and cognitive reviews (house rule) + the spec's domain reviewers (occupational safety, hearing conservation, electrical/rigging/event safety, emergency response) before release. **ANSWERED 2026-12-20: the owner reviews the lab himself** (checklist: Downloads/2026-12-20_SAFETY_LAB_CRITICAL_STATEMENTS_CHECKLIST.html). OPEN: the owner's answers on it. |
| S12 | Poster / checklist | The spec's "Ten principles" and pre-production checklist ship as in-lab reference pages using the spec's proposed copy, PAUSED for the owner's wording review. |

Build approach: reuse the Grounding lab's types, card component, page frame, tests and checker routine; Lesson 2's
exposure planner calls the app's existing NIOSH function (`src/features/audio/exposureMonitor.ts` `allowableSec`)
rather than copying it (calculators/dosimeter are the source of truth).

## 2026-12-01 — Built (all 15 lessons, reference pages 16–17, Safety Inspector, final assessment 18)

Web harness only (`#labpreview/SafetyLab`): no Labs-menu row, no route, no credit wiring, no server row. Browser-checked
page by page (375×812, 375×667, desktop; text ≥ 9 pt). Content, engines and inspection tests pinned
(test/safety*_20261201, test/screenGuide_safety*_20261201).

**For the owner's review (with S1–S12 above):**
- Lightning is not one of the 18 final decisions (communication and emergency response took the critical slots); it is
  covered by Lesson 12 and the festival inspection.
- A wrong critical final-assessment answer stops the attempt at SUBMIT (capstone pattern), not the moment it is picked (S6
  said "immediate").
- Lessons 2 and 7 (simulators) count as done after their quick checks alone; what counts as their "hands-on" step needs
  a ruling.
- Wording the checker changed: L7 unknown-rating caption, L9 "PROCEED IN YOUR ROLE", L12 "OVER / UNDER THRESHOLD";
  L1 takeaway reworded to avoid "safe" ("…within your competence and its hazards are controlled…").
- L4 and L13 captions mention people but the drawings show none (S10: no people touching hazards, no hands).
- Glossary: almost every Safety term is unverified, so links are mostly empty; Comp A read-only check sent
  (Downloads/2026-12-01_FOR_COMP_A_SAFETY_LAB_GLOSSARY_CHECK.zip; wanted names in GLOSSARY_WANTED_2026_12_01.json).
- Owner 2026-12-01: "improve the graphics and drawings … finer detail and accuracy" — art passes queued for both labs.

## 2026-12-15 — Owner: "Yes, start Phase 6" and "Accept S1 to S12 as written"

**S1 to S12 are no longer paused: the owner accepted them as written.**
**Status: wired into the app, HIDDEN on store builds. Not published, no server row.**

- Route `ProAudioSafetyLab`, deep link `labs/pro-audio-safety` (step 1).
- Labs menu: Audio Fundamentals subject **Safety & Electrical**, after Signal, this lab FIRST and Grounding second (S2);
  free (S3); plain glass tile.
- **Hidden until approved (S8):** `SAFETY_ELECTRICAL_PUBLIC = false` in `src/screens/lab/safetyElectricalGate.ts`
  (re-exported by `labCatalog.ts`). A store build has no subject, no row, no path entry and no UP NEXT card for it;
  development and the preview update (`EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW=1`, its own variable) show it.
- Learning path: directly before Grounding & Electrical Fundamentals, between Audio Connectors & Cable Selection and
  Gain Staging. **No owner ruling for this lab's place on the path: question open.**
- Credit: key `af_pro_audio_safety` (S1), one unit per counted page: `p1` to `p15` and `p18` (the final assessment).
  The reference pages 16 and 17 are reading only and are not units. A page's unit is earned when the page counts by
  its own done rule (Lessons 2 and 7 per the owner's D1; Lesson 15 with the two required inspections, S4; the final
  with both parts, S5).
- Guides: always on in the app (the route mounts the guide pages).
- Server: `docs/APE_PRO_AUDIO_SAFETY_LAB_SEED_2026_12_15.sql` is **WRITTEN, NOT RUN** (an inactive row, sort 115;
  Comp A, on the owner's go). Until an ACTIVE row exists `mark_lab_complete` answers `lab_not_found`, and the app keeps
  the finished lab unsent and retries it.
- Lab term popup: HOLD (no glossary row chosen; the Safety terms are mostly unverified), so no popup.
- Pins: `test/answers1215_P6_20261215.test.ts`, `test/phase6Routes_20261215.test.ts`.
