-- Update 01: team review tracking + spam rate limit.
-- Run once on a project that already ran schema.sql (before 2026-12-09):
-- Supabase → SQL Editor → New query → paste this whole file → Run.
-- (A brand-new project only needs schema.sql — it already includes this.)

-- ---------- Review tracking ----------
-- Who changed a report's status and when. Set automatically by the database, so it can't be faked.
alter table public.reports
  add column reviewed_by uuid references auth.users (id) on delete set null,
  add column reviewed_at timestamptz;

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

-- Reviewers may only change the status — never the name, location or other details.
revoke update on public.reports from authenticated;
grant update (status) on public.reports to authenticated;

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
