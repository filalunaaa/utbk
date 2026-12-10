alter table public.naro_messages
  add column if not exists reply_to_id uuid,
  add column if not exists reply_to_index smallint,
  add column if not exists reply_to_role text,
  add column if not exists reply_to_content text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'naro_messages_reply_snapshot_check'
      and conrelid = 'public.naro_messages'::regclass
  ) then
    alter table public.naro_messages
      add constraint naro_messages_reply_snapshot_check
      check (
        (
          reply_to_id is null
          and reply_to_index is null
          and reply_to_role is null
          and reply_to_content is null
        )
        or
        (
          reply_to_id is not null
          and reply_to_index between 0 and 24
          and reply_to_role in ('user', 'assistant')
          and reply_to_content is not null
          and char_length(reply_to_content) between 1 and 420
        )
      );
  end if;
end
$$;
