-- Rich chat messages: exact timestamps, owner-only edit/delete, and reply references.
alter table public.clan_messages
    add column if not exists reply_to_id bigint,
    add column if not exists edited_at timestamptz,
    add column if not exists edit_count integer not null default 0,
    add column if not exists deleted_at timestamptz;

alter table public.global_chat_messages
    add column if not exists reply_to_id bigint,
    add column if not exists edited_at timestamptz,
    add column if not exists edit_count integer not null default 0,
    add column if not exists deleted_at timestamptz;

do $$
begin
    if not exists (select 1 from pg_catalog.pg_constraint where conname = 'clan_messages_reply_to_id_fkey' and conrelid = 'public.clan_messages'::regclass) then
        alter table public.clan_messages
            add constraint clan_messages_reply_to_id_fkey
            foreign key (reply_to_id) references public.clan_messages(id) on delete set null;
    end if;
    if not exists (select 1 from pg_catalog.pg_constraint where conname = 'global_chat_messages_reply_to_id_fkey' and conrelid = 'public.global_chat_messages'::regclass) then
        alter table public.global_chat_messages
            add constraint global_chat_messages_reply_to_id_fkey
            foreign key (reply_to_id) references public.global_chat_messages(id) on delete set null;
    end if;
    if not exists (select 1 from pg_catalog.pg_constraint where conname = 'clan_messages_edit_count_nonnegative' and conrelid = 'public.clan_messages'::regclass) then
        alter table public.clan_messages
            add constraint clan_messages_edit_count_nonnegative check (edit_count >= 0);
    end if;
    if not exists (select 1 from pg_catalog.pg_constraint where conname = 'global_chat_messages_edit_count_nonnegative' and conrelid = 'public.global_chat_messages'::regclass) then
        alter table public.global_chat_messages
            add constraint global_chat_messages_edit_count_nonnegative check (edit_count >= 0);
    end if;
end;
$$;

create index if not exists clan_messages_reply_to_idx
    on public.clan_messages (reply_to_id) where reply_to_id is not null;
create index if not exists global_chat_messages_reply_to_idx
    on public.global_chat_messages (reply_to_id) where reply_to_id is not null;

revoke insert on table public.clan_messages from public, anon, authenticated;
grant insert (clan_id, user_id, message, reply_to_id) on table public.clan_messages to authenticated;

revoke insert on table public.global_chat_messages from public, anon, authenticated;
grant insert (user_id, message, reply_to_id) on table public.global_chat_messages to authenticated;

create or replace function public.mb_prepare_clan_chat_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
    if v_uid is null or new.user_id is distinct from v_uid then
        raise exception 'clan_chat_auth_required';
    end if;
    new.message := btrim(coalesce(new.message, ''));
    if new.message = '' then raise exception 'clan_chat_empty'; end if;
    if char_length(new.message) > 500 then raise exception 'clan_chat_too_long'; end if;
    if new.reply_to_id is not null and not exists (
        select 1 from public.clan_messages as parent
        where parent.id = new.reply_to_id
          and parent.clan_id = new.clan_id
          and parent.deleted_at is null
    ) then raise exception 'clan_chat_reply_invalid'; end if;
    new.created_at := pg_catalog.clock_timestamp();
    new.edited_at := null;
    new.edit_count := 0;
    new.deleted_at := null;
    return new;
end;
$$;

revoke all on function public.mb_prepare_clan_chat_message() from public, anon, authenticated;
drop trigger if exists clan_chat_prepare_before_insert on public.clan_messages;
create trigger clan_chat_prepare_before_insert
before insert on public.clan_messages
for each row execute function public.mb_prepare_clan_chat_message();

create or replace function public.mb_prepare_global_chat_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_sender_name text;
    v_avatar_name text;
    v_recent_count integer;
begin
    if v_uid is null or new.user_id is distinct from v_uid then
        raise exception 'global_chat_auth_required';
    end if;
    new.message := btrim(coalesce(new.message, ''));
    if new.message = '' then raise exception 'global_chat_empty'; end if;
    if char_length(new.message) > 300 then raise exception 'global_chat_too_long'; end if;
    if new.reply_to_id is not null and not exists (
        select 1 from public.global_chat_messages as parent
        where parent.id = new.reply_to_id and parent.deleted_at is null
    ) then raise exception 'global_chat_reply_invalid'; end if;

    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));
    select p.display_name, p.avatar_name into v_sender_name, v_avatar_name
      from public.profiles as p where p.id = v_uid;
    if not found then raise exception 'profile_not_found'; end if;

    select count(*)::integer into v_recent_count
      from public.global_chat_messages as m
     where m.user_id = v_uid
       and m.created_at > pg_catalog.clock_timestamp() - interval '10 seconds';
    if v_recent_count >= 5 then raise exception 'global_chat_rate_limited'; end if;

    new.sender_name := coalesce(nullif(btrim(v_sender_name), ''), 'Игрок');
    new.avatar_name := coalesce(nullif(btrim(v_avatar_name), ''), 'Дио');
    new.created_at := pg_catalog.clock_timestamp();
    new.edited_at := null;
    new.edit_count := 0;
    new.deleted_at := null;
    return new;
end;
$$;

revoke all on function public.mb_prepare_global_chat_message() from public, anon, authenticated;

