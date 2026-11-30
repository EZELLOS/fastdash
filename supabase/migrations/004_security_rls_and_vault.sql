-- ============================================================================
-- FASTFLOW — Security Upgrade: Strict RLS + Encrypted Password Vault
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

-- 1. ENCRYPTED PASSWORD VAULT TABLE (Zero access for anon / unauthenticated)
create table if not exists public.encrypted_vault (
  id text primary key,
  ciphertext text not null,
  iv text not null,
  salt text not null,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.encrypted_vault enable row level security;

-- Revoke all access from anon explicitly
revoke all on public.encrypted_vault from anon;
grant select, insert, update on public.encrypted_vault to authenticated;

drop policy if exists "vault_authenticated_select" on public.encrypted_vault;
create policy "vault_authenticated_select"
  on public.encrypted_vault
  for select
  to authenticated
  using (true);

drop policy if exists "vault_authenticated_insert" on public.encrypted_vault;
create policy "vault_authenticated_insert"
  on public.encrypted_vault
  for insert
  to authenticated
  with check (true);

drop policy if exists "vault_authenticated_update" on public.encrypted_vault;
create policy "vault_authenticated_update"
  on public.encrypted_vault
  for update
  to authenticated
  using (true)
  with check (true);

-- 2. TIGHTEN RLS ON agency_collections
-- Authenticated team members: full access to all collections
-- Anon (Client Portal /portal/:clientId): ONLY public portal collections, NEVER internal secrets
drop policy if exists "fastflow_collections_select" on public.agency_collections;
drop policy if exists "fastflow_collections_insert" on public.agency_collections;
drop policy if exists "fastflow_collections_update" on public.agency_collections;

create policy "fastflow_auth_select"
  on public.agency_collections
  for select
  to authenticated
  using (true);

create policy "fastflow_auth_insert"
  on public.agency_collections
  for insert
  to authenticated
  with check (true);

create policy "fastflow_auth_update"
  on public.agency_collections
  for update
  to authenticated
  using (true)
  with check (true);

-- Client Portal (anon) can ONLY read portal-facing collections
create policy "fastflow_portal_anon_select"
  on public.agency_collections
  for select
  to anon
  using (
    collection_key in (
      'clients',
      'artworks',
      'contentItems',
      'projects',
      'tasks',
      'websites',
      'websiteSheetColumns'
    )
  );

-- Client Portal (anon) can ONLY update review/approval collections when client submits feedback
create policy "fastflow_portal_anon_update"
  on public.agency_collections
  for update
  to anon
  using (
    collection_key in ('artworks', 'tasks', 'contentItems', 'notifications', 'activityLogs')
  )
  with check (
    collection_key in ('artworks', 'tasks', 'contentItems', 'notifications', 'activityLogs')
  );
