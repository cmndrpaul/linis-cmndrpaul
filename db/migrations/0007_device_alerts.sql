-- Phones and browsers that may show alerts while Linis is closed. The endpoint is the address the browser gave us.
create table push_devices (
  endpoint text primary key check (length(endpoint) <= 1000),
  user_id uuid not null references profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  lang text not null default 'en' check (lang in ('en', 'fil')),
  created_at timestamptz not null default now()
);
create index on push_devices (user_id, created_at desc);

-- When an alert was handed to the person's devices, so it never goes out twice.
alter table notifications add column pushed_at timestamptz;
create index on notifications (booking_id);
