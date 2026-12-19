-- =====================================================================
-- Personal Planner: database schema for Supabase (Postgres)
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Every table has user_id and Row Level Security: you only see your own data.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 0. Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. Profile and settings
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null default '',
  locale        text not null default 'uk' check (locale in ('uk','en')),
  theme         text not null default 'light' check (theme in ('light','dark','auto')),
  accent_color  text not null default '#7C5CFF',
  week_starts_on smallint not null default 1 check (week_starts_on in (0,1)), -- 1 = Monday
  avatar_url    text,
  timezone      text not null default 'Europe/Kyiv',
  notify_tasks          boolean not null default true,   -- notifications about tasks
  notify_morning_checkin boolean not null default true,
  notify_daily_summary  boolean not null default true,
  yearly_book_goal      int not null default 36,
  weekly_learning_goal_hours numeric not null default 10,
  daily_workout_goal_min int not null default 40,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- profile is created automatically on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. HOME / DAY: daily check-in, hourly plan, top priorities
-- ---------------------------------------------------------------------
create table public.day_entries (          -- one row per day: check-in
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date          date not null,
  bedtime       time,                       -- when you went to bed
  wake_time     time,
  sleep_hours   numeric(4,2),
  sleep_quality smallint check (sleep_quality between 0 and 100),
  mood          smallint check (mood between 0 and 100),
  energy        smallint check (energy between 0 and 100),
  wellbeing     smallint check (wellbeing between 0 and 100),   -- "how do you feel"
  day_rating    smallint check (day_rating between 0 and 100),
  gratitude     text,
  note          text,                       -- diary entry
  photo_url     text,                       -- photo of the day
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, date)
);

