-- "Скарбничка": saved links (YouTube, Spotify, TikTok, Instagram ...) with embeds. Idempotent.
create table if not exists public.media_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url        text not null,
  platform   text,
  kind       text not null default 'link' check (kind in ('video','audio','social','link')),
  title      text,
  author     text,
  thumb      text,
  collection text,
  note       text,
  favorite   boolean not null default false,
  seen       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists media_items_user_id_idx on public.media_items (user_id, created_at desc);
alter table public.media_items enable row level security;
drop policy if exists "own rows" on public.media_items;
create policy "own rows" on public.media_items
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
