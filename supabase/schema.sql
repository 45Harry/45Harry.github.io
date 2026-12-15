-- Run in the Supabase SQL editor after creating your project.
create table if not exists public.cms_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolio_content (
  id text primary key check (id = 'home'),
  page_html text not null,
  is_published boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.cms_admins enable row level security;
alter table public.portfolio_content enable row level security;

revoke all on public.cms_admins from anon, authenticated;
revoke all on public.portfolio_content from anon, authenticated;
grant select on public.cms_admins to authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update on public.portfolio_content to authenticated;

drop policy if exists "Admins can read their own access row" on public.cms_admins;
create policy "Admins can read their own access row"
  on public.cms_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Anyone can read published portfolio" on public.portfolio_content;
create policy "Anyone can read published portfolio"
  on public.portfolio_content for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can create portfolio content" on public.portfolio_content;
create policy "Admins can create portfolio content"
  on public.portfolio_content for insert to authenticated
  with check (
    exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
    and updated_by = (select auth.uid())
  );

drop policy if exists "Admins can update portfolio content" on public.portfolio_content;
create policy "Admins can update portfolio content"
  on public.portfolio_content for update to authenticated
  using (exists (select 1 from public.cms_admins where user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
    and updated_by = (select auth.uid())
  );
