-- Run once in your Supabase project's SQL Editor. Safe to run again.
-- These tables are accessed ONLY by the Touchline server, never directly by browsers.
create table if not exists public.touchline_state (
 name text primary key,
 value jsonb not null,
 revision bigint not null default 0
);
create table if not exists public.touchline_accounts (
 subject uuid primary key references auth.users(id) on delete cascade,
 value jsonb not null
);
create table if not exists public.touchline_sessions (
 token_hash text primary key,
 subject uuid not null references public.touchline_accounts(subject) on delete cascade,
 expires_at timestamptz not null
);
create index if not exists touchline_sessions_expiry on public.touchline_sessions(expires_at);
alter table public.touchline_state enable row level security;
alter table public.touchline_accounts enable row level security;
alter table public.touchline_sessions enable row level security;
revoke all on public.touchline_state, public.touchline_accounts, public.touchline_sessions from anon, authenticated;
grant all on public.touchline_state, public.touchline_accounts, public.touchline_sessions to service_role;
-- No public policies: the server checks profile ownership and workspace permissions.
