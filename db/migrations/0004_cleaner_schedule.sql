-- One shift per weekday. No row means a day off every week.
alter table cleaner_hours add constraint cleaner_hours_one_shift unique (cleaner_id, weekday);

create table cleaner_days_off (
  cleaner_id uuid not null references cleaners (id) on delete cascade,
  day date not null, -- Manila date
  primary key (cleaner_id, day)
);

-- New cleaners start as free every day, 8 AM to 9 PM, until they set their own hours.
create function add_default_hours() returns trigger language plpgsql as $$
begin
  insert into cleaner_hours (cleaner_id, weekday, starts, ends) select new.id, d, '08:00', '21:00' from generate_series(0, 6) d;
  return new;
end $$;
create trigger cleaner_default_hours after insert on cleaners for each row execute function add_default_hours();
insert into cleaner_hours (cleaner_id, weekday, starts, ends)
  select c.id, d, '08:00', '21:00' from cleaners c, generate_series(0, 6) d on conflict do nothing;

-- Does this cleaner work for the whole time? Bookings always start and end on the same Manila day.
create function cleaner_works(cleaner uuid, from_at timestamptz, to_at timestamptz) returns boolean language sql stable as $$
  select exists (
    select 1 from cleaner_hours h where h.cleaner_id = cleaner
      and h.weekday = extract(dow from from_at at time zone 'Asia/Manila')
      and h.starts <= (from_at at time zone 'Asia/Manila')::time and h.ends >= (to_at at time zone 'Asia/Manila')::time
      and (from_at at time zone 'Asia/Manila')::date = (to_at at time zone 'Asia/Manila')::date
  ) and not exists (select 1 from cleaner_days_off o where o.cleaner_id = cleaner and o.day = (from_at at time zone 'Asia/Manila')::date)
$$;
