-- 002_loop_miles.sql — supabase/migrations/002_loop_miles.sql
-- Run once in Supabase Studio > SQL Editor (after 001).
alter table public.bookings add column if not exists loop_miles numeric;
