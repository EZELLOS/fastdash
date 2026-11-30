-- ============================================================================
-- FASTFLOW — Real-time Collection Sync Table for Supabase
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

create table if not exists public.agency_collections (
  collection_key text primary key,
  data jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.agency_collections enable row level security;

-- Ensure anon & authenticated roles have table privileges via Data API
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.agency_collections to anon, authenticated;

-- Allow read/write for team members & Client Portal (/portal/:clientId)
-- (When Supabase Auth is enabled later, tighten these policies by role/client_id)
drop policy if exists "fastflow_collections_select" on public.agency_collections;
create policy "fastflow_collections_select"
  on public.agency_collections
  for select
  to anon, authenticated
  using (true);

drop policy if exists "fastflow_collections_insert" on public.agency_collections;
create policy "fastflow_collections_insert"
  on public.agency_collections
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "fastflow_collections_update" on public.agency_collections;
create policy "fastflow_collections_update"
  on public.agency_collections
  for update
  to anon, authenticated
  using (true)
  with check (true);

-- Include table in Supabase Realtime publication so all 8 team members & clients sync live
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'agency_collections'
  ) then
    alter publication supabase_realtime add table public.agency_collections;
  end if;
end $$;
