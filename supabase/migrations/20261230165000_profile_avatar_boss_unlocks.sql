-- Permanent profile avatars awarded by the two late-game unique boss victories.
-- Unlock rows are written only by a database trigger after the existing boss-attempt
-- completion RPC records a win. Clients can read their own keys but cannot write them.

create table if not exists public.mb_profile_avatar_unlocks (
    user_id uuid not null references public.profiles(id) on delete cascade,
    avatar_key text not null,
    source_boss_key text not null,
    unlocked_at timestamptz not null default clock_timestamp(),
    constraint mb_profile_avatar_unlocks_pkey primary key (user_id, avatar_key),
    constraint mb_profile_avatar_unlocks_avatar_key_check
        check (avatar_key in ('anti_spiral_1500', 'living_stone_super_2000')),
    constraint mb_profile_avatar_unlocks_source_boss_check
        check (
            (avatar_key = 'anti_spiral_1500' and source_boss_key = 'anti_spiral')
            or
            (avatar_key = 'living_stone_super_2000' and source_boss_key = 'living_stone_super')
        )
);

alter table public.mb_profile_avatar_unlocks enable row level security;
revoke all on table public.mb_profile_avatar_unlocks from public, anon, authenticated;

drop policy if exists mb_profile_avatar_unlocks_no_direct_access
    on public.mb_profile_avatar_unlocks;
create policy mb_profile_avatar_unlocks_no_direct_access
    on public.mb_profile_avatar_unlocks
    for all to anon, authenticated
    using (false)
    with check (false);

comment on table public.mb_profile_avatar_unlocks is
    'Account-wide permanent profile avatar unlocks earned from unique boss victories. Not part of game save slots or rebirth state.';

create or replace function public.mb_grant_profile_avatar_unlock_on_boss_win()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_avatar_key text;
begin
    if new.finished_at is null or new.outcome is distinct from 'win' then
        return new;
    end if;
    if old.outcome is not distinct from new.outcome then
        return new;
    end if;

    v_avatar_key := case new.boss_key
        when 'anti_spiral' then 'anti_spiral_1500'
        when 'living_stone_super' then 'living_stone_super_2000'
        else null
    end;

    if v_avatar_key is not null then
        insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
        values (new.user_id, v_avatar_key, new.boss_key)
        on conflict (user_id, avatar_key) do nothing;
    end if;

    return new;
end;
$function$;

revoke all on function public.mb_grant_profile_avatar_unlock_on_boss_win() from public, anon, authenticated;

drop trigger if exists mb_grant_profile_avatar_unlock_after_boss_win
    on public.mb_unique_boss_attempts;
create trigger mb_grant_profile_avatar_unlock_after_boss_win
    after update of outcome on public.mb_unique_boss_attempts
    for each row
    when (new.outcome = 'win' and old.outcome is distinct from new.outcome)
    execute function public.mb_grant_profile_avatar_unlock_on_boss_win();

-- Players who defeated either boss before this feature receive the same permanent unlock.
insert into public.mb_profile_avatar_unlocks (user_id, avatar_key, source_boss_key)
select distinct
    a.user_id,
    case a.boss_key
        when 'anti_spiral' then 'anti_spiral_1500'
        when 'living_stone_super' then 'living_stone_super_2000'
    end,
    a.boss_key
from public.mb_unique_boss_attempts a
where a.outcome = 'win'
  and a.boss_key in ('anti_spiral', 'living_stone_super')
on conflict (user_id, avatar_key) do nothing;

create or replace function public.mb_get_profile_avatar_unlocks()
returns text[]
language sql
stable
security definer
set search_path = ''
as $function$
    select coalesce(
        array_agg(u.avatar_key order by u.avatar_key),
        array[]::text[]
    )
    from public.mb_profile_avatar_unlocks u
    where u.user_id = auth.uid();
$function$;

revoke all on function public.mb_get_profile_avatar_unlocks() from public, anon;
grant execute on function public.mb_get_profile_avatar_unlocks() to authenticated;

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

    if new.avatar_name = 'avatar:anti_spiral_1500'
       and not exists (
           select 1
           from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id
             and u.avatar_key = 'anti_spiral_1500'
       ) then
        raise exception 'profile_avatar_locked:anti_spiral_1500'
            using errcode = '42501';
    end if;

    if new.avatar_name = 'avatar:living_stone_super_2000'
       and not exists (
           select 1
           from public.mb_profile_avatar_unlocks u
           where u.user_id = new.id
             and u.avatar_key = 'living_stone_super_2000'
       ) then
        raise exception 'profile_avatar_locked:living_stone_super_2000'
            using errcode = '42501';
    end if;

    return new;
end;
$function$;

revoke all on function public.mb_validate_profile_avatar_unlock() from public, anon, authenticated;

drop trigger if exists profiles_validate_boss_avatar_unlock
    on public.profiles;
create trigger profiles_validate_boss_avatar_unlock
    before insert or update on public.profiles
    for each row
    execute function public.mb_validate_profile_avatar_unlock();
