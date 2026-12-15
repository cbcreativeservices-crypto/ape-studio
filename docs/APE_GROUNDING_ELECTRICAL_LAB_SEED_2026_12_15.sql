-- Grounding & Electrical Fundamentals lab — backend seed.
-- ⛔ WRITTEN, NOT RUN (2026-12-15). DO NOT RUN WITHOUT THE OWNER'S GO.
-- Status: HOLD. The owner gave the go for the app wiring (Phase 6) only.
-- This row is a server write: it is Comp A's to run, on the owner's separate
-- word, in the Supabase SQL editor (paste, Run, wait for Success).
--
-- WHAT IT DOES: adds the `labs` row for 'af_grounding_electrical' in area
-- 'audio_fundamentals', INACTIVE (is_active = false), sort_order 120.
--
-- WHY INACTIVE, AND WHY IT MATTERS (Grounding decision D3 and its PAUSED activation detail; Comp A's read-only check of 2026-11-29,
-- docs/labs/grounding-electrical/SERVER_CHECK_RESULTS_2026_11_29.md):
--   * `labs.is_active` DEFAULTS TO TRUE. A row inserted without the column,
--     or with true, is ACTIVE at once.
--   * An ACTIVE audio_fundamentals row raises the Audio Fundamentals
--     requirement for EVERY learner at that moment: the trigger
--     trg_labs_recompute_af re-checks every user who has any lab progress,
--     and the credit counts every active Fundamentals lab. Learners who
--     already hold the credit keep it (promote-only). Every learner who does
--     not hold it yet would then need this lab too.
--   * The lab is HIDDEN in store builds (SAFETY_ELECTRICAL_PUBLIC = false in
--     src/screens/lab/safetyElectricalGate.ts) and older app versions do not
--     have it at all. An active row now would ask learners for a lab they
--     cannot open, and their Final Exam would stay closed.
--   So the row goes in INACTIVE. Switching it on is a LATER, SEPARATE step
--   (not in this file): only on the owner's word, only once the lab is public
--   and every supported app version can open it (checked by fingerprint).
--
-- WHAT AN INACTIVE ROW CHANGES FOR THE APP: nothing. mark_lab_complete looks
-- for the key AND is_active, so it still answers lab_not_found; the app keeps
-- a finished lab unsent and retries it (labCompletion.ts fireCompleteOnce).
-- No credit is lost: it is sent the first time the row is active.
--
-- THE KEY IS PERMANENT (Grounding decision D12). Never rename it.
--
-- SORT ORDER 120: the server's sort_order only orders admin listings; the
-- order learners see comes from the app's catalog (labCatalog.ts: Safety &
-- Electrical, Safety first, Grounding second). On 2026-11-29 the highest
-- sort_order was 110. THAT READING IS OLD: run the PRECHECK below first and
-- stop if 120 is taken or the key already exists.
--
-- IDEMPOTENT: `on conflict (key) do nothing`. Pasting it twice is safe, and
-- it can never rename, move or switch off a row that already exists.

-- ── PRECHECK (read-only; run first) ─────────────────────────────────────
-- select
--   (select count(*) from labs where key = 'af_grounding_electrical')                      as key_rows_expect_0,
--   (select count(*) from labs where sort_order = 120)                               as sort_120_rows_expect_0,
--   (select count(*) from labs where area = 'audio_fundamentals' and is_active)       as active_fundamentals_before;
-- Expect key_rows_expect_0 = 0 and sort_120_rows_expect_0 = 0. Write down
-- active_fundamentals_before (12 on 2026-11-29): it must NOT change.

insert into labs (key, name, area, sort_order, is_active)
values ('af_grounding_electrical', 'Grounding & Electrical Fundamentals', 'audio_fundamentals', 120, false)
on conflict (key) do nothing;

-- ── VERIFY (read-only; run after) ───────────────────────────────────────
-- select key, name, area, sort_order, is_active from labs where key = 'af_grounding_electrical';
-- Expect exactly 1 row:
--   af_grounding_electrical | Grounding & Electrical Fundamentals | audio_fundamentals | 120 | false
-- select count(*) as active_fundamentals_after from labs where area = 'audio_fundamentals' and is_active;
-- Expect the SAME number as active_fundamentals_before.

-- ── ROLLBACK (only while the row is still inactive and has no progress) ──
-- delete from labs where key = 'af_grounding_electrical' and is_active = false;