create or replace function public.mb_send_global_chat_reply(p_message text, p_reply_to_id bigint)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_message text := btrim(coalesce(p_message, ''));
    v_row record;
begin
    if v_uid is null then raise exception 'global_chat_auth_required'; end if;
    if v_message = '' then raise exception 'global_chat_empty'; end if;
    if char_length(v_message) > 300 then raise exception 'global_chat_too_long'; end if;
    if p_reply_to_id is null then raise exception 'global_chat_reply_invalid'; end if;
    insert into public.global_chat_messages (user_id, message, reply_to_id)
    values (v_uid, v_message, p_reply_to_id)
    returning id, user_id, sender_name, avatar_name, message, created_at, reply_to_id into v_row;
    return pg_catalog.jsonb_build_object(
        'id', v_row.id, 'user_id', v_row.user_id, 'sender_name', v_row.sender_name,
        'avatar_name', v_row.avatar_name, 'message', v_row.message,
        'created_at', v_row.created_at, 'reply_to_id', v_row.reply_to_id
    );
end;
$$;

create or replace function public.mb_edit_clan_chat_message(p_message_id bigint, p_message text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_message text := btrim(coalesce(p_message, ''));
    v_row record;
begin
    if v_uid is null then raise exception 'clan_chat_auth_required'; end if;
    if v_message = '' then raise exception 'clan_chat_empty'; end if;
    if char_length(v_message) > 500 then raise exception 'clan_chat_too_long'; end if;
    update public.clan_messages as m
       set message = v_message, edited_at = pg_catalog.clock_timestamp(), edit_count = m.edit_count + 1
     where m.id = p_message_id and m.user_id = v_uid and m.deleted_at is null
       and m.message is distinct from v_message
       and exists (select 1 from public.clan_members as cm where cm.clan_id = m.clan_id and cm.user_id = v_uid)
    returning m.id, m.message, m.edited_at, m.edit_count into v_row;
    if not found then raise exception 'clan_chat_message_not_editable'; end if;
    return pg_catalog.jsonb_build_object('id', v_row.id, 'message', v_row.message, 'edited_at', v_row.edited_at, 'edit_count', v_row.edit_count);
end;
$$;

create or replace function public.mb_delete_clan_chat_message(p_message_id bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_row record;
begin
    if v_uid is null then raise exception 'clan_chat_auth_required'; end if;
    update public.clan_messages as m
       set message = 'Сообщение удалено', deleted_at = pg_catalog.clock_timestamp()
     where m.id = p_message_id and m.user_id = v_uid and m.deleted_at is null
       and exists (select 1 from public.clan_members as cm where cm.clan_id = m.clan_id and cm.user_id = v_uid)
    returning m.id, m.deleted_at into v_row;
    if not found then raise exception 'clan_chat_message_not_deletable'; end if;
    return pg_catalog.jsonb_build_object('id', v_row.id, 'deleted_at', v_row.deleted_at);
end;
$$;

create or replace function public.mb_edit_global_chat_message(p_message_id bigint, p_message text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_message text := btrim(coalesce(p_message, ''));
    v_row record;
begin
    if v_uid is null then raise exception 'global_chat_auth_required'; end if;
    if v_message = '' then raise exception 'global_chat_empty'; end if;
    if char_length(v_message) > 300 then raise exception 'global_chat_too_long'; end if;
    update public.global_chat_messages as m
       set message = v_message, edited_at = pg_catalog.clock_timestamp(), edit_count = m.edit_count + 1
     where m.id = p_message_id and m.user_id = v_uid and m.deleted_at is null
       and m.message is distinct from v_message
    returning m.id, m.message, m.edited_at, m.edit_count into v_row;
    if not found then raise exception 'global_chat_message_not_editable'; end if;
    return pg_catalog.jsonb_build_object('id', v_row.id, 'message', v_row.message, 'edited_at', v_row.edited_at, 'edit_count', v_row.edit_count);
end;
$$;

create or replace function public.mb_delete_global_chat_message(p_message_id bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_row record;
begin
    if v_uid is null then raise exception 'global_chat_auth_required'; end if;
    update public.global_chat_messages as m
       set message = 'Сообщение удалено', deleted_at = pg_catalog.clock_timestamp()
     where m.id = p_message_id and m.user_id = v_uid and m.deleted_at is null
    returning m.id, m.deleted_at into v_row;
    if not found then raise exception 'global_chat_message_not_deletable'; end if;
    return pg_catalog.jsonb_build_object('id', v_row.id, 'deleted_at', v_row.deleted_at);
end;
$$;

revoke all on function public.mb_send_global_chat_reply(text, bigint) from public, anon;
revoke all on function public.mb_edit_clan_chat_message(bigint, text) from public, anon;
revoke all on function public.mb_delete_clan_chat_message(bigint) from public, anon;
revoke all on function public.mb_edit_global_chat_message(bigint, text) from public, anon;
revoke all on function public.mb_delete_global_chat_message(bigint) from public, anon;
grant execute on function public.mb_send_global_chat_reply(text, bigint) to authenticated;
grant execute on function public.mb_edit_clan_chat_message(bigint, text) to authenticated;
grant execute on function public.mb_delete_clan_chat_message(bigint) to authenticated;
grant execute on function public.mb_edit_global_chat_message(bigint, text) to authenticated;
grant execute on function public.mb_delete_global_chat_message(bigint) to authenticated;
