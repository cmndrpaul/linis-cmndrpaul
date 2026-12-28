-- Customers can switch off three kinds of notifications. 'important' ones always arrive.
alter table notifications add column kind text not null default 'important' check (kind in ('important', 'booking', 'progress', 'finish'));
alter table profiles add column muted_notices text[] not null default '{}' check (muted_notices <@ array['booking', 'progress', 'finish']);

-- A switched-off kind is never saved, whichever part of the app sends it. Cleaners and admins always get theirs.
create function skip_muted_notification() returns trigger language plpgsql as $$
begin
  if exists (select 1 from profiles where id = new.user_id and role = 'customer' and new.kind = any(muted_notices)) then
    return null;
  end if;
  return new;
end $$;
create trigger notification_muted before insert on notifications for each row execute function skip_muted_notification();
