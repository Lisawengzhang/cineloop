-- CineLoop · esquema v1 (Supabase / PostgreSQL)
-- Ejecuta este fichero entero en el SQL Editor. Es repetible: usa "if not exists" / "create or replace".
-- Principio: las tablas source_* guardan TODO tal como llegó (texto); lo limpio vive en contact, interaction y consent_event.

-- =====================================================================
-- 1. FUENTES ORIGINALES (nunca se corrigen; todo en texto)
-- =====================================================================
create table if not exists source_club (
  member_id text primary key,
  full_name text, email text, mobile text, signup_channel text, city text,
  consent_status text, consent_date text, signed_up_on text
);
create table if not exists source_bookings (
  booking_id text primary key,
  customer_name text, email text, booked_at text, cinema text, city text,
  tickets text, amount_eur text, status text
);
create table if not exists source_votes (
  vote_id text primary key,
  mobile text, movie text, preferred_cinema text, city text, voted_at text
);

-- =====================================================================
-- 2. LA PERSONA (golden record). contact_id lo genera el CRM y no cambia nunca.
-- =====================================================================
create table if not exists contact (
  contact_id bigserial primary key,
  email_norm text unique,                 -- atributo de búsqueda, NO la clave. Null si no hay email utilizable o está en disputa
  phone_norm text,                        -- formato +34XXXXXXXXX
  name text,                              -- nombre para mostrar (el primero que llegó)
  name_norm text,                         -- solo para comparar
  city text,
  lifecycle_stage text not null default 'prospect'
    check (lifecycle_stage in ('prospect','customer','repeat','lapsed')),   -- DERIVADO: lo calcula refresh_lifecycle()
  consent_email boolean not null default false,                              -- DERIVADO: lo calcula refresh_consent()
  consent_source text,
  consent_date date,
  signup_channel text,                    -- canal de alta (del club); no se mezcla con el canal de una compra
  merged_into bigint references contact(contact_id),
  created_at timestamptz not null default now(),
  check (merged_into is null or merged_into <> contact_id)
);
create index if not exists contact_phone_idx on contact(phone_norm);
create index if not exists contact_active_idx on contact(contact_id) where merged_into is null;

-- =====================================================================
-- 3. LA TABLA DE VÍNCULOS: por qué esta fila de origen es esta persona
-- =====================================================================
create table if not exists contact_source_link (
  link_id bigserial primary key,
  contact_id bigint not null references contact(contact_id),   -- contacto vigente (si hubo fusión, el superviviente)
  via_contact_id bigint references contact(contact_id),         -- contacto absorbido por el que pasó la fila (solo pasada 3); permite deshacer
  source_name text not null check (source_name in ('club','bookings','votes')),
  source_row_id text not null,
  match_method text not null check (match_method in
    ('p1_email','p2_phone','p3_phone_diff_email','p5_unique','q_shared_email','q_ambiguous_phone')),
  match_score numeric,
  created_at timestamptz not null default now(),
  unique (source_name, source_row_id)                            -- una fila de origen, como máximo un contacto; da la idempotencia
);
create index if not exists link_contact_idx on contact_source_link(contact_id);

-- =====================================================================
-- 4. LO QUE PASÓ
-- =====================================================================
create table if not exists interaction (
  interaction_id bigserial primary key,
  contact_id bigint not null references contact(contact_id),
  source_name text not null check (source_name in ('club','bookings','votes')),
  source_row_id text not null,
  occurred_at date not null,
  type text not null check (type in ('club_signup','booking','vote')),
  status text,                            -- reservas: confirmed / cancelled / refunded
  tickets int,
  amount_eur numeric,
  channel text,                           -- club_signup: canal de alta. booking: canal de ESA compra (hoy no existe en los datos)
  cinema text,
  movie text,
  unique (source_name, source_row_id)
);
create index if not exists interaction_contact_idx on interaction(contact_id, occurred_at);

create table if not exists consent_event (
  consent_id bigserial primary key,
  contact_id bigint not null references contact(contact_id),
  source_name text not null,
  source_row_id text not null,
  channel text not null default 'email',
  status text not null check (status in ('granted','withdrawn')),
  event_date date not null,               -- solo se guardan eventos con fecha válida
  unique (source_name, source_row_id)
);

