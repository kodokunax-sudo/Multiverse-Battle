-- Keep only the newest messages in each online chat.
-- Lock both tables while pruning and installing triggers so no insert can slip through.
lock table public.global_chat_messages, public.clan_messages in share row exclusive mode;

create or replace function public.mb_enforce_global_chat_retention()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- Serialize concurrent inserts from different accounts into the one global chat.
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended('mb_global_chat_retention_v1', 0)
    );

    delete from public.global_chat_messages as old_message
     where old_message.id in (
        select message_row.id
          from public.global_chat_messages as message_row
         order by message_row.created_at desc, message_row.id desc
         offset 50
     );

    return new;
end;
$$;

revoke all on function public.mb_enforce_global_chat_retention() from public, anon, authenticated;

create or replace function public.mb_enforce_clan_chat_retention()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- A separate lock per clan prevents races without blocking other clans.
    perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended('mb_clan_chat_retention_v1:' || new.clan_id::text, 0)
    );

    delete from public.clan_messages as old_message
     where old_message.clan_id = new.clan_id
       and old_message.id in (
        select message_row.id
          from public.clan_messages as message_row
         where message_row.clan_id = new.clan_id
         order by message_row.created_at desc, message_row.id desc
         offset 140
     );

    return new;
end;
$$;

revoke all on function public.mb_enforce_clan_chat_retention() from public, anon, authenticated;

drop trigger if exists global_chat_keep_latest_50 on public.global_chat_messages;
create trigger global_chat_keep_latest_50
after insert on public.global_chat_messages
for each row execute function public.mb_enforce_global_chat_retention();

drop trigger if exists clan_chat_keep_latest_140 on public.clan_messages;
create trigger clan_chat_keep_latest_140
after insert on public.clan_messages
for each row execute function public.mb_enforce_clan_chat_retention();

-- Immediately apply the caps to messages that were already present before this update.
delete from public.global_chat_messages as old_message
 where old_message.id in (
    select message_row.id
      from public.global_chat_messages as message_row
     order by message_row.created_at desc, message_row.id desc
     offset 50
 );

with ranked_clan_messages as (
    select id,
           pg_catalog.row_number() over (
               partition by clan_id
               order by created_at desc, id desc
           ) as message_rank
      from public.clan_messages
)
delete from public.clan_messages as old_message
 using ranked_clan_messages as ranked
 where old_message.id = ranked.id
   and ranked.message_rank > 140;
