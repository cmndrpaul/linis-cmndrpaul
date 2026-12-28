-- When the cleaner tapped "I received the cash". They can undo a wrong tap for a short time; app/cleaner/job-actions.ts has the limit.
alter table bookings add column cash_received_at timestamptz;
