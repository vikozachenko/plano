-- Review fixes (Supabase Postgres best practices). Idempotent: safe to run more than once.

-- 1. RLS: evaluate auth.uid() once per query instead of per row; limit policies to signed-in users.
alter policy "own profile" on public.profiles
  to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array[
    'day_entries','day_blocks','day_priorities','weekly_reviews','notes','links',
    'habits','habit_logs','routines','routine_steps','routine_logs',
    'projects','project_tasks','life_areas','goals','goal_milestones',
    'wheel_snapshots','wheel_scores','vision_boards','vision_items',
    'bucket_categories','bucket_items','ideas','challenges','challenge_logs',
    'workouts','workout_exercises','books','reading_logs',
    'learning_topics','learning_sessions','learning_resources',
    'events','tasks','focus_sessions','quotes'
  ] loop
    execute format('alter policy "own rows" on public.%I to authenticated
                      using (user_id = (select auth.uid()))
                      with check (user_id = (select auth.uid()))', t);
    -- every RLS filter is on user_id, so each table needs an index on it
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_id_idx', t);
  end loop;
end $$;

-- 2. Storage policies: same per-query auth.uid() caching, signed-in users only.
alter policy "own images read"   on storage.objects to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "own images insert" on storage.objects to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "own images update" on storage.objects to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
alter policy "own images delete" on storage.objects to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. Foreign-key columns used in joins and cascades.
create index if not exists routine_steps_routine_idx  on public.routine_steps (routine_id);
create index if not exists routine_steps_habit_idx    on public.routine_steps (habit_id);
create index if not exists project_tasks_project_idx  on public.project_tasks (project_id);
create index if not exists goals_area_idx             on public.goals (area_id);
create index if not exists goal_milestones_goal_idx   on public.goal_milestones (goal_id);
create index if not exists wheel_scores_area_idx      on public.wheel_scores (area_id);
create index if not exists vision_items_board_idx     on public.vision_items (board_id);
create index if not exists bucket_items_category_idx  on public.bucket_items (category_id);
create index if not exists workout_exercises_wk_idx   on public.workout_exercises (workout_id);
create index if not exists reading_logs_book_idx      on public.reading_logs (book_id);
create index if not exists learning_sessions_topic_idx  on public.learning_sessions (topic_id);
create index if not exists learning_resources_topic_idx on public.learning_resources (topic_id);
create index if not exists tasks_project_idx          on public.tasks (project_id);
create index if not exists tasks_goal_idx             on public.tasks (goal_id);
create index if not exists focus_sessions_task_idx    on public.focus_sessions (task_id);
create index if not exists focus_sessions_project_idx on public.focus_sessions (project_id);
create index if not exists focus_sessions_topic_idx   on public.focus_sessions (topic_id);

-- 4. The sign-up trigger function must not be callable through the public API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
