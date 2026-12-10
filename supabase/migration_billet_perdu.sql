-- À exécuter UNIQUEMENT si schema.sql a déjà été lancé avant l'ajout du module « Retrouver mon billet ».
create table if not exists ticket_lookups (
  id uuid default gen_random_uuid() primary key,
  ip text not null,
  created_at timestamptz default now()
);
alter table ticket_lookups enable row level security;
