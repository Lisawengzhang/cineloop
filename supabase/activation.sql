-- Server-only audience and quality queries for the synthetic academic dataset.
grant select, insert on public.segment to service_role;
grant usage, select on sequence public.segment_segment_id_seq to service_role;
grant select on public.v_contact_metrics, public.v_contactable_email, public.consent_event to service_role;
create or replace function public.cineloop_audience(p_type text, p_channel text default '', p_min_orders integer default 0, p_min_spend numeric default 0)
returns table(contact_id bigint,email text,name text,assignment text)
language sql stable security invoker set search_path = public as $$
select c.contact_id,c.email_norm,c.name,
case when mod(c.contact_id,5)=0 then 'Control' else 'Treatment' end
from public.v_contactable_email c join public.v_contact_metrics m using(contact_id)
where c.email_norm ~ '^[^@[:space:]]+@[^@[:space:]]+\.test$'
and exists (select 1 from public.consent_event e where e.contact_id=c.contact_id and e.channel='email' order by e.event_date desc,(e.status='withdrawn') desc limit 1)
and (select e.status from public.consent_event e where e.contact_id=c.contact_id and e.channel='email' order by e.event_date desc,(e.status='withdrawn') desc limit 1)='granted'
and (p_channel='' or coalesce(c.signup_channel,'Unknown')=p_channel)
and m.valid_purchases>=p_min_orders and m.net_spend_eur>=p_min_spend
and (p_type='prospect' and m.valid_purchases=0 and m.votes>0 or p_type='second' and m.valid_purchases=1 and date '2026-12-08'-m.first_purchase between 30 and 36 or p_type='all')
order by c.contact_id;
$$;
revoke all on function public.cineloop_audience(text,text,integer,numeric) from public,anon,authenticated;
grant execute on function public.cineloop_audience(text,text,integer,numeric) to service_role;
create or replace function public.cineloop_quality()
returns jsonb language sql stable security invoker set search_path=public as $$
select jsonb_build_object(
'active',count(*),'usable_email',count(*) filter(where c.email_norm is not null),
'consent',count(*) filter(where c.consent_email),
'merged',(select count(*) from public.contact where merged_into is not null),
'created',(select count(*) from public.contact),
'linked_rows',(select count(*) from public.contact_source_link),
'unresolved',(select count(*) from public.contact_source_link where match_method in ('q_shared_email','q_ambiguous_phone','p5_unique')),
'stale',count(*) filter(where m.last_activity is null or m.last_activity < date '2026-12-08'-730),
'unreachable',count(*) filter(where c.email_norm is null or not c.consent_email)
) from public.contact c join public.v_contact_metrics m using(contact_id) where c.merged_into is null;
$$;
revoke all on function public.cineloop_quality() from public,anon,authenticated;
grant execute on function public.cineloop_quality() to service_role;
