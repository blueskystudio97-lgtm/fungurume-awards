-- À exécuter UNIQUEMENT si vous avez déjà lancé schema.sql avant l'ajout des comptes votants.
alter table vote_transactions add column if not exists voter_user_id uuid references auth.users(id) on delete set null;

drop function if exists create_pending_vote(uuid,text,text,int,numeric,text,text);

create or replace function create_pending_vote(
  p_nominee_id uuid, p_voter_phone text, p_operator text, p_votes int,
  p_amount_cdf numeric, p_reference text, p_ip text, p_user_id uuid default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  insert into vote_transactions (nominee_id, voter_phone, voter_ip, voter_user_id, operator, votes_purchased, amount_cdf, payment_reference, status)
  values (p_nominee_id, p_voter_phone, p_ip, p_user_id, p_operator, p_votes, p_amount_cdf, p_reference, 'pending');
end; $$;

revoke all on function create_pending_vote(uuid,text,text,int,numeric,text,text,uuid) from public, anon, authenticated;
grant execute on function create_pending_vote(uuid,text,text,int,numeric,text,text,uuid) to service_role;
