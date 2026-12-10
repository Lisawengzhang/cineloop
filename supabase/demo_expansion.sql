-- Separate, repeatable audience simulation; the academic identity fixture is unchanged.
create table if not exists public.demo_engagement_profile (
  profile_id bigint primary key,
  profile jsonb not null
);
alter table public.demo_engagement_profile enable row level security;
revoke all on public.demo_engagement_profile from anon,authenticated,public;
grant select on public.demo_engagement_profile to service_role;
insert into public.demo_engagement_profile(profile_id,profile)
select 20000+n, jsonb_build_object(
'id',20000+n,
'name', (array['Lucía','Mateo','Clara','Daniel','Nora','Hugo','Emma','Lucas','Inés','Álvaro','Irene','Marcos'])[1+(n%12)]||' '||(array['Rivas','Vega','Cruz','Molina','Rey','Santos','Navarro','Lara','Soto','Gil','Ruiz','Pardo'])[1+((n/12)%12)]||' · D'||n,
'email','demo-'||n||'@example.test',
'city',(array['Madrid','Barcelona','Valencia','Seville','Bilbao','Málaga'])[1+(n%6)],
'genres',to_jsonb(array[(array['Musical','Independent','Sci-fi','Romance','Comedy','Drama','Classic','Animation','Action','Adventure'])[1+(n%10)],(array['Musical','Independent','Sci-fi','Romance','Comedy','Drama','Classic','Animation','Action','Adventure']) [1+((n+3)%10)]]),
'barrier',(array['Lack of time','Ticket prices','Limited film selection','Distance','Preference for home viewing'])[1+(n%5)],
'consent',n%7 not in (0,1),
'watch', jsonb_build_array(n%25,(n+7)%25),
'diary',case when n%4=0 then '[]'::jsonb else jsonb_build_array(jsonb_build_object('film',n%25,'location',case when n%3=0 then 'At home' else 'At this cinema' end,'rating',3+n%3,'date',(date '2026-12-08'-(n%90))::text,'review',(array['Loved the atmosphere and performances.','A memorable story on the big screen.','Strong visuals and an engaging soundtrack.','Enjoyed the film with friends.'])[1+n%4])) end,
'votes',case when n%5=0 then '[]'::jsonb else jsonb_build_array((array[0,2,5,6,10,22,23,24])[1+n%8],(array[0,2,5,6,10,22,23,24])[1+(n+3)%8]) end,
'points',n%800,
'bookings',case when n%4=0 then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_object('film',(n+j)%25,'price',9*(1+(n+j)%3),'seats',1+(n+j)%3)), '[]'::jsonb) from generate_series(1,case when n%9=0 then 12 else 1+n%4 end) j) end,
'notifications','[]'::jsonb
)
from generate_series(1,480) n on conflict(profile_id) do nothing;
-- Isolate saved segment definitions by a browser-generated capability, checked server-side.
alter table public.segment add column if not exists browser_scope text;
create index if not exists segment_browser_scope_idx on public.segment(browser_scope);
-- Preserve raw source spelling, repair display name only.
update public.contact set name='Unnamed prospect' where name is null or name ~ '^\s*[+()0-9 -]{7,}\s*$';
update public.contact set signup_channel='Unknown' where nullif(trim(signup_channel),'') is null;
update public.contact_source_link set match_score=case match_method when 'p1_email' then 1 when 'p2_phone' then .9 when 'p3_phone_diff_email' then .7 else null end where match_score is null;
