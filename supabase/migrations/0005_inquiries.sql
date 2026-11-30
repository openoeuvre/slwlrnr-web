-- SLWLRNR — Inquire form submissions.
--
-- Messages from /inquire: general questions, support and feedback, press and
-- marketing, disputes, privacy requests, content reports.
--
-- Written and read only by the server (secret key). Nobody can read these
-- through the public API. Michael reads them in Supabase: Table Editor →
-- inquiries.
--
-- Safe to re-run.

create table if not exists public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  topic       text not null,
  name        text not null,
  email       text not null,
  message     text not null,
  user_id     uuid references auth.users (id) on delete set null,
  ip_hash     text,                      -- for rate limiting only; not reversible
  status      text not null default 'new'
              check (status in ('new', 'in_progress', 'closed', 'spam'))
);

create index if not exists inquiries_created_idx on public.inquiries (created_at desc);
create index if not exists inquiries_ip_idx on public.inquiries (ip_hash, created_at desc);

alter table public.inquiries enable row level security;
-- No policies: signed-in visitors can neither read nor write directly.

grant select, insert, update, delete on public.inquiries to service_role;
revoke all on public.inquiries from anon, authenticated;
