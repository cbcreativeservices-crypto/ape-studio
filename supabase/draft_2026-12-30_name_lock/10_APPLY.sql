-- DRAFT, NOT APPLIED. The certificate name locks with the first certificate (owner 2026-12-30).
-- To let ONE member correct the name (once): update public.users set registry_name_unlocked = true where id = '<member id>';
do $do$
declare d text; n text;
  a constant text := '  update public.users set registry_name = v_name, updated_at = now() where id = v_user;';
begin
  select pg_get_functiondef('public.set_registry_name(text)'::regprocedure) into strict d;
  if md5(d) <> '39e7c315e0cc28eb5f89db4ee808ace5' then raise exception 'set_registry_name is not the version read on 2026-12-30'; end if;
  if length(d) - length(replace(d, a, '')) <> length(a) then raise exception 'text not found exactly once'; end if;
  alter table public.users add column registry_name_unlocked boolean not null default false;
  n := replace(d, a, $new$  -- Name lock (owner 2026-12-30): the saved name again is fine; a first name is fine; an unlock is used up once.
  if exists (select 1 from public.users u where u.id = v_user and u.registry_name = v_name) then
    return v_name;
  end if;
  if private.registry_name_is_locked(v_user) then
    raise exception using errcode = 'P0001', message = 'registry_name_locked';
  end if;
  update public.users set registry_name = v_name, registry_name_unlocked = false, updated_at = now() where id = v_user;$new$);
  execute $f$
    create function private.registry_name_is_locked(p_user uuid) returns boolean
    language sql stable security definer set search_path to 'public', 'pg_temp' as $b$
      select coalesce(btrim(u.registry_name), '') <> '' and not u.registry_name_unlocked
         and exists (select 1 from public.credential_awards a where a.user_id = u.id and a.revoked_at is null)
        from public.users u where u.id = p_user
    $b$ $f$;
  revoke all on function private.registry_name_is_locked(uuid) from public, anon, authenticated;
  execute $f$
    create function public.my_registry_name_lock() returns text
    language sql stable security definer set search_path to 'public', 'pg_temp' as $b$
      select case when private.registry_name_is_locked(u.id) then 'locked' else 'open' end
        from public.users u where u.auth_id = auth.uid()
    $b$ $f$;
  revoke all on function public.my_registry_name_lock() from public, anon;
  grant execute on function public.my_registry_name_lock() to authenticated;
  execute n;
end $do$;
