-- Puts set_registry_name back exactly as it was on 2026-12-30 and removes the lock.
do $do$
declare d text; i int; j int;
  a constant text := '  update public.users set registry_name = v_name, updated_at = now() where id = v_user;';
  e constant text := 'registry_name_unlocked = false, updated_at = now() where id = v_user;';
begin
  select pg_get_functiondef('public.set_registry_name(text)'::regprocedure) into strict d;
  i := strpos(d, '  -- Name lock (owner 2026-12-30)'); j := strpos(d, e);
  if i = 0 or j = 0 then raise exception 'the lock is not in this version'; end if;
  d := substr(d, 1, i - 1) || a || substr(d, j + length(e));
  if md5(d) <> '39e7c315e0cc28eb5f89db4ee808ace5' then raise exception 'undo would not restore the original'; end if;
  execute d;
  drop function public.my_registry_name_lock();
  drop function private.registry_name_is_locked(uuid);
  alter table public.users drop column registry_name_unlocked;
end $do$;
