-- SLWLRNR — Create jobs.
--
-- One row per blend job sent to the engine. Used to:
--   * check that whoever polls a job is the person who started it;
--   * rate-limit every tier (GPU time is the cost that scales with abuse);
--   * later, the archive of saved blends.
--
-- Written only by the server (secret key). Members can read their own rows.
-- Safe to re-run.

create table if not exists public.create_jobs (
  id          text primary key,      -- the engine's job id
  user_id     uuid not null references auth.users (id) on delete cascade,
  tier        text not null check (tier in ('free', 'premium')),
  system      text not null,
  num_images  integer not null,
  status      text not null default 'pending'
              check (status in ('pending', 'done', 'error', 'expired')),
  error       text,
  created_at  timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists create_jobs_user_created_idx
  on public.create_jobs (user_id, created_at desc);

alter table public.create_jobs enable row level security;

drop policy if exists "create_jobs: read own" on public.create_jobs;
create policy "create_jobs: read own" on public.create_jobs
  for select to authenticated using ((select auth.uid()) = user_id);

-- Grants (this project doesn't add them automatically — see 0003).
grant select on public.create_jobs to authenticated;
grant select, insert, update, delete on public.create_jobs to service_role;
revoke all on public.create_jobs from anon;
