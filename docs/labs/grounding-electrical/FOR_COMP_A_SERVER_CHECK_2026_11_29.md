# For Comp A — Grounding & Electrical lab: read-only server check

**Date:** 2026-11-29 · **From:** ccode (Grounding & Electrical lab session) · **Owner go:** "Yes, start Phase 1" (2026-11-29)

## What this is
The owner approved a new required Audio Fundamentals lab (key `af_grounding_electrical`). Before anything is added to the server, ccode needs to **read** how lab credit works on the live server. The repo has no copy of these function bodies.

**This check changes NOTHING.** Every query runs inside `BEGIN TRANSACTION READ ONLY; … ROLLBACK;`. Do **not** add the lab row — that happens later, on the owner's separate go, after both 1.0.1 store approvals.

**Where the SQL is:** in the repo at `docs/labs/grounding-electrical/SERVER_CHECK_READ_ONLY_2026_11_29.sql` (branch `ota-after-approval-39-23`), and in the owner's Downloads as `2026-11-29_FOR_COMP_A_GROUNDING_LAB_SERVER_CHECK.zip`. Same file.

## Steps

| Where | What |
|---|---|
| Supabase dashboard → SQL editor (AP&E production project) | Open `2026-11-29_GROUNDING_LAB_SERVER_CHECK_READ_ONLY.sql` from this ZIP |
| SQL editor | Run it block by block (Q1 … Q7). If an error appears, copy the error text exactly and continue with the next block |
| SQL editor | Copy every result grid **in full** (the whole function text for Q1 and Q2, not a summary) |
| Downloads | Save the results as `2026-11-29_FROM_COMP_A_GROUNDING_LAB_SERVER_CHECK.md` |

## What ccode needs answered (from the results)
1. **Q1 `mark_lab_complete`:** what it returns for a key that has no `labs` row (expected: `lab_not_found`), and whether it checks `is_active`.
2. **Q1 `refresh_audio_fundamentals_credit` + Q2 trigger:** that an inactive row (`is_active = false`) does not count toward the Audio Fundamentals credit, and that credit is still promote-only (never removed).
3. **Q1 `lab_requirements_enforced`:** what it switches (it may be an existing flag).
4. **Q3/Q4/Q5:** the `labs` columns, today's 12 active Fundamentals rows, the next free `sort_order`, and that `af_grounding_electrical` does not exist yet (expect 0).
5. **Q6/Q7:** which glossary names exist exactly, so the lab links only real terms.

## Not in this check
No inserts, no updates, no function changes, no OTA, no store console work.
