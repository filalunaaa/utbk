create table if not exists public.naro_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Percakapan baru',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint naro_conversations_title_length check (char_length(title) between 1 and 80),
  constraint naro_conversations_id_user_unique unique (id, user_id)
);

create index if not exists naro_conversations_user_recent_idx
  on public.naro_conversations (user_id, last_message_at desc);

create table if not exists public.naro_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now(),
  constraint naro_messages_content_length check (char_length(content) between 1 and 6000),
  constraint naro_messages_conversation_owner_fkey
    foreign key (conversation_id, user_id)
    references public.naro_conversations (id, user_id)
    on delete cascade
);

create index if not exists naro_messages_conversation_created_idx
  on public.naro_messages (conversation_id, created_at asc);

create table if not exists public.naro_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null default 'preferensi_belajar',
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint naro_memories_category_check check (
    category in ('preferensi_belajar', 'tujuan_belajar', 'materi', 'lainnya')
  ),
  constraint naro_memories_content_length check (char_length(content) between 1 and 400)
);

create index if not exists naro_memories_user_created_idx
  on public.naro_memories (user_id, created_at desc);

alter table public.naro_conversations enable row level security;
alter table public.naro_messages enable row level security;
alter table public.naro_memories enable row level security;

drop policy if exists "naro_conversations_select_own" on public.naro_conversations;
create policy "naro_conversations_select_own"
  on public.naro_conversations for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "naro_conversations_insert_own" on public.naro_conversations;
create policy "naro_conversations_insert_own"
  on public.naro_conversations for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "naro_conversations_update_own" on public.naro_conversations;
create policy "naro_conversations_update_own"
  on public.naro_conversations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "naro_conversations_delete_own" on public.naro_conversations;
create policy "naro_conversations_delete_own"
  on public.naro_conversations for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "naro_messages_select_own" on public.naro_messages;
create policy "naro_messages_select_own"
  on public.naro_messages for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "naro_messages_insert_own" on public.naro_messages;
create policy "naro_messages_insert_own"
  on public.naro_messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.naro_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "naro_memories_select_own" on public.naro_memories;
create policy "naro_memories_select_own"
  on public.naro_memories for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "naro_memories_insert_own" on public.naro_memories;
create policy "naro_memories_insert_own"
  on public.naro_memories for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "naro_memories_update_own" on public.naro_memories;
create policy "naro_memories_update_own"
  on public.naro_memories for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "naro_memories_delete_own" on public.naro_memories;
create policy "naro_memories_delete_own"
  on public.naro_memories for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all privileges on table public.naro_conversations, public.naro_messages, public.naro_memories from anon;
grant select, insert, update, delete on public.naro_conversations to authenticated;
grant select, insert on public.naro_messages to authenticated;
grant select, insert, update, delete on public.naro_memories to authenticated;
