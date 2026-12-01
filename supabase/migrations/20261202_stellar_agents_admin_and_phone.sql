-- Stellar Agents update (2 Dec 2026)
--  1. client_signoffs.whatsapp -> phone (the site no longer uses WhatsApp contact details).
--  2. Admin access moves from one hard-coded personal email to an app_admins table.
--     Row-level security still limits the public (anon) key to INSERT-only on client_signoffs.
-- Run once in the Supabase SQL editor (or `supabase db push`) AFTER the three earlier migrations.

-- 1. Rename the column (safe to re-run).
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'client_signoffs' and column_name = 'whatsapp') then
    alter table public.client_signoffs rename column whatsapp to phone;
  end if;
end $$;

-- 2. Admin list. Only the Supabase service role / SQL editor can edit it; nobody can read it through the API.
create table if not exists public.app_admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on table public.app_admins from anon, authenticated;

-- Seed: the lead address (riyaz@) and the shared support@ mailbox. Change or add rows in the SQL editor to suit.
-- The admin must ALSO exist as a user in Supabase Auth (Authentication -> Users) with the same email.
insert into public.app_admins (email) values ('riyaz@stellaragents.in'), ('support@stellaragents.in') on conflict do nothing;

-- True when the signed-in user's email is in app_admins. SECURITY DEFINER so RLS policies can call it.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.app_admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Replace the old policies that named one personal email.
drop policy if exists "owner can insert site content" on public.site_content;
drop policy if exists "owner can update site content" on public.site_content;
drop policy if exists "owner can delete site content" on public.site_content;
drop policy if exists "owner can read signoffs" on public.client_signoffs;
drop policy if exists "owner can delete signoffs" on public.client_signoffs;

create policy "admin can insert site content" on public.site_content for insert to authenticated with check (public.is_admin());
create policy "admin can update site content" on public.site_content for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin can delete site content" on public.site_content for delete to authenticated using (public.is_admin());
create policy "admin can read signoffs" on public.client_signoffs for select to authenticated using (public.is_admin());
create policy "admin can delete signoffs" on public.client_signoffs for delete to authenticated using (public.is_admin());

-- Table comment kept in sync with the rename.
comment on column public.client_signoffs.phone is 'Client phone number, normalised (+91 added for 10 digits)';
