-- Update 02: remove AI review. Every report is reviewed by the team only:
-- pending → human_confirmed (shown as "Confirmed") or human_rejected (shown as "Rejected").
-- Run once on a project that already ran update_01: SQL Editor → New query → paste → Run.

-- Only the three statuses the team uses are allowed now
alter table public.reports drop constraint reports_status_check;
alter table public.reports add constraint reports_status_check
  check (status in ('pending', 'human_confirmed', 'human_rejected'));

-- Public map: pending + confirmed (keeps its read-only permissions)
create or replace view public.public_reports as
  select id, submitted_at, status, lat, lng, vehicle_type
  from public.reports
  where status in ('pending', 'human_confirmed');
