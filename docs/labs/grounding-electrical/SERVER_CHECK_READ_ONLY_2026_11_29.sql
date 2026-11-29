-- AP&E Studio — Grounding & Electrical Fundamentals lab, Phase 1 server check (2026-11-29).
-- READ ONLY. Changes nothing. Runs inside a READ ONLY transaction and ends with ROLLBACK.
-- Run in the Supabase SQL editor, one block at a time, and copy EVERY result grid (full text, not a summary).

BEGIN TRANSACTION READ ONLY;

-- Q1. The deployed definitions of the functions that give lab credit.
SELECT p.proname, pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('mark_lab_complete', 'refresh_audio_fundamentals_credit', 'lab_requirements_enforced')
ORDER BY p.proname;

-- Q2. Every trigger on the labs table, and the function each one runs.
SELECT t.tgname, pg_get_triggerdef(t.oid) AS trigger_def, pr.proname AS function_name, pg_get_functiondef(pr.oid) AS function_def
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_proc pr ON pr.oid = t.tgfoid
WHERE c.relname = 'labs' AND NOT t.tgisinternal;

-- Q3. The columns of the labs table.
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'labs'
ORDER BY ordinal_position;

-- Q4. Today's Audio Fundamentals labs (expect 12 active).
SELECT key, name, area, sort_order, is_active
FROM labs
WHERE area = 'audio_fundamentals'
ORDER BY sort_order;

-- Q5. The new key must NOT exist yet, and the highest sort_order in use.
SELECT
  (SELECT count(*) FROM labs WHERE key = 'af_grounding_electrical') AS new_key_rows_expect_0,
  (SELECT max(sort_order) FROM labs) AS max_sort_order_all,
  (SELECT max(sort_order) FROM labs WHERE area = 'audio_fundamentals') AS max_sort_order_af;

-- Q6. Glossary names the lab may link (exact, case-insensitive). Returns only the ones that exist.
SELECT g.term
FROM glossary_browse_v g
WHERE lower(g.term) IN (
  'voltage', 'current', 'resistance', 'impedance', 'power', 'ohm''s law', 'alternating current', 'direct current',
  'ac', 'dc', 'short circuit', 'open circuit', 'conductor', 'insulator', 'ground', 'grounding', 'earth',
  'protective earth', 'equipment grounding conductor', 'neutral', 'bonding', 'chassis', 'chassis ground',
  'signal ground', 'ground loop', 'ground lift', 'hum', 'buzz', 'shield', 'shielding', 'balanced line',
  'balanced', 'unbalanced', 'unbalanced line', 'common-mode rejection', 'common-mode rejection ratio', 'cmrr',
  'differential amplifier', 'twisted pair', 'xlr connector', 'pin 1 problem', 'phantom power', 'p48',
  'di box', 'direct box', 'isolation transformer', 'transformer', 'circuit breaker', 'fuse', 'gfci', 'rcd',
  'residual current device', 'ground fault circuit interrupter', 'surge protector', 'power conditioner',
  'power distribution', 'branch circuit', 'extension cord', 'power factor', 'volt-ampere', 'inrush current',
  'voltage drop', 'class i', 'class ii', 'double insulation', 'iec connector', 'nema 5-15', 'rf interference',
  'radio frequency interference', 'electromagnetic interference', 'emi', 'dimmer', 'switch-mode power supply',
  'ripple', 'hiss', 'noise floor', 'crackle', 'mains hum', 'line level', 'mic level', 'instrument level',
  'speaker level', 'speaker cable', 'trs connector (tip-ring-sleeve)', 'ts connector (tip-sleeve)'
)
ORDER BY g.term;

-- Q7. The same list against "also called" names (a term may be reachable by another name).
SELECT g.term, g.also_called
FROM glossary_browse_v g
WHERE g.also_called IS NOT NULL
  AND g.also_called::text ~* '(ground loop|protective earth|phantom power|common.mode|gfci|rcd|ground lift|pin 1|isolation transformer|class ii|double insulat|power factor)'
ORDER BY g.term
LIMIT 100;

ROLLBACK;
