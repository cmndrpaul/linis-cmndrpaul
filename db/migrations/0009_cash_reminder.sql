-- When the cleaner was reminded to confirm the cash of a finished job, so they are only reminded once.
alter table bookings add column cash_reminded_at timestamptz;
create index bookings_to_remind on bookings (id) where status = 'done' and payment_status = 'unpaid' and cash_reminded_at is null;
