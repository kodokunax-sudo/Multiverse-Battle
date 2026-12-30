-- Permanent account-wide profile avatars for reaching wave 750 and obtaining Gurren.
-- Existing boss avatars and their unlock records remain unchanged.

alter table public.mb_profile_avatar_unlocks
    drop constraint if exists mb_profile_avatar_unlocks_avatar_key_check;
alter table public.mb_profile_avatar_unlocks
    add constraint mb_profile_avatar_unlocks_avatar_key_check
    check (avatar_key in (
        'anti_spiral_1500',
        'living_stone_super_2000',
        'wave_750',
        'gurren_obtained'
    ));

alter table public.mb_profile_avatar_unlocks
    drop constraint if exists mb_profile_avatar_unlocks_source_boss_check;
alter table public.mb_profile_avatar_unlocks
    add constraint mb_profile_avatar_unlocks_source_boss_check
    check (
        (avatar_key = 'anti_spiral_1500' and source_boss_key = 'anti_spiral')
        or
        (avatar_key = 'living_stone_super_2000' and source_boss_key = 'living_stone_super')
        or
        (avatar_key = 'wave_750' and source_boss_key = 'wave_750')
        or
        (avatar_key = 'gurren_obtained' and source_boss_key = 'gurren_card')
    );

comment on table public.mb_profile_avatar_unlocks is
    'Account-wide permanent profile avatar unlocks earned from boss victories, wave milestones, and card ownership. Not part of game save slots or rebirth state.';

-- Reaching wave 750 in lifetime profile stats grants the Kaido avatar.
create or replace function public.mb_grant_wave_750_profile_avatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    if coalesce(new.highest_wave, 0) >= 750 then
        insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
        values (new.id, 'wave_750', 'wave_750')
        on conflict (user_id, avatar_key) do nothing;
    end if;
    return new;
end;
$function$;

revoke all on function public.mb_grant_wave_750_profile_avatar() from public, anon, authenticated;
drop trigger if exists profiles_grant_wave_750_avatar on public.profiles;
create trigger profiles_grant_wave_750_avatar
    after insert or update of highest_wave on public.profiles
    for each row
    execute function public.mb_grant_wave_750_profile_avatar();

-- Cloud saves and their retained history are account evidence for reaching wave 750
-- and for having obtained the special Gurren card.
create or replace function public.mb_grant_profile_avatar_unlocks_from_save()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_save jsonb;
begin
    v_save := coalesce(new.save_data, '{}'::jsonb);

    if coalesce(v_save->>'highestWaveReached', '') ~ '^[0-9]+$'
       and (v_save->>'highestWaveReached')::bigint >= 750 then
        insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
        values (new.user_id, 'wave_750', 'wave_750')
        on conflict (user_id, avatar_key) do nothing;
    end if;

    if coalesce(v_save->'discoveredCards', '[]'::jsonb) @> '["Гуррен"]'::jsonb
       or exists (
           select 1
           from jsonb_array_elements(
               case
                   when jsonb_typeof(v_save->'myCards') = 'array' then v_save->'myCards'
                   else '[]'::jsonb
               end
           ) as card
           where card->>'gurrenCard' = 'true'
              or card->>'name' = 'Гуррен'
       ) then
        insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
        values (new.user_id, 'gurren_obtained', 'gurren_card')
        on conflict (user_id, avatar_key) do nothing;
    end if;

    return new;
end;
$function$;

revoke all on function public.mb_grant_profile_avatar_unlocks_from_save() from public, anon, authenticated;
drop trigger if exists player_cloud_saves_grant_profile_avatar_unlocks on public.player_cloud_saves;
create trigger player_cloud_saves_grant_profile_avatar_unlocks
    after insert or update of save_data on public.player_cloud_saves
    for each row
    execute function public.mb_grant_profile_avatar_unlocks_from_save();

drop trigger if exists player_cloud_save_history_grant_profile_avatar_unlocks on public.player_cloud_save_history;
create trigger player_cloud_save_history_grant_profile_avatar_unlocks
    after insert or update of save_data on public.player_cloud_save_history
    for each row
    execute function public.mb_grant_profile_avatar_unlocks_from_save();

-- The server-side card inventory can independently confirm that the account has had Gurren.
create or replace function public.mb_grant_gurren_profile_avatar_from_inventory()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    if new.card_data->>'gurrenCard' = 'true'
       or new.card_data->>'name' = 'Гуррен' then
        insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
        values (new.owner_id, 'gurren_obtained', 'gurren_card')
        on conflict (user_id, avatar_key) do nothing;
    end if;
    return new;
end;
$function$;

