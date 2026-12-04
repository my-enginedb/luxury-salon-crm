-- 20261204000010_salon_rls_lockdown.sql
--
-- Purpose
--   Close direct PostgREST access to every salon_* table and RPC for the
--   anon / authenticated roles. The salon app has no end-user Supabase auth:
--   all DB access goes through Next.js route handlers using the service-role
--   client (src/lib/supabase.ts), which bypasses RLS. So the correct policy set
--   today is "RLS on, zero policies, no grants" = deny-all for API keys.
--
-- PRE-REQUISITE (do NOT apply before this is true)
--   SUPABASE_SERVICE_ROLE_KEY is set on Vercel project luxury-salon-crm and a
--   production deployment that picked it up is live. Otherwise getSupabase()
--   falls back to the anon key and every API route returns empty / errors.
--
-- Idempotent: safe to re-run.

begin;

-- 1. RLS on + revoke table privileges from API roles for all salon_* tables
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as tbl
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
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

-- 2. Sequences backing salon_* tables (if any)
do $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as seq
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'S'
      and c.relname like 'salon\_%' escape '\'
  loop
    execute format('revoke all on sequence %s from anon, authenticated', r.seq);
    execute format('grant usage, select, update on sequence %s to service_role', r.seq);
  end loop;
end
$$;

-- 3. salon_* RPCs are SECURITY INVOKER and take p_tenant as a free parameter:
--    callable by anon today -> cross-tenant reads. Restrict to service_role.
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as fn
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname like 'salon\_%' escape '\'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.fn);
    execute format('grant execute on function %s to service_role', r.fn);
  end loop;
end
$$;

-- 4. Future salon_* tables: the existing `ensure_rls` event trigger
--    (public.rls_auto_enable) already turns RLS on for new public tables.
--    This companion trigger strips the default anon/authenticated grants so
--    new salon_* tables are deny-all for API keys from creation.
create or replace function public.salon_enforce_lockdown_on_create()
returns event_trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  obj record;
begin
  for obj in
    select * from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE', 'CREATE TABLE AS')
      and object_type in ('table', 'partitioned table')
      and schema_name = 'public'
  loop
    if obj.object_identity like 'public.salon\_%' escape '\' then
      begin
        execute format('alter table if exists %s enable row level security', obj.object_identity);
        execute format('revoke all on table %s from anon, authenticated', obj.object_identity);
        raise log 'salon_enforce_lockdown_on_create: locked %', obj.object_identity;
      exception when others then
        raise log 'salon_enforce_lockdown_on_create: failed on % (%)', obj.object_identity, sqlerrm;
      end;
    end if;
  end loop;
end
$$;

revoke all on function public.salon_enforce_lockdown_on_create() from public, anon, authenticated;

drop event trigger if exists salon_lockdown_on_create;
create event trigger salon_lockdown_on_create
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS')
  execute function public.salon_enforce_lockdown_on_create();

-- 5. Missing tenant_id indexes (tenant_id not a leading index column today)
create index if not exists salon_appointment_services_tenant_idx   on public.salon_appointment_services   (tenant_id);
create index if not exists salon_attendance_tenant_idx             on public.salon_attendance             (tenant_id);
create index if not exists salon_client_product_history_tenant_idx on public.salon_client_product_history (tenant_id);
create index if not exists salon_debtors_tenant_idx                on public.salon_debtors                (tenant_id);
create index if not exists salon_invoice_appointments_tenant_idx   on public.salon_invoice_appointments   (tenant_id);
create index if not exists salon_invoice_corrections_tenant_idx    on public.salon_invoice_corrections    (tenant_id);
create index if not exists salon_invoice_items_tenant_idx          on public.salon_invoice_items          (tenant_id);
create index if not exists salon_leave_requests_tenant_idx         on public.salon_leave_requests         (tenant_id);
create index if not exists salon_product_service_map_tenant_idx    on public.salon_product_service_map    (tenant_id);
create index if not exists salon_staff_weekly_off_tenant_idx       on public.salon_staff_weekly_off       (tenant_id);
create index if not exists salon_stock_movements_tenant_idx        on public.salon_stock_movements        (tenant_id);
create index if not exists salon_suppliers_tenant_idx              on public.salon_suppliers              (tenant_id);

-- 6. Post-condition guard: abort the whole migration if anything is still open
do $$
declare
  v_open int;
  v_anon int;
begin
  select count(*) into v_open
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p')
    and c.relname like 'salon\_%' escape '\'
    and not c.relrowsecurity;

  select count(*) into v_anon
  from information_schema.role_table_grants g
  where g.table_schema = 'public'
    and g.table_name like 'salon\_%' escape '\'
    and g.grantee in ('anon', 'authenticated');

  if v_open > 0 or v_anon > 0 then
    raise exception 'salon lockdown incomplete: % tables without RLS, % anon/authenticated grants', v_open, v_anon;
  end if;
end
$$;

commit;
