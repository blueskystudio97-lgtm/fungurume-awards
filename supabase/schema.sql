-- =====================================================================
-- FUNGURUME AWARDS — Schéma Supabase complet et sécurisé
-- À exécuter une seule fois dans l'éditeur SQL de Supabase.
-- =====================================================================

-- 1. TABLES -----------------------------------------------------------
create table categories (
  id uuid default gen_random_uuid() primary key,
  name text not null unique,
  slug text not null unique,
  display_order int default 0,
  created_at timestamptz default now()
);

create table nominees (
  id uuid default gen_random_uuid() primary key,
  code text not null unique,
  full_name text not null,
  category_id uuid references categories(id) on delete cascade,
  bio text,
  photo_url text,
  votes_count bigint default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table vote_transactions (
  id uuid default gen_random_uuid() primary key,
  nominee_id uuid references nominees(id) on delete cascade,
  voter_phone text not null,
  voter_ip text,
  voter_user_id uuid references auth.users(id) on delete set null,
  operator text not null,                    -- M-Pesa, Airtel Money, Orange Money, Gratuit
  votes_purchased int not null check (votes_purchased > 0),
  amount_cdf numeric default 0,
  payment_reference text unique,
  status text default 'pending' check (status in ('pending','completed','failed')),
  created_at timestamptz default now()
);

create table gala_tickets (
  id uuid default gen_random_uuid() primary key,
  ticket_code text not null unique,
  qr_secret text not null unique,
  buyer_name text not null,
  buyer_phone text not null,
  tier text not null check (tier in ('STANDARD','VIP','CORPORATE')),
  seats_count int default 1,
  amount_usd numeric not null,
  payment_reference text unique,
  payment_status text default 'pending' check (payment_status in ('pending','paid','failed')),
  is_checked_in boolean default false,
  checked_in_at timestamptz,
  created_at timestamptz default now()
);

-- Journal des recherches de billet perdu (limite les essais)
create table ticket_lookups (
  id uuid default gen_random_uuid() primary key,
  ip text not null,
  created_at timestamptz default now()
);

-- Équipe : 'admin' = tableau de bord complet, 'scanner' = agents d'entrée
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin','scanner'))
);

-- 2. FONCTIONS D'AUTORISATION -----------------------------------------
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid() and role = 'admin');
$$;

