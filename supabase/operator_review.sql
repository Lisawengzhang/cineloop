-- Operator decisions annotate the frozen fixture; they never reassign contact identity.
alter table public.review_queue drop constraint if exists review_queue_status_check;
alter table public.review_queue add constraint review_queue_status_check check (status in ('open','merged','dismissed','merge_proposed'));
alter table public.review_queue add column if not exists reviewed_by uuid;
alter table public.review_queue add column if not exists reviewed_at timestamptz;
grant select(review_id,status),update(status,reviewed_by,reviewed_at) on public.review_queue to authenticated;
create policy cineloop_operator_select on public.review_queue for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='cineloop_operator');
create policy cineloop_operator_update on public.review_queue for update to authenticated using ((auth.jwt()->'app_metadata'->>'role')='cineloop_operator' and status='open') with check ((auth.jwt()->'app_metadata'->>'role')='cineloop_operator' and status in ('merge_proposed','dismissed') and reviewed_by=auth.uid());

