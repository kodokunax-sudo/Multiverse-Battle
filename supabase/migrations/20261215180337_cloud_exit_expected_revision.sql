-- Bind the final exit snapshot to the last cloud revision confirmed by this device.
-- The normal write RPC performs the version check and all existing save protections.
-- Session release happens in the same transaction, after that write succeeds.

drop function if exists public.write_player_cloud_save_and_release_session(jsonb, uuid, integer);

create function public.write_player_cloud_save_and_release_session(
    p_save_data jsonb,
    p_expected_updated_at timestamptz,
    p_session_id uuid,
    p_slot_index integer default 0
)
returns table(updated_at timestamptz, revision bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_uid uuid := auth.uid();
    v_token_session_id uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
    v_deleted_count integer := 0;
begin
    if v_uid is null then
        raise exception 'auth_required' using errcode = '28000';
    end if;

    if p_slot_index is null or p_slot_index < 0 or p_slot_index > 4 then
        raise exception 'cloud_save_slot_invalid' using errcode = '22023';
    end if;

    -- This validates the JWT-bound active lease, locks the account, checks the
    -- expected cloud revision, validates the save and rejects regressions.
    return query
    select saved.updated_at, saved.revision
      from public.write_player_cloud_save(
          p_save_data,
          p_expected_updated_at,
          p_session_id,
          p_slot_index
      ) as saved;

    -- The save's transaction/account lock is still held here. Release only this
    -- user's matching client+auth session after the cloud write has succeeded.
    delete from public.mb_active_account_sessions
     where user_id = v_uid
       and client_session_id = p_session_id
       and auth_session_id = v_token_session_id;

    get diagnostics v_deleted_count = row_count;
    if v_deleted_count <> 1 then
        raise exception 'active_session_required' using errcode = '42501';
    end if;
end;
$function$;

revoke all on function public.write_player_cloud_save_and_release_session(jsonb, timestamptz, uuid, integer) from public, anon;
grant execute on function public.write_player_cloud_save_and_release_session(jsonb, timestamptz, uuid, integer) to authenticated;

notify pgrst, 'reload schema';