create or replace function is_staff() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- 3. FONCTIONS MÉTIER (appelées uniquement par les Edge Functions) ----
create or replace function create_pending_vote(
  p_nominee_id uuid, p_voter_phone text, p_operator text, p_votes int,
  p_amount_cdf numeric, p_reference text, p_ip text, p_user_id uuid default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into vote_transactions (nominee_id, voter_phone, voter_ip, voter_user_id, operator, votes_purchased, amount_cdf, payment_reference, status)
  values (p_nominee_id, p_voter_phone, p_ip, p_user_id, p_operator, p_votes, p_amount_cdf, p_reference, 'pending');
end; $$;

create or replace function finalize_webhook_vote(p_reference text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_tx record;
begin
  select * into v_tx from vote_transactions where payment_reference = p_reference for update;
  if not found or v_tx.status = 'completed' then return false; end if;
  update vote_transactions set status = 'completed' where id = v_tx.id;
  update nominees set votes_count = votes_count + v_tx.votes_purchased where id = v_tx.nominee_id;
  return true;
end; $$;

create or replace function create_pending_ticket(
  p_ticket_code text, p_qr_secret text, p_name text, p_phone text,
  p_tier text, p_seats int, p_amount_usd numeric, p_reference text
) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into gala_tickets (ticket_code, qr_secret, buyer_name, buyer_phone, tier, seats_count, amount_usd, payment_reference, payment_status)
  values (p_ticket_code, p_qr_secret, p_name, p_phone, p_tier, p_seats, p_amount_usd, p_reference, 'pending');
end; $$;

create or replace function finalize_ticket(p_reference text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update gala_tickets set payment_status = 'paid'
  where payment_reference = p_reference and payment_status = 'pending';
  return found;
end; $$;

-- Retrouver SON billet grâce au secret (UUID impossible à deviner)
create or replace function get_ticket_by_secret(p_secret text) returns json
language plpgsql security definer set search_path = public as $$
declare t record;
begin
  select * into t from gala_tickets where qr_secret = p_secret;
  if not found then return null; end if;
  return json_build_object(
    'ticket_code', t.ticket_code, 'qr_secret', t.qr_secret, 'buyer_name', t.buyer_name,
    'buyer_phone', t.buyer_phone, 'tier', t.tier, 'seats_count', t.seats_count,
    'amount_usd', t.amount_usd, 'payment_status', t.payment_status);
end; $$;

-- Scanner d'entrée : réservé au personnel connecté
create or replace function scan_gala_ticket(p_qr_secret text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ticket record;
begin
  if not is_staff() then raise exception 'Accès refusé'; end if;

  select * into v_ticket from gala_tickets where qr_secret = p_qr_secret for update;
  if not found then
    return json_build_object('valid', false, 'reason', 'BILLET INCONNU OU FALSIFIÉ');
  end if;
  if v_ticket.payment_status <> 'paid' then
    return json_build_object('valid', false, 'reason', 'BILLET NON PAYÉ');
  end if;
  if v_ticket.is_checked_in then
    return json_build_object('valid', false,
      'reason', 'DÉJÀ SCANNÉ À ' || to_char(v_ticket.checked_in_at at time zone 'Africa/Lubumbashi', 'HH24:MI'),
      'holder', v_ticket.buyer_name, 'tier', v_ticket.tier);
  end if;

  update gala_tickets set is_checked_in = true, checked_in_at = now() where id = v_ticket.id;
  return json_build_object('valid', true, 'ticket_code', v_ticket.ticket_code,
    'holder', v_ticket.buyer_name, 'tier', v_ticket.tier, 'seats', v_ticket.seats_count);
end; $$;

-- 4. DROITS D'EXÉCUTION (essentiel : le public ne doit pas créditer de voix) --
revoke all on function create_pending_vote(uuid,text,text,int,numeric,text,text,uuid) from public, anon, authenticated;
revoke all on function finalize_webhook_vote(text) from public, anon, authenticated;
revoke all on function create_pending_ticket(text,text,text,text,text,int,numeric,text) from public, anon, authenticated;
revoke all on function finalize_ticket(text) from public, anon, authenticated;
revoke all on function get_ticket_by_secret(text) from public;
revoke all on function scan_gala_ticket(text) from public, anon;

grant execute on function create_pending_vote(uuid,text,text,int,numeric,text,text,uuid) to service_role;
grant execute on function finalize_webhook_vote(text) to service_role;
grant execute on function create_pending_ticket(text,text,text,text,text,int,numeric,text) to service_role;
grant execute on function finalize_ticket(text) to service_role;
grant execute on function get_ticket_by_secret(text) to anon, authenticated;
grant execute on function scan_gala_ticket(text) to authenticated;

-- 5. SÉCURITÉ RLS ------------------------------------------------------
alter table categories        enable row level security;
alter table nominees          enable row level security;
alter table vote_transactions enable row level security;
alter table gala_tickets      enable row level security;
alter table admins            enable row level security;
alter table ticket_lookups    enable row level security;

create policy "Lecture publique categories" on categories for select using (true);
create policy "Lecture publique nominees"   on nominees   for select using (is_active = true or is_admin());
create policy "Admin categories" on categories for all to authenticated using (is_admin()) with check (is_admin());
create policy "Admin nominees"   on nominees   for all to authenticated using (is_admin()) with check (is_admin());
create policy "Admin lecture transactions" on vote_transactions for select to authenticated using (is_admin());
create policy "Admin billets" on gala_tickets for all to authenticated using (is_admin()) with check (is_admin());
-- Aucune politique sur gala_tickets pour le public : l'accès se fait uniquement par les fonctions ci-dessus.
-- Aucune politique sur admins : géré uniquement depuis l'éditeur SQL.

-- 6. TEMPS RÉEL --------------------------------------------------------
alter publication supabase_realtime add table nominees;

-- 7. STORAGE PHOTOS ----------------------------------------------------
insert into storage.buckets (id, name, public) values ('nominees-photos','nominees-photos', true)
on conflict (id) do nothing;

create policy "Photos visibles publiquement" on storage.objects for select using (bucket_id = 'nominees-photos');
create policy "Upload photo par Admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'nominees-photos' and is_admin());

-- 8. CRÉER VOTRE PREMIER ADMIN ----------------------------------------
-- a) Supabase > Authentication > Users > Add user (email + mot de passe)
-- b) Laissez les inscriptions ACTIVÉES (les votants créent leur compte). Un compte ne donne aucun droit admin tant qu'il n'est pas dans la table admins.
-- c) Puis exécutez (en remplaçant l'email) :
-- insert into admins (user_id, role) select id, 'admin' from auth.users where email = 'admin@fungurumeawards.cd';
-- Pour un agent d'entrée : même chose avec role = 'scanner'.
