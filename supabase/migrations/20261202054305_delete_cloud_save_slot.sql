-- Delete one cloud save and its archived revisions for the authenticated account.
-- The caller must own the active, session-bound game session and select a valid game slot.

create or replace function public.delete_player_cloud_save(
    p_session_id uuid,
    p_slot_index integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_uid uuid := auth.uid();
    v_token_session_id uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
    v_locked_session_id uuid;
    v_now timestamptz := pg_catalog.clock_timestamp();
begin
    if v_uid is null or p_session_id is null or v_token_session_id is null then
        raise exception 'auth_required' using errcode = '28000';
    end if;

    if p_slot_index is null or p_slot_index < 0 or p_slot_index > 4 then
        raise exception 'cloud_save_slot_invalid' using errcode = '22023';
    end if;

    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));

    select s.client_session_id into v_locked_session_id
      from public.mb_active_account_sessions s
     where s.user_id = v_uid
       and s.client_session_id = p_session_id
       and s.auth_session_id = v_token_session_id
       and s.last_seen_at >= v_now - interval '90 seconds'
     for update;

    if not found then
        raise exception 'active_session_required' using errcode = '42501';
    end if;

    delete from public.player_cloud_save_history
     where user_id = v_uid
       and slot_index = p_slot_index;

    delete from public.player_cloud_saves
     where user_id = v_uid
       and slot_index = p_slot_index;

    return true;
end;
$function$;

revoke all on function public.delete_player_cloud_save(uuid, integer) from public, anon;
grant execute on function public.delete_player_cloud_save(uuid, integer) to authenticated;
