-- Salon RLS lockdown
--
-- Before: 21 public.salon_* tables had RLS disabled and full CRUD granted to
-- `anon`, so anyone holding the public anon key could read, change or delete
-- every salon client, invoice, staff record and appointment. Three views were
-- SECURITY DEFINER and bypassed RLS entirely.
--
-- After: the app reaches the database only through server-side route handlers
-- using the service-role key (which bypasses RLS). `anon` and `authenticated`
-- get no table, view or function access to the salon module.
--
-- Idempotent: safe to re-run. Rollback is at the bottom of this file.

begin;

-- 1. Tables: enable RLS and remove direct grants for the API roles.
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as tbl
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relname like 'salon\_%' escape '\'
  loop
    execute format('alter table %s enable row level security', r.tbl);
    execute format('revoke all on table %s from anon, authenticated', r.tbl);
    execute format('grant all on table %s to service_role', r.tbl);
  end loop;
end
$$;

-- 2. Views: evaluate with the caller's permissions, not the owner's.
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as vw
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'v'
      and c.relname like 'salon\_%' escape '\'
  loop
    execute format('alter view %s set (security_invoker = true)', r.vw);
    execute format('revoke all on table %s from anon, authenticated', r.vw);
    execute format('grant select on table %s to service_role', r.vw);
  end loop;
end
$$;

-- 3. Sequences backing salon tables: no direct access for the API roles.
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as seq
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'S'
      and c.relname like 'salon\_%' escape '\'
  loop
    execute format('revoke all on sequence %s from anon, authenticated', r.seq);
    execute format('grant usage, select on sequence %s to service_role', r.seq);
  end loop;
end
$$;

-- 4. RPC functions: service-role only, with a pinned search_path.
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as fn
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname like 'salon\_%' escape '\'
      and p.prokind = 'f'
  loop
    execute format('alter function %s set search_path = public, pg_temp', r.fn);
    execute format('revoke all on function %s from public, anon, authenticated', r.fn);
    execute format('grant execute on function %s to service_role', r.fn);
  end loop;
end
$$;

-- 5. Guard: fail the migration if anything in the salon module is still open.
do $$
declare
  open_tables text;
  open_views text;
  open_fns text;
begin
  select string_agg(c.relname, ', ')
    into open_tables
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and c.relname like 'salon\_%' escape '\'
    and (not c.relrowsecurity
         or has_table_privilege('anon', c.oid, 'SELECT')
         or has_table_privilege('anon', c.oid, 'INSERT')
         or has_table_privilege('anon', c.oid, 'UPDATE')
         or has_table_privilege('anon', c.oid, 'DELETE'));

  select string_agg(c.relname, ', ')
    into open_views
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'v'
    and c.relname like 'salon\_%' escape '\'
    and (has_table_privilege('anon', c.oid, 'SELECT')
         or not coalesce('security_invoker=true' = any (c.reloptions), false));

  select string_agg(p.proname, ', ')
    into open_fns
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname like 'salon\_%' escape '\'
    and has_function_privilege('anon', p.oid, 'EXECUTE');

  if open_tables is not null or open_views is not null or open_fns is not null then
    raise exception 'salon lockdown incomplete. tables: % | views: % | functions: %',
      coalesce(open_tables, '-'), coalesce(open_views, '-'), coalesce(open_fns, '-');
  end if;
end
$$;

commit;

-- Rollback (restores the previous, insecure state; use only to unblock an outage):
-- do $$ declare r record; begin
--   for r in select c.oid::regclass t from pg_class c join pg_namespace n on n.oid=c.relnamespace
--            where n.nspname='public' and c.relkind in ('r','p') and c.relname like 'salon\_%' escape '\'
--   loop execute format('grant all on table %s to anon, authenticated', r.t); end loop;
--   for r in select c.oid::regclass v from pg_class c join pg_namespace n on n.oid=c.relnamespace
--            where n.nspname='public' and c.relkind='v' and c.relname like 'salon\_%' escape '\'
--   loop execute format('alter view %s reset (security_invoker)', r.v);
--        execute format('grant select on table %s to anon, authenticated', r.v); end loop;
--   for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--            where n.nspname='public' and p.proname like 'salon\_%' escape '\' and p.prokind='f'
--   loop execute format('grant execute on function %s to anon, authenticated', r.f); end loop;
-- end $$;
-- RLS stays enabled on rollback: with the grants restored and RLS on, anon still
-- reads nothing, which is the point. Re-disable RLS per table only if truly needed.