revoke all on function public.mb_grant_gurren_profile_avatar_from_inventory() from public, anon, authenticated;
drop trigger if exists player_card_inventory_grant_gurren_avatar on public.player_card_inventory;
create trigger player_card_inventory_grant_gurren_avatar
    after insert or update of owner_id, card_data on public.player_card_inventory
    for each row
    execute function public.mb_grant_gurren_profile_avatar_from_inventory();

-- Backfill wave progress from profile stats, current cloud slots, and retained save history.
insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
select distinct evidence.user_id, 'wave_750', 'wave_750'
from (
    select p.id as user_id
    from public.profiles p
    where p.highest_wave >= 750

    union

    select s.user_id
    from public.player_cloud_saves s
    where coalesce(s.save_data->>'highestWaveReached', '') ~ '^[0-9]+$'
      and (s.save_data->>'highestWaveReached')::bigint >= 750

    union

    select h.user_id
    from public.player_cloud_save_history h
    where coalesce(h.save_data->>'highestWaveReached', '') ~ '^[0-9]+$'
      and (h.save_data->>'highestWaveReached')::bigint >= 750
) as evidence
where evidence.user_id is not null
on conflict (user_id, avatar_key) do nothing;

-- Backfill Gurren ownership from current saves, retained save history, and card inventory.
insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
select distinct evidence.user_id, 'gurren_obtained', 'gurren_card'
from (
    select s.user_id
    from public.player_cloud_saves s
    where coalesce(s.save_data->'discoveredCards', '[]'::jsonb) @> '["Гуррен"]'::jsonb
       or exists (
           select 1
           from jsonb_array_elements(
               case
                   when jsonb_typeof(s.save_data->'myCards') = 'array' then s.save_data->'myCards'
                   else '[]'::jsonb
               end
           ) as card
           where card->>'gurrenCard' = 'true'
              or card->>'name' = 'Гуррен'
       )

    union

    select h.user_id
    from public.player_cloud_save_history h
    where coalesce(h.save_data->'discoveredCards', '[]'::jsonb) @> '["Гуррен"]'::jsonb
       or exists (
           select 1
           from jsonb_array_elements(
               case
                   when jsonb_typeof(h.save_data->'myCards') = 'array' then h.save_data->'myCards'
                   else '[]'::jsonb
               end
           ) as card
           where card->>'gurrenCard' = 'true'
              or card->>'name' = 'Гуррен'
       )

    union

    select i.owner_id as user_id
    from public.player_card_inventory i
    where i.card_data->>'gurrenCard' = 'true'
       or i.card_data->>'name' = 'Гуррен'
) as evidence
where evidence.user_id is not null
on conflict (user_id, avatar_key) do nothing;

-- The client calls this only on successful acquisition of the Gurren card.
-- Cloud-save and inventory triggers above also grant the key when those records sync.
create or replace function public.mb_claim_gurren_profile_avatar_unlock()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_user_id uuid := auth.uid();
begin
    if v_user_id is null then
        raise exception 'auth_required' using errcode = '42501';
    end if;

    insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
    values (v_user_id, 'gurren_obtained', 'gurren_card')
    on conflict (user_id, avatar_key) do nothing;
end;
$function$;

revoke all on function public.mb_claim_gurren_profile_avatar_unlock() from public, anon;
grant execute on function public.mb_claim_gurren_profile_avatar_unlock() to authenticated;

-- Validate the new avatar names against the same account-wide unlock ledger.
create or replace function public.mb_validate_profile_avatar_unlock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
    if tg_op = 'UPDATE' and new.avatar_name is not distinct from old.avatar_name then
        return new;
    end if;

    if new.avatar_name in ('avatar:anti_spiral_1500', 'avatar:anti_spiral_1500_photo')
       and not exists (
           select 1 from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id and u.avatar_key = 'anti_spiral_1500'
       ) then
        raise exception 'profile_avatar_locked:anti_spiral_1500'
            using errcode = '42501';
    end if;

    if new.avatar_name = 'avatar:living_stone_super_2000'
       and not exists (
           select 1 from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id and u.avatar_key = 'living_stone_super_2000'
       ) then
        raise exception 'profile_avatar_locked:living_stone_super_2000'
            using errcode = '42501';
    end if;

    if new.avatar_name = 'avatar:kaido_dragon_750'
       and not exists (
           select 1 from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id and u.avatar_key = 'wave_750'
       ) then
        raise exception 'profile_avatar_locked:wave_750'
            using errcode = '42501';
    end if;

    if new.avatar_name = 'avatar:gurren_obtained'
       and not exists (
           select 1 from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id and u.avatar_key = 'gurren_obtained'
       ) then
        raise exception 'profile_avatar_locked:gurren_obtained'
            using errcode = '42501';
    end if;

    return new;
end;
$function$;

revoke all on function public.mb_validate_profile_avatar_unlock() from public, anon, authenticated;
