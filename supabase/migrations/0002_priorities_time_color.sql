alter table public.day_priorities
  add column if not exists due_time time,
  add column if not exists color text;
