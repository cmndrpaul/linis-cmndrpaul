-- Condo cleaning marketplace: core tables.
create extension if not exists btree_gist;

create type user_role as enum ('customer', 'cleaner', 'admin');
create type unit_size as enum ('Studio', '1BR', '2BR', '3BR');
create type cleaner_status as enum ('pending', 'approved', 'suspended');
create type booking_status as enum ('requested', 'confirmed', 'on_the_way', 'cleaning', 'done', 'cancelled');
create type payment_status as enum ('unpaid', 'paid');
create type payment_method as enum ('cash');

-- id is the user id issued by Neon Auth. No foreign key, so this schema does not depend on its tables.
create table profiles (
  id uuid primary key,
  role user_role not null default 'customer',
  full_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table cleaners (
  id uuid primary key references profiles (id) on delete restrict,
  status cleaner_status not null default 'pending',
  id_document_key text,      -- private storage key, never a public link
  nbi_clearance_key text,    -- private storage key, never a public link
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Weekly working hours, Manila time. weekday: 0 = Sunday.
create table cleaner_hours (
  cleaner_id uuid not null references cleaners (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null,
  primary key (cleaner_id, weekday, starts),
  check (ends > starts)
);

create table buildings (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  address text,
  gate_pass_rules text,
  active boolean not null default true
);

create table units (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete restrict,
  building_id uuid not null references buildings (id),
  tower text,
  floor text,
  number text not null,
  size unit_size not null,
  access_notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index on units (owner_id);

create table services (
  id text primary key,
  name text not null,
  blurb text not null,
  includes text[] not null default '{}',
  active boolean not null default true,
  sort smallint not null default 0
);

create table service_prices (
  service_id text not null references services (id) on delete cascade,
  size unit_size not null,
  price_pesos integer not null check (price_pesos >= 0),
  minutes integer not null check (minutes > 0),
  primary key (service_id, size)
);

create table addons (
  id text primary key,
  name text not null,
  price_pesos integer not null check (price_pesos >= 0),
  minutes integer not null check (minutes >= 0),
  active boolean not null default true
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  customer_id uuid not null references profiles (id) on delete restrict,
  unit_id uuid not null,
  service_id text not null references services (id),
  cleaner_id uuid references cleaners (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status booking_status not null default 'requested',
  service_price_pesos integer not null check (service_price_pesos >= 0), -- price when booked
  total_pesos integer not null check (total_pesos >= service_price_pesos),
  payment_method payment_method not null default 'cash',
  payment_status payment_status not null default 'unpaid',
  cancel_reason text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (cleaner_id is not null or status in ('requested', 'cancelled')),
  -- The unit must belong to the customer who books it.
  foreign key (unit_id, customer_id) references units (id, owner_id),
  -- A cleaner can never hold two active bookings that overlap.
  constraint no_double_booking exclude using gist (
    cleaner_id with =, tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);
create index on bookings (customer_id, starts_at desc);
create index on bookings (status, starts_at);

create table booking_addons (
  booking_id uuid not null references bookings (id) on delete cascade,
  addon_id text not null references addons (id),
  price_pesos integer not null check (price_pesos >= 0), -- price when booked
  primary key (booking_id, addon_id)
);

create table booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings (id) on delete cascade,
  status booking_status not null,
  created_at timestamptz not null default now()
);
create index on booking_events (booking_id, id);

create table booking_photos (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete cascade,
  kind text not null check (kind in ('before', 'after')),
  storage_key text not null,
  created_at timestamptz not null default now()
);
create index on booking_photos (booking_id);

create table reviews (
  booking_id uuid primary key references bookings (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  booking_id uuid references bookings (id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);

-- Only approved cleaners can be given a job.
create function check_cleaner_approved() returns trigger language plpgsql as $$
begin
  if new.cleaner_id is not null and not exists (select 1 from cleaners where id = new.cleaner_id and status = 'approved') then
    raise exception 'cleaner is not approved' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger cleaner_approved_insert before insert on bookings for each row execute function check_cleaner_approved();
create trigger cleaner_approved_update before update of cleaner_id on bookings for each row
  when (new.cleaner_id is distinct from old.cleaner_id) execute function check_cleaner_approved();

-- Keep the status timeline by itself.
create function log_booking_status() returns trigger language plpgsql as $$
begin
  insert into booking_events (booking_id, status) values (new.id, new.status);
  return new;
end $$;
create trigger booking_status_insert after insert on bookings for each row execute function log_booking_status();
create trigger booking_status_update after update of status on bookings for each row
  when (new.status is distinct from old.status) execute function log_booking_status();

-- Only finished cleans can be reviewed.
create function check_review_done() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from bookings where id = new.booking_id and status = 'done') then
    raise exception 'booking is not done' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger review_done before insert on reviews for each row execute function check_review_done();
