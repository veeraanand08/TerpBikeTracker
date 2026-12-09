-- TerpBikeTrack database setup (Supabase / Postgres).
-- Run this once on a NEW project: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- It already includes every update_XX file. (An existing project runs only the update files it hasn't run yet.)
--
-- Privacy rules this enforces:
--   * Anyone can SUBMIT a report, but nobody can read the reports table through the public API.
--   * The public map reads `public_reports`, a view with NO name (or other details) in it.
--   * Only team members (listed in team_members) can read full reports or change their status.
--     For now the team views reports in the Supabase dashboard (Table Editor), which is already private.

-- ---------- Reports ----------
create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  submitted_at  timestamptz not null default now(),
  status        text not null default 'pending'
                check (status in ('pending', 'ai_approved', 'ai_rejected', 'human_confirmed', 'human_rejected')),

  -- Required (must match the report form)
  lat           double precision not null check (lat between 38.9800 and 38.9980),    -- CAMPUS_BOUNDS in js/common.js
  lng           double precision not null check (lng between -76.9560 and -76.9310),
  last_seen     timestamptz not null,
  discovered    timestamptz not null,
  vehicle_type  text not null check (vehicle_type in ('bike', 'e-bike', 'e-scooter', 'other')),
  reporter_name text not null check (char_length(reporter_name) between 1 and 100),  -- police exports only

  -- Optional
  lock_type     text check (lock_type in ('u-lock', 'cable', 'chain', 'folding', 'none')),
  brand         text check (char_length(brand) <= 100),
  serial        text check (char_length(serial) <= 100),
  description   text check (char_length(description) <= 1000),

  -- Set automatically when a team member changes the status (see stamp_review below)
  reviewed_by   uuid references auth.users (id) on delete set null,
  reviewed_at   timestamptz,

  check (last_seen <= discovered)
);

alter table public.reports enable row level security;

-- ---------- Team members (who can see full reports) ----------
-- Add someone after they have a login: Authentication → Users → copy their user id, then
--   insert into public.team_members (user_id, email) values ('<their user id>', '<their email>');
create table public.team_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email   text
);
alter table public.team_members enable row level security;  -- no policies: not readable through the API

create function public.is_team_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members where user_id = auth.uid());
$$;

-- ---------- Who can do what ----------
-- Anyone can submit, but only as a new 'pending' report, discovered within the last 14 days
-- (MAX_REPORT_AGE_DAYS in js/common.js) and not in the future.
create policy "anyone can submit a pending report" on public.reports
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and discovered <= now() + interval '5 minutes'
    and discovered >= now() - interval '14 days'
  );

create policy "team can read reports" on public.reports
  for select to authenticated using (public.is_team_member());

create policy "team can review reports" on public.reports
  for update to authenticated using (public.is_team_member()) with check (public.is_team_member());

-- No delete policy: reports can only be deleted from the dashboard.

-- Table permissions (newer Supabase projects don't grant these automatically).
-- The public may only fill in the form fields — never id, submitted_at or status.
grant insert (lat, lng, last_seen, discovered, vehicle_type, reporter_name, lock_type, brand, serial, description)
  on public.reports to anon, authenticated;
grant select on public.reports to authenticated;          -- still limited to team members by the policies above
grant update (status) on public.reports to authenticated; -- reviewers can only change the status
grant execute on function public.is_team_member() to authenticated;

-- ---------- Public map data (no names) ----------
-- Only the columns the map needs. Runs with the owner's rights, so it can read reports even though
-- the public can't. PROTOTYPE: includes 'pending' so test reports show up before AI review exists —
-- remove 'pending' once reports are reviewed (design: only approved reports go on the map).
create view public.public_reports as
  select id, submitted_at, status, lat, lng, vehicle_type
  from public.reports
  where status in ('pending', 'ai_approved', 'human_confirmed');

-- The view must be read-only for the public (otherwise someone could change a report through it).
revoke all on public.public_reports from anon, authenticated;
grant select on public.public_reports to anon, authenticated;

-- ---------- Review tracking + spam rate limit (same as update_01) ----------
create schema if not exists private;  -- not exposed through the website API

create function private.stamp_review() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;

create trigger stamp_review before update on public.reports
  for each row execute function private.stamp_review();

-- ---------- Spam rate limit ----------
-- At most 10 reports per hour from one internet connection. The connection's address is stored only
-- as a hash and deleted after a day. Campus Wi-Fi can share addresses, so keep this limit generous.
create table private.submit_log (
  ip_hash text not null,
  at      timestamptz not null default now()
);
create index on private.submit_log (ip_hash, at);
alter table private.submit_log enable row level security;  -- no policies: only the trigger below uses it

create function private.limit_submissions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  h text := md5(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', 'unknown'), ',', 1));
begin
  delete from private.submit_log where at < now() - interval '1 day';
  if (select count(*) from private.submit_log where ip_hash = h and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many reports from this connection. Try again later.';
  end if;
  insert into private.submit_log (ip_hash) values (h);
  return new;
end $$;

create trigger limit_submissions before insert on public.reports
  for each row execute function private.limit_submissions();
