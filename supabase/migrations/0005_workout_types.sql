-- Own workout categories (with emoji) and saved exercise presets per category. Idempotent.
create table if not exists public.workout_types (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  emoji      text,
  color      text,
  position   int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.workout_presets (   -- exercises saved for a category (built-in key or workout_types.id)
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type       text not null,
  name       text not null,
  position   int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists workout_types_user_id_idx   on public.workout_types (user_id);
create index if not exists workout_presets_user_id_idx on public.workout_presets (user_id);
do $$
declare t text;
begin
  foreach t in array array['workout_types','workout_presets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;
