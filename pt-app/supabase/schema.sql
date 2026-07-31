-- ============================================================
-- Personal Training App - Database Schema (Supabase / Postgres)
-- ============================================================
-- Run this whole file once in your Supabase project's SQL Editor
-- (Dashboard -> SQL Editor -> New query -> paste -> Run).
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- STUDENTS ----------
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  default_rate numeric(10,2) not null default 0,   -- $ charged per attended session unless a session overrides it
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- TRAINING SESSIONS (a scheduled group class / workout) ----------
create table if not exists training_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null,                 -- e.g. "Tuesday 6am Bootcamp"
  session_date date not null,
  start_time time,
  duration_minutes integer,
  notes text,
  price_override numeric(10,2),       -- optional: overrides each attendee's default_rate for this session
  join_code text not null unique,     -- short code students use to join, e.g. "TUE6AM-2913"
  is_open boolean not null default true, -- trainer can "close" a session once it's done
  created_at timestamptz not null default now()
);

create index if not exists idx_training_sessions_date on training_sessions (session_date);

-- ---------- EXERCISES (the workout for a given session) ----------
create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references training_sessions(id) on delete cascade,
  name text not null,                 -- e.g. "Kettlebell Swings"
  order_index integer not null default 0,
  target_note text,                   -- e.g. "AMRAP 60s" or "3 rounds"
  created_at timestamptz not null default now()
);

create index if not exists idx_exercises_session on exercises (session_id);

-- ---------- ATTENDANCE ----------
create table if not exists attendance (
  session_id uuid not null references training_sessions(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  present boolean not null default true,
  checked_in_at timestamptz not null default now(),
  primary key (session_id, student_id)
);

-- ---------- REP ENTRIES (one row per student per exercise per session) ----------
create table if not exists rep_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references training_sessions(id) on delete cascade,
  exercise_id uuid not null references exercises(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  reps integer not null default 0,
  recorded_at timestamptz not null default now(),
  unique (exercise_id, student_id)
);

create index if not exists idx_rep_entries_session on rep_entries (session_id);

-- ---------- PAYMENTS (manual record of money received, for billing balances) ----------
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  amount numeric(10,2) not null,
  paid_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_student on payments (student_id);

-- ---------- PUBLIC ROSTER VIEW (safe subset exposed to students, no email/phone/rate) ----------
-- security_invoker so RLS is evaluated as the querying role (anon), not the view owner.
create or replace view public_roster
  with (security_invoker = true) as
  select id, name from students where active = true;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
-- Trust model: this app is designed for a small trusted group class.
-- Students join via a session join_code (no login) and can mark their own
-- attendance and enter reps for that session. They are NOT authenticated,
-- so this relies on the honesty of the group, same as calling out reps in
-- person. The trainer (an authenticated Supabase Auth user) has full access
-- to everything, including student contact details, rates and payments.

alter table students enable row level security;
alter table training_sessions enable row level security;
alter table exercises enable row level security;
alter table attendance enable row level security;
alter table rep_entries enable row level security;
alter table payments enable row level security;

-- Trainer (any authenticated user) has full access to everything.
create policy "trainer full access students" on students
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "trainer full access sessions" on training_sessions
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "trainer full access exercises" on exercises
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "trainer full access attendance" on attendance
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "trainer full access rep_entries" on rep_entries
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "trainer full access payments" on payments
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Public (anon) read access needed for the student join page:
create policy "public read open sessions" on training_sessions
  for select using (true);

create policy "public read exercises" on exercises
  for select using (true);

-- Public (anon) can read/write attendance and rep_entries, so students
-- without accounts can check themselves in and log their own reps.
create policy "public insert attendance" on attendance
  for insert with check (true);

create policy "public update own attendance" on attendance
  for update using (true) with check (true);

create policy "public read attendance" on attendance
  for select using (true);

create policy "public insert rep_entries" on rep_entries
  for insert with check (true);

create policy "public update rep_entries" on rep_entries
  for update using (true) with check (true);

create policy "public read rep_entries" on rep_entries
  for select using (true);

-- Students table itself stays trainer-only for full-column access. Public
-- (anon) gets a row-restricted, column-restricted read: only the name of
-- active students, via RLS + a column-level grant, so the join page can
-- populate a roster without exposing email/phone/rate to anon.
create policy "public read active roster" on students
  for select using (active = true);

grant select (id, name) on students to anon;
grant select on public_roster to anon, authenticated;

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table rep_entries;
alter publication supabase_realtime add table attendance;
