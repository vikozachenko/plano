-- Custom categories for the day plan and tasks. Idempotent.
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  emoji      text,
  color      text,
  position   int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists categories_user_id_idx on public.categories (user_id);
alter table public.categories enable row level security;
drop policy if exists "own rows" on public.categories;
create policy "own rows" on public.categories
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
