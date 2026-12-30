-- Quiz, list quiz and Final Exam time: 10 -> 15 minutes per attempt (owner 2026-12-30).
-- One DO block = one transaction: any surprise raises and nothing changes.
do $do$
declare d text; n text; o oid;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='build_attempt_payload';
  if md5(d) <> 'd09142c6f0ea7926e2417333a37ed067' then raise exception 'build_attempt_payload is not the version read on 2026-12-30'; end if;
  n := d;
  if (length(n) - length(replace(n, '''time_limit_seconds'', 600', ''))) <> length('''time_limit_seconds'', 600') then raise exception 'build_attempt_payload: text not found exactly once'; end if;
  n := replace(n, '''time_limit_seconds'', 600', '''time_limit_seconds'', 900');
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='build_final_exam_payload';
  if md5(d) <> '2be70ba1165226ec2371598f3b6aeaff' then raise exception 'build_final_exam_payload is not the version read on 2026-12-30'; end if;
  n := d;
  if (length(n) - length(replace(n, '''time_limit_seconds'', 600', ''))) <> length('''time_limit_seconds'', 600') then raise exception 'build_final_exam_payload: text not found exactly once'; end if;
  n := replace(n, '''time_limit_seconds'', 600', '''time_limit_seconds'', 900');
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='submit_quiz';
  if md5(d) <> '30b63080b020d169e982697470365e2a' then raise exception 'submit_quiz is not the version read on 2026-12-30'; end if;
  n := d;
  if (length(n) - length(replace(n, '602 seconds', ''))) <> length('602 seconds') then raise exception 'submit_quiz: text not found exactly once'; end if;
  n := replace(n, '602 seconds', '902 seconds');
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='submit_final_exam';
  if md5(d) <> 'fbf1545800d07c0849f5bca98fea12ec' then raise exception 'submit_final_exam is not the version read on 2026-12-30'; end if;
  n := d;
  if (length(n) - length(replace(n, '602 seconds', ''))) <> length('602 seconds') then raise exception 'submit_final_exam: text not found exactly once'; end if;
  n := replace(n, '602 seconds', '902 seconds');
  execute n;
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname='start_custom_list_quiz';
  if md5(d) <> '288b5f04c10d752de4a6109beffbe00b' then raise exception 'start_custom_list_quiz is not the version read on 2026-12-30'; end if;
  n := d;
  if (length(n) - length(replace(n, '600 s for 30 questions = 20 s per question', ''))) <> length('600 s for 30 questions = 20 s per question') then raise exception 'start_custom_list_quiz: text not found exactly once'; end if;
  n := replace(n, '600 s for 30 questions = 20 s per question', '900 s for 30 questions = 30 s per question');
  if (length(n) - length(replace(n, 'time_limit_seconds = 20 * v_n', ''))) <> length('time_limit_seconds = 20 * v_n') then raise exception 'start_custom_list_quiz: text not found exactly once'; end if;
  n := replace(n, 'time_limit_seconds = 20 * v_n', 'time_limit_seconds = 30 * v_n');
  execute n;
end $do$;
