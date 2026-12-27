-- One unit can't have two cleans at the same time, even before a cleaner is assigned.
alter table bookings add constraint no_unit_overlap exclude using gist (
  unit_id with =, tstzrange(starts_at, ends_at) with &&
) where (status <> 'cancelled');
