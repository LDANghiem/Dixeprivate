-- 001_bookings.sql — supabase/migrations/001_bookings.sql
-- Run once in Supabase Studio > SQL Editor.

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  status           text not null default 'awaiting_payment'
                   check (status in ('quote_requested','awaiting_payment','paid','confirmed','completed','cancelled')),
  lang             text not null default 'vi',
  trip_type        text not null check (trip_type in ('oneway','roundtrip','hourly')),
  pickup           text not null,
  stops            text[] not null default '{}',
  dropoff          text,
  destination_id   text,
  pickup_date      date not null,
  pickup_time      text not null,
  return_date      date,
  return_time      text,
  hours            int,
  flight           text,
  vehicle          text not null check (vehicle in ('sedan','suv','van')),
  passengers       int not null default 1,
  bags             int not null default 0,
  child_seat       boolean not null default false,
  customer_name    text not null,
  customer_phone   text not null,
  customer_email   text,
  notes            text,
  miles            numeric,
  price_cents      int,               -- null while a quote is pending
  price_lines      jsonb,
  payment_method   text check (payment_method in ('card','zelle','venmo')),
  stripe_session_id text,
  customer_says_paid boolean not null default false,
  admin_note       text
);

create index if not exists bookings_pickup_date_idx on public.bookings (pickup_date);
create index if not exists bookings_status_idx on public.bookings (status);

-- Only the server (service role key) reads and writes bookings.
alter table public.bookings enable row level security;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
for each row execute function public.touch_updated_at();
