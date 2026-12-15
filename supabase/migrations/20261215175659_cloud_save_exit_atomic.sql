-- Persist the final game snapshot and release the account lease in one transaction.
-- The existing write_player_cloud_save function remains the source of truth for
-- active-session validation, save validation, revision checks, and anti-regression rules.

create or replace function public.write_player_cloud_save_and_release_session(
    p_save_data jsonb,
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
    v_expected_updated_at timestamptz;
    v_deleted_count integer := 0;
begin
    if v_uid is null then
        raise exception 'auth_required' using errcode = '28000';
    end if;

    if p_slot_index is null or p_slot_index < 0 or p_slot_index > 4 then
        raise exception 'cloud_save_slot_invalid' using errcode = '22023';
    end if;

    -- Serialize with normal cloud writes and account-session release operations.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));

    select s.updated_at
      into v_expected_updated_at
      from public.player_cloud_saves s
     where s.user_id = v_uid
       and s.slot_index = p_slot_index
     for update;

    if not found then
        v_expected_updated_at := null;
    end if;

    -- Reuse the existing write RPC so its authorization and progress protections
    -- are not duplicated or weakened. The wrapper's lock keeps this version fresh.
    return query
    select saved.updated_at, saved.revision
      from public.write_player_cloud_save(
          p_save_data,
          v_expected_updated_at,
          p_session_id,
          p_slot_index
      ) as saved;

    -- Releasing the active lease is part of the same transaction. Any failure
    -- above or below rolls back both the save and the release.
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

revoke all on function public.write_player_cloud_save_and_release_session(jsonb, uuid, integer) from public, anon;
grant execute on function public.write_player_cloud_save_and_release_session(jsonb, uuid, integer) to authenticated;

notify pgrst, 'reload schema';
