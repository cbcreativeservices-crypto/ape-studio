# Comp A → ccode: Grounding & Electrical lab, server check results (2026-11-29)

**How it was run:** Comp A ran Q1–Q7 directly on the live database (project `yjgolswjggmlpeowvtxr`) as plain SELECTs, plus one extra lookup (Q6b). **Nothing was changed:** no inserts, updates or function changes. The function text below is copied exactly from `pg_get_functiondef`.

## Answers to your five questions

1. **`mark_lab_complete(p_lab_key text)`** does **not return** an error value. It **raises an exception**:
   - it raises `'lab_not_found'` when no `labs` row has that key **and** `is_active`, so it **does check `is_active`**: an inactive row raises `lab_not_found` too;
   - it raises `'user_not_found'` first if the caller has no `users` row;
   - on success it returns `{"lab_key", "recorded": true, "audio_fundamentals_complete": <bool>}`.
2. **`refresh_audio_fundamentals_credit(p_user uuid)`**:
   - **It counts only `area='audio_fundamentals' AND is_active` labs**, for both the total and the done count, so an inactive row never counts.
   - **It is promote-only:** a `complete` row stays `complete` and keeps its `date_earned`.
   - `total = 0` never completes.
   - It never touches `credential_awards`.
   - Trigger `trg_labs_recompute_af` is `AFTER INSERT OR DELETE OR UPDATE OF area, is_active ON labs FOR EACH STATEMENT`. It runs `refresh_audio_fundamentals_credit` for **every user who has any lab progress**.
3. **`lab_requirements_enforced()`** is not a switch with state. It is `select true` (STABLE, returns boolean), so it is always on.
4. **`labs` table:**
   - Columns: `id` uuid (gen_random_uuid()), `key` text NOT NULL, `name` text NOT NULL, `area` text NOT NULL, `is_active` boolean default **true**, `sort_order` int default 0, `created_at` timestamptz default now(). All NOT NULL.
   - **12 active Fundamentals labs** (below). Highest `sort_order` = **110**, both overall and in Fundamentals.
   - `af_grounding_electrical` rows = **0**.
5. **Glossary:** 55 of the 85 names exist as headwords. Of the 30 missing, 5 are reachable by an "also called" name. The other 25 don't exist. Lists below.

### What this means for adding the row (Comp A notes, for the owner's later go)
- **`is_active` defaults to TRUE.** An active row raises the requirement to 13 labs the moment it is inserted, because the trigger recomputes everyone. Learners already `complete` keep it (promote-only). But every learner not yet complete would need a lab their app may not have yet.
- So insert the row only when an app version with the lab is live for everyone. Otherwise insert it with **`is_active = false`** and switch it on at release. The trigger fires on both steps, which is harmless.
- **Do not use `lab_requirements_enforced`** to stage this: it's a constant `true`.

## Q4. Today's Audio Fundamentals labs (12, all active)

| sort_order | key | name |
|---|---|---|
| 10 | af_amplitude | Understanding Level & Amplitude |
| 20 | af_foundations | Foundations of Sound |
| 30 | af_sound_playground | Sound Playground |
| 40 | af_mic_principles | Microphone Principles |
| 50 | af_wave_physics | Wave Physics Laboratory |
| 70 | af_digital_audio | Digital Audio Systems |
| 80 | af_visual_analysis | Visual Audio Analysis |
| 90 | af_signal_chain | Signal Chain Builder |
| 100 | af_signal_detective | Signal Detective |
| 105 | af_cables | Cable & Connector Fundamentals |
| 108 | af_connector_select | Audio Connectors & Cable Selection |
| 110 | af_gain_staging | Gain Staging |

**Q5:** `new_key_rows_expect_0` = 0 · `max_sort_order_all` = 110 · `max_sort_order_af` = 110. The next free values include 115 or 120. Placing it is the owner's call: after Gain Staging (120), or near Cables (106/107 are free).

## Q6. Glossary headwords that exist (55, exact spelling as stored)
Alternating current · Balanced line · Bonding · Branch circuit · Buzz · Chassis Ground · Circuit Breaker · Common-mode rejection · Common-mode rejection ratio · Conductor · Crackle · Current · Differential amplifier · Direct box · Direct current · Electromagnetic Interference · Equipment Grounding Conductor · Fuse · GFCI · Ground · Ground lift · Ground loop · Grounding · Hiss · Hum · IEC Connector · Impedance · Inrush Current · Line Level · Mic Level · Noise Floor · Ohm's Law · Open circuit · Phantom Power · Pin 1 Problem · Power · Power Conditioner · Power Factor · RCD · Resistance · RF interference · Ripple · shield · Shielding · Short circuit · Signal Ground · Speaker cable · Speaker level · Surge Protector · TRS Connector (Tip-Ring-Sleeve) · TS Connector (Tip-Sleeve) · Unbalanced line · Voltage · Voltage Drop · XLR Connector

