create table if not exists public.quality_monthly_snapshot (month date primary key, observed_at timestamptz not null default now(), reference_date date not null default date '2026-12-08', metrics jsonb not null);
alter table public.quality_monthly_snapshot enable row level security;
revoke all on public.quality_monthly_snapshot from public,anon,authenticated;
grant select,insert on public.quality_monthly_snapshot to service_role;
grant delete on public.segment to service_role;
insert into public.quality_monthly_snapshot(month,metrics) values (date_trunc('month',current_date)::date,public.cineloop_quality()::jsonb) on conflict(month) do nothing;