create table public.day_blocks (           -- plan for the day by hours
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date        date not null,
  start_time  time not null,
  end_time    time,
  title       text not null,
  color       text,
  category    text,
  done        boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.day_blocks (user_id, date);

create table public.day_priorities (       -- "super important" tasks of the day
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date      date not null,
  title     text not null,
  done      boolean not null default false,
  position  int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.day_priorities (user_id, date);

create table public.weekly_reviews (       -- Sunday review
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_start  date not null,
  wins        text,
  lessons     text,
  next_focus  text,
  rating      smallint check (rating between 0 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ---------------------------------------------------------------------
-- 3. PLANS / NOTES: free-form pages and your own plans
-- ---------------------------------------------------------------------
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null default '',
  emoji       text,
  content     jsonb not null default '{}'::jsonb,   -- rich text (editor JSON)
  cover_url   text,
  kind        text not null default 'note' check (kind in ('note','plan','journal')),
  tags        text[] not null default '{}',
  pinned      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- generic links: attach to any entity (project, goal, book, learning topic...)
create table public.links (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entity_type  text not null,       -- 'project' | 'goal' | 'book' | 'topic' | 'bucket' | 'note' ...
  entity_id    uuid,                -- null = standalone bookmark
  title        text not null default '',
  url          text not null,
  description  text,
  tags         text[] not null default '{}',
  created_at   timestamptz not null default now()
);
create index on public.links (user_id, entity_type, entity_id);

-- ---------------------------------------------------------------------
-- 4. HABITS and ROUTINES
-- ---------------------------------------------------------------------
create table public.habits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title         text not null,
  description   text,
  emoji         text,
  image_url     text,                              -- picture for the habit
  color         text,
  schedule_days smallint[] not null default '{1,2,3,4,5,6,7}', -- 1=Mon ... 7=Sun
  time_of_day   time,                              -- optional reminder time
  target_value  numeric,                           -- e.g. 30 (min), null = just done/not done
  unit          text,                              -- 'min', 'pages', 'glasses'
  start_date    date not null default current_date,
  archived      boolean not null default false,
  position      int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.habit_logs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id  uuid not null references public.habits(id) on delete cascade,
  date      date not null,
  done      boolean not null default true,
  value     numeric,
  note      text,
  unique (habit_id, date)
);
create index on public.habit_logs (user_id, date);

create table public.routines (            -- morning / evening / custom
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null,
  kind        text not null default 'custom' check (kind in ('morning','evening','custom')),
  emoji       text,
  image_url   text,
  schedule_days smallint[] not null default '{1,2,3,4,5,6,7}',
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create table public.routine_steps (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  routine_id  uuid not null references public.routines(id) on delete cascade,
  habit_id    uuid references public.habits(id) on delete set null,  -- "linked to a habit"
  title       text not null,
  step_time   time,
  duration_min int,
  position    int not null default 0
);

create table public.routine_logs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  step_id   uuid not null references public.routine_steps(id) on delete cascade,
  date      date not null,
  done      boolean not null default true,
  unique (step_id, date)
);

-- ---------------------------------------------------------------------
-- 5. PROJECTS
-- ---------------------------------------------------------------------
create table public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title        text not null,
  description  text,
  emoji        text,
  cover_url    text,
  color        text,
  category     text,
  status       text not null default 'active'
               check (status in ('idea','active','paused','done','archived')),
  start_date   date,
  deadline     date,
  position     int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.project_tasks (       -- progress % = done tasks / all tasks
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  title       text not null,
  done        boolean not null default false,
  due_date    date,
  position    int not null default 0,
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. GOALS, BALANCE WHEEL, VISION BOARD
-- ---------------------------------------------------------------------
create table public.life_areas (          -- sectors of the balance wheel
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name      text not null,
  emoji     text,
  color     text,
  position  int not null default 0
);

create table public.goals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  area_id      uuid references public.life_areas(id) on delete set null,
  year         int not null default extract(year from current_date)::int,
  title        text not null,
  description  text,
  image_url    text,
  status       text not null default 'active'
               check (status in ('planned','active','paused','done','dropped')),
  priority     smallint not null default 2 check (priority between 1 and 3),
  target_value numeric,                   -- optional measurable goal
  current_value numeric not null default 0,
  unit         text,
  target_date  date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  completed_at timestamptz
);

create table public.goal_milestones (      -- sub-steps; progress can be % of done
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id   uuid not null references public.goals(id) on delete cascade,
  title     text not null,
  done      boolean not null default false,
  due_date  date,
  position  int not null default 0
);

create table public.wheel_snapshots (      -- a wheel "measurement" at a date
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  taken_on  date not null default current_date,
  note      text
);

create table public.wheel_scores (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  snapshot_id uuid not null references public.wheel_snapshots(id) on delete cascade,
  area_id     uuid not null references public.life_areas(id) on delete cascade,
  score       smallint not null check (score between 1 and 10),
  unique (snapshot_id, area_id)
);

create table public.vision_boards (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  year      int not null default extract(year from current_date)::int,
  title     text not null default 'Vision board',
  background text,
  created_at timestamptz not null default now()
);

create table public.vision_items (         -- free-form items on the board
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  board_id  uuid not null references public.vision_boards(id) on delete cascade,
  type      text not null default 'image' check (type in ('image','text','sticker')),
  image_url text,
  text      text,
  style     jsonb not null default '{}'::jsonb,     -- font, color, etc.
  x         numeric not null default 0,
  y         numeric not null default 0,
  width     numeric not null default 200,
  height    numeric not null default 200,
  rotation  numeric not null default 0,
  z_index   int not null default 0
);

-- ---------------------------------------------------------------------
-- 7. BUCKET LIST, WISH LIST, IDEAS
-- ---------------------------------------------------------------------
create table public.bucket_categories (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name      text not null,
  emoji     text,
  color     text,
  position  int not null default 0
);

create table public.bucket_items (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id  uuid references public.bucket_categories(id) on delete set null,
  kind         text not null default 'bucket' check (kind in ('bucket','wish')),
  title        text not null,
  description  text,
  image_url    text,
  status       text not null default 'wanted'
               check (status in ('wanted','dream','planned','saving','buy_now','in_progress','done')),
  priority     smallint not null default 2 check (priority between 1 and 3),
  price        numeric,                    -- for wishes
  currency     text default 'UAH',
  url          text,                       -- link to the product / place
  target_date  date,
  done_at      date,
  tags         text[] not null default '{}',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.ideas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null,
  body        text,
  image_url   text,
  tags        text[] not null default '{}',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. CHALLENGES
-- ---------------------------------------------------------------------
create table public.challenges (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title         text not null,
  description   text,
  emoji         text,
  image_url     text,
  start_date    date not null default current_date,
  duration_days int not null default 30,
  target_value  numeric,                  -- e.g. 100 push-ups a day
  unit          text,
  status        text not null default 'active'
                check (status in ('planned','active','done','failed')),
  created_at    timestamptz not null default now()
);

create table public.challenge_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  challenge_id  uuid not null references public.challenges(id) on delete cascade,
  date          date not null,
  done          boolean not null default true,
  value         numeric,
  note          text,
  unique (challenge_id, date)
);

-- ---------------------------------------------------------------------
-- 9. WORKOUTS
-- ---------------------------------------------------------------------
create table public.workouts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date          date not null default current_date,
  type          text not null,            -- 'run', 'gym', 'yoga', 'walk'...
  title         text,
  duration_min  int,
  calories      int,
  distance_km   numeric(6,2),
  avg_heart_rate int,
  status        text not null default 'done' check (status in ('planned','done')),
  intensity     smallint check (intensity between 1 and 5),
  feeling       smallint check (feeling between 1 and 5),
  note          text,
  image_url     text,
  created_at    timestamptz not null default now()
);
create index on public.workouts (user_id, date);

create table public.workout_exercises (    -- optional detail: sets x reps x weight
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  workout_id  uuid not null references public.workouts(id) on delete cascade,
  name        text not null,
  duration_min int,
  done        boolean not null default true,
  sets        int,
  reps        int,
  weight_kg   numeric(6,2),
  position    int not null default 0
);

-- ---------------------------------------------------------------------
-- 10. LIBRARY
-- ---------------------------------------------------------------------
create table public.books (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title         text not null,
  author        text,
  cover_url     text,
  status        text not null default 'want'
                check (status in ('want','reading','finished','dropped')),
  format        text default 'paper' check (format in ('paper','ebook','audio')),
  rating        numeric(2,1) check (rating between 0 and 5),
  pages         int,
  current_page  int not null default 0,
  started_on    date,
  target_finish_on date,                   -- "Goal: 22 Dec"
  finished_on   date,
  genre         text,
  spine_color   text,                      -- colour of the spine on the shelf
  summary       text,                      -- short description of the book
  tags          text[] not null default '{}',
  review        text,                      -- short description / review
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.reading_logs (         -- "how I read": pages per day
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  book_id   uuid not null references public.books(id) on delete cascade,
  date      date not null default current_date,
  pages     int,
  minutes   int,
  note      text
);

-- ---------------------------------------------------------------------
-- 11. LEARNING
-- ---------------------------------------------------------------------
create table public.learning_topics (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null,              -- "Design", "English"...
  description text,
  emoji       text,
  cover_url   text,
  color       text,
  status      text not null default 'learning'
              check (status in ('planned','learning','paused','done')),
  goal_hours  numeric,
  progress    smallint not null default 0 check (progress between 0 and 100),
  created_at  timestamptz not null default now()
);

create table public.learning_sessions (    -- activity feed / hours
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id    uuid not null references public.learning_topics(id) on delete cascade,
  date        date not null default current_date,
  minutes     int not null,
  what        text,                        -- what was studied
  category    text check (category in ('course','practice','book','video','other')),
  note        text
);
create index on public.learning_sessions (user_id, date);

create table public.learning_resources (   -- courses, links, books, videos
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id    uuid not null references public.learning_topics(id) on delete cascade,
  type        text not null default 'link'
              check (type in ('link','course','book','video','article')),
  title       text not null,
  url         text,
  status      text not null default 'todo' check (status in ('todo','doing','done')),
  progress    smallint not null default 0 check (progress between 0 and 100),
  note        text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 12. YEAR CALENDAR (+ future Google sync)
-- ---------------------------------------------------------------------
create table public.events (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title            text not null,
  description      text,
  start_at         timestamptz not null,
  end_at           timestamptz,
  all_day          boolean not null default false,
  category         text not null default 'event'
                   check (category in ('event','deadline','personal')),  -- habits are drawn from habit_logs
  color            text,
  location         text,
  source           text not null default 'local' check (source in ('local','google')),
  google_event_id  text,                  -- for synchronization
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (user_id, google_event_id)
);
create index on public.events (user_id, start_at);

-- ---------------------------------------------------------------------
-- 12b. TASKS (general task list), FOCUS TIMER, QUOTES
-- ---------------------------------------------------------------------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null,
  notes       text,
  status      text not null default 'todo' check (status in ('todo','doing','done')),
  priority    smallint not null default 2 check (priority between 1 and 3),
  category    text,                                  -- Work, Study, Personal, Health
  due_date    date,
  due_time    time,
  project_id  uuid references public.projects(id) on delete set null,
  goal_id     uuid references public.goals(id) on delete set null,
  tags        text[] not null default '{}',
  position    int not null default 0,
  done_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.tasks (user_id, status, due_date);

create table public.focus_sessions (       -- Pomodoro timer (25:00 in the header)
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  started_at    timestamptz not null default now(),
  duration_min  int not null,
  kind          text not null default 'focus' check (kind in ('focus','break')),
  completed     boolean not null default true,
  task_id       uuid references public.tasks(id) on delete set null,
  project_id    uuid references public.projects(id) on delete set null,
  topic_id      uuid references public.learning_topics(id) on delete set null,
  note          text
);
create index on public.focus_sessions (user_id, started_at);

create table public.quotes (               -- your own quotes of the day
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text        text not null,
  author      text,
  image_url   text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 13. Auto-update updated_at
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','day_entries','day_blocks','weekly_reviews','notes','habits',
    'projects','goals','bucket_items','books','events','tasks'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 14. Row Level Security: each user sees only their own rows
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array[
    'day_entries','day_blocks','day_priorities','weekly_reviews','notes','links',
    'habits','habit_logs','routines','routine_steps','routine_logs',
    'projects','project_tasks',
    'life_areas','goals','goal_milestones','wheel_snapshots','wheel_scores',
    'vision_boards','vision_items',
    'bucket_categories','bucket_items','ideas',
    'challenges','challenge_logs',
    'workouts','workout_exercises',
    'books','reading_logs',
    'learning_topics','learning_sessions','learning_resources',
    'events','tasks','focus_sessions','quotes'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I
         for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 15. Storage for pictures (covers, vision board, photos)
-- Files are stored as: <user_id>/<anything>.jpg
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('images', 'images', false)
on conflict (id) do nothing;

create policy "own images read" on storage.objects
  for select using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own images insert" on storage.objects
  for insert with check (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own images update" on storage.objects
  for update using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own images delete" on storage.objects
  for delete using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