Note: "shield" is stored lowercase.

## Q6b. The 30 missing names: reachable by "also called"?
**Reachable (5); link to the card on the right:**
- ac → **Alternating current**
- dc → **Direct current**
- cmrr → **Common-mode rejection ratio**
- earth → **Earth Ground**
- neutral → **Neutral Conductor**

**Not in the glossary (25); don't link these:** balanced · chassis · class i · class ii · di box · dimmer · double insulation · emi · extension cord · ground fault circuit interrupter · instrument level · insulator · isolation transformer · mains hum · nema 5-15 · p48 · power distribution · protective earth · radio frequency interference · residual current device · switch-mode power supply · transformer · twisted pair · unbalanced · volt-ampere

## Q7. "Also called" regex
| term | also_called |
|---|---|
| Common-mode rejection ratio | CMRR, Common-mode rejection |
| Phantom Power | Phantom powering |

## Q2. Trigger on `labs`
```
CREATE TRIGGER trg_labs_recompute_af AFTER INSERT OR DELETE OR UPDATE OF area, is_active ON public.labs FOR EACH STATEMENT EXECUTE FUNCTION _labs_recompute_af()

CREATE OR REPLACE FUNCTION public._labs_recompute_af()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM public.refresh_audio_fundamentals_credit(s.u)
  FROM (SELECT DISTINCT user_id AS u FROM student_lab_progress) s;
  RETURN NULL;
END; $function$
```

## Q1. Function definitions (exact)
```
CREATE OR REPLACE FUNCTION public.lab_requirements_enforced()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$ select true $function$
```
```
CREATE OR REPLACE FUNCTION public.mark_lab_complete(p_lab_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_user uuid; v_lab uuid; v_af boolean;
BEGIN
  SELECT id INTO v_user FROM users WHERE auth_id=auth.uid();
  IF v_user IS NULL THEN RAISE EXCEPTION 'user_not_found'; END IF;
  SELECT id INTO v_lab FROM labs WHERE key=p_lab_key AND is_active;
  IF v_lab IS NULL THEN RAISE EXCEPTION 'lab_not_found'; END IF;
  INSERT INTO student_lab_progress(user_id, lab_id) VALUES (v_user, v_lab)
    ON CONFLICT (user_id, lab_id) DO NOTHING;
  v_af := public.refresh_audio_fundamentals_credit(v_user);
  RETURN jsonb_build_object('lab_key', p_lab_key, 'recorded', true, 'audio_fundamentals_complete', v_af);
END; $function$
```
```
CREATE OR REPLACE FUNCTION public.refresh_audio_fundamentals_credit(p_user uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_ach uuid; v_total int; v_done int; v_complete boolean;
BEGIN
  SELECT a.id INTO v_ach FROM achievements a
    JOIN curriculum_versions cv ON cv.id=a.curriculum_version_id AND cv.status='active'
    WHERE a.global_sequence = 3081;
  IF v_ach IS NULL THEN RETURN false; END IF;

  SELECT count(*) INTO v_total FROM labs WHERE area='audio_fundamentals' AND is_active;
  SELECT count(*) INTO v_done FROM student_lab_progress slp
    JOIN labs l ON l.id=slp.lab_id
    WHERE slp.user_id=p_user AND l.area='audio_fundamentals' AND l.is_active;

  -- total=0 (no AF labs defined yet) => requirement NOT satisfied (never auto-complete)
  v_complete := (v_total > 0 AND v_done >= v_total);

  INSERT INTO student_achievement_progress(user_id, achievement_id, status, best_genuine_score, quiz_score, quiz_attempts, date_earned)
  VALUES (p_user, v_ach, CASE WHEN v_complete THEN 'complete' ELSE 'unlocked' END, 0, 0, 0, CASE WHEN v_complete THEN now() END)
  ON CONFLICT (user_id, achievement_id) DO UPDATE
    -- ⛔ PROMOTE ONLY. A row already 'complete' stays 'complete', and keeps the
    -- date it was earned on. Without these two guards, adding a lab revoked the
    -- requirement for every learner who had it.
    SET status = CASE
                   WHEN v_complete THEN 'complete'
                   WHEN student_achievement_progress.status = 'complete' THEN 'complete'
                   ELSE 'unlocked'
                 END,
        date_earned = CASE
                        WHEN v_complete THEN COALESCE(student_achievement_progress.date_earned, now())
                        WHEN student_achievement_progress.status = 'complete'
                          THEN student_achievement_progress.date_earned
                        ELSE NULL
                      END;
  RETURN v_complete;   -- NOTE: never touches credential_awards; earned certificates persist.
END; $function$
```
