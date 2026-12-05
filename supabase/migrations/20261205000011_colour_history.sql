-- Colour / hair-formula history per client
create table if not exists salon_colour_history (
  id            text primary key,
  tenant_id     text not null references salon_tenants(id),
  client_id     text not null references salon_clients(id),
  appointment_id text references salon_appointments(id),
  staff_id      text references salon_staff(id),
  branch_id     text,
  date          date not null default current_date,
  brand         text not null default '',
  product_name  text default '',
  shade         text not null default '',
  developer     text default '',
  formula_notes text default '',
  processing_time integer,
  result_notes  text default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Indexes for common lookups
create index if not exists idx_colour_history_client
  on salon_colour_history(tenant_id, client_id);
create index if not exists idx_colour_history_date
  on salon_colour_history(tenant_id, date desc);

-- RLS
alter table salon_colour_history enable row level security;
create policy "tenant_isolation" on salon_colour_history
  for all using (tenant_id = current_setting('app.tenant_id', true));
