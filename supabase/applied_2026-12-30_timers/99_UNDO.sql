-- Quiz, list quiz and Final Exam time: 10 -> 15 minutes per attempt (owner 2026-12-30). UNDO.
-- One DO block = one transaction: any surprise raises and nothing changes.
do $do$
declare d text; n text; o oid;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='build_attempt_payload';
  n := d;
  if (length(n) - length(replace(n, '''time_limit_seconds'', 900', ''))) <> length('''time_limit_seconds'', 900') then raise exception 'build_attempt_payload: text not found exactly once'; end if;
  n := replace(n, '''time_limit_seconds'', 900', '''time_limit_seconds'', 600');
  if md5(n) <> 'd09142c6f0ea7926e2417333a37ed067' then raise exception 'build_attempt_payload: undo would not restore the original'; end if;
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='build_final_exam_payload';
  n := d;
  if (length(n) - length(replace(n, '''time_limit_seconds'', 900', ''))) <> length('''time_limit_seconds'', 900') then raise exception 'build_final_exam_payload: text not found exactly once'; end if;
  n := replace(n, '''time_limit_seconds'', 900', '''time_limit_seconds'', 600');
  if md5(n) <> '2be70ba1165226ec2371598f3b6aeaff' then raise exception 'build_final_exam_payload: undo would not restore the original'; end if;
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='submit_quiz';
  n := d;
  if (length(n) - length(replace(n, '902 seconds', ''))) <> length('902 seconds') then raise exception 'submit_quiz: text not found exactly once'; end if;
  n := replace(n, '902 seconds', '602 seconds');
  if md5(n) <> '30b63080b020d169e982697470365e2a' then raise exception 'submit_quiz: undo would not restore the original'; end if;
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='submit_final_exam';
  n := d;
  if (length(n) - length(replace(n, '902 seconds', ''))) <> length('902 seconds') then raise exception 'submit_final_exam: text not found exactly once'; end if;
  n := replace(n, '902 seconds', '602 seconds');
  if md5(n) <> 'fbf1545800d07c0849f5bca98fea12ec' then raise exception 'submit_final_exam: undo would not restore the original'; end if;
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='start_custom_list_quiz';
  n := d;
  if (length(n) - length(replace(n, '900 s for 30 questions = 30 s per question', ''))) <> length('900 s for 30 questions = 30 s per question') then raise exception 'start_custom_list_quiz: text not found exactly once'; end if;
  n := replace(n, '900 s for 30 questions = 30 s per question', '600 s for 30 questions = 20 s per question');
  if (length(n) - length(replace(n, 'time_limit_seconds = 30 * v_n', ''))) <> length('time_limit_seconds = 30 * v_n') then raise exception 'start_custom_list_quiz: text not found exactly once'; end if;
  n := replace(n, 'time_limit_seconds = 30 * v_n', 'time_limit_seconds = 20 * v_n');
  if md5(n) <> '288b5f04c10d752de4a6109beffbe00b' then raise exception 'start_custom_list_quiz: undo would not restore the original'; end if;
  execute n;
end $do$;