-- =====================================================================
-- 5. COLA DE REVISIÓN (nada de esto se fusiona solo)
-- =====================================================================
create table if not exists review_queue (
  review_id bigserial primary key,
  reason text not null check (reason in ('shared_email','ambiguous_phone','shared_phone_incompatible_names','name_city_only')),
  item_key text not null,                 -- email, móvil, fila o nombre|ciudad que originó el caso
  contact_ids bigint[] not null default '{}',
  source_rows text[] not null default '{}',
  status text not null default 'open' check (status in ('open','merged','dismissed')),
  created_at timestamptz not null default now(),
  unique (reason, item_key)
);

-- =====================================================================
-- 6. SEGMENTOS: se guarda la definición, no las filas
-- =====================================================================
create table if not exists segment (
  segment_id bigserial primary key,
  name text not null,
  criteria jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- 7. DERIVADOS (se recalculan, nunca se teclean)
-- =====================================================================
-- Permiso vigente: el último evento válido manda; a igualdad de fecha gana "withdrawn".
create or replace function refresh_consent() returns void language plpgsql as $$
begin
  update contact set consent_email = false, consent_source = null, consent_date = null where merged_into is null;
  update contact c
     set consent_email = (l.status = 'granted'), consent_source = l.source_name, consent_date = l.event_date
    from (select distinct on (contact_id) contact_id, status, source_name, event_date
            from consent_event
           order by contact_id, event_date desc, (status = 'withdrawn') desc) l
   where c.contact_id = l.contact_id and c.merged_into is null;
end $$;

-- Ciclo de vida respecto a una fecha de referencia (compra válida = status confirmed).
-- prospect: 0 compras · lapsed: última compra hace más de 270 días · repeat: 2 o más · customer: 1
create or replace function refresh_lifecycle(p_as_of date) returns void language plpgsql as $$
begin
  update contact c
     set lifecycle_stage = case
           when coalesce(x.n, 0) = 0 then 'prospect'
           when p_as_of - x.last_p > 270 then 'lapsed'
           when x.n >= 2 then 'repeat'
           else 'customer' end
    from (select k.contact_id, m.n, m.last_p
            from contact k
            left join (select contact_id, count(*) n, max(occurred_at) last_p
                         from interaction where type = 'booking' and status = 'confirmed'
                        group by contact_id) m using (contact_id)) x
   where c.contact_id = x.contact_id and c.merged_into is null;
end $$;

-- Métricas por persona (recencia, frecuencia, gasto). Gasto neto = solo reservas confirmadas.
create or replace view v_contact_metrics as
select c.contact_id,
       count(*) filter (where i.type = 'booking' and i.status = 'confirmed')                  as valid_purchases,
       coalesce(sum(i.tickets) filter (where i.type = 'booking' and i.status = 'confirmed'), 0) as tickets,
       coalesce(sum(i.amount_eur) filter (where i.type = 'booking' and i.status = 'confirmed'), 0) as net_spend_eur,
       min(i.occurred_at) filter (where i.type = 'booking' and i.status = 'confirmed')        as first_purchase,
       max(i.occurred_at) filter (where i.type = 'booking' and i.status = 'confirmed')        as last_purchase,
       count(*) filter (where i.type = 'vote')                                               as votes,
       max(i.occurred_at)                                                                    as last_activity
  from contact c
  left join interaction i on i.contact_id = c.contact_id
 where c.merged_into is null
 group by c.contact_id;

-- =====================================================================
-- 8. CONSENTIMIENTO EN EL FONDO DE CADA AUDIENCIA
-- Todo recuento, listado y CSV de una audiencia por email debe salir de esta vista. No hay forma de saltársela desde la interfaz.
-- =====================================================================
create or replace view v_contactable_email as
select * from contact
 where merged_into is null and email_norm is not null and consent_email = true;

-- =====================================================================
-- 9. SEGURIDAD: RLS activada y SIN políticas => la clave anon no lee nada.
-- La app lee siempre desde el servidor con la service_role key.
-- =====================================================================
alter table source_club enable row level security;
alter table source_bookings enable row level security;
alter table source_votes enable row level security;
alter table contact enable row level security;
alter table contact_source_link enable row level security;
alter table interaction enable row level security;
alter table consent_event enable row level security;
alter table review_queue enable row level security;
alter table segment enable row level security;

-- Las vistas y funciones internas solo se consultan desde el servidor.
revoke all on v_contact_metrics, v_contactable_email from public, anon, authenticated;
revoke execute on function refresh_consent(), refresh_lifecycle(date) from public, anon, authenticated;
