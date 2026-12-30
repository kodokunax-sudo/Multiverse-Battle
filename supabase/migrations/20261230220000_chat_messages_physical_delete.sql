-- Physically remove chat messages instead of leaving a deleted-message placeholder.
-- Existing soft-deleted rows are removed too; ON DELETE SET NULL clears reply links.
delete from public.clan_messages where deleted_at is not null;
delete from public.global_chat_messages where deleted_at is not null;

create or replace function public.mb_delete_clan_chat_message(p_message_id bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_deleted_id bigint;
begin
    if v_uid is null then raise exception 'clan_chat_auth_required'; end if;

    delete from public.clan_messages as m
     where m.id = p_message_id
       and m.user_id = v_uid
       and exists (
           select 1
             from public.clan_members as cm
            where cm.clan_id = m.clan_id
              and cm.user_id = v_uid
       )
    returning m.id into v_deleted_id;

    if not found then raise exception 'clan_chat_message_not_deletable'; end if;
    return pg_catalog.jsonb_build_object('id', v_deleted_id, 'deleted', true);
end;
$$;

create or replace function public.mb_delete_global_chat_message(p_message_id bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_deleted_id bigint;
begin
    if v_uid is null then raise exception 'global_chat_auth_required'; end if;

    delete from public.global_chat_messages as m
     where m.id = p_message_id
       and m.user_id = v_uid
    returning m.id into v_deleted_id;

    if not found then raise exception 'global_chat_message_not_deletable'; end if;
    return pg_catalog.jsonb_build_object('id', v_deleted_id, 'deleted', true);
end;
$$;

revoke all on function public.mb_delete_clan_chat_message(bigint) from public, anon;
revoke all on function public.mb_delete_global_chat_message(bigint) from public, anon;
grant execute on function public.mb_delete_clan_chat_message(bigint) to authenticated;
grant execute on function public.mb_delete_global_chat_message(bigint) to authenticated;
