-- Durable background saves for mobile page lifecycle transitions.
-- Unlike the final-exit RPC, this keeps the active account session alive.
-- The latest server revision is read under the same per-account lock as normal writes.
create or replace function public.write_player_cloud_save_latest(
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
    v_latest_updated_at timestamptz := null;
begin
    if v_uid is null then
        raise exception 'auth_required' using errcode = '28000';
    end if;

    if p_slot_index is null or p_slot_index < 0 or p_slot_index > 4 then
        raise exception 'cloud_save_slot_invalid' using errcode = '22023';
    end if;

    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));

    select s.updated_at
      into v_latest_updated_at
      from public.player_cloud_saves s
     where s.user_id = v_uid
       and s.slot_index = p_slot_index
     for update;

    if not found then
        v_latest_updated_at := null;
    end if;

    -- Reuse the canonical writer: it validates the exact client/JWT session,
    -- size, cloud revision, and anti-regression rules.
    return query
    select saved.updated_at, saved.revision
      from public.write_player_cloud_save(
          p_save_data,
          v_latest_updated_at,
          p_session_id,
          p_slot_index
      ) as saved;
end;
$function$;

revoke all on function public.write_player_cloud_save_latest(jsonb, uuid, integer) from public, anon;
grant execute on function public.write_player_cloud_save_latest(jsonb, uuid, integer) to authenticated;

notify pgrst, 'reload schema';