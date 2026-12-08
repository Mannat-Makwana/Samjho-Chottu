-- Samjho tables. Paste into Supabase → SQL Editor → Run. Safe to run again.
-- Only the server (service-role key) touches these. RLS is ON with no policies,
-- so the public anon key can read or write nothing.

create table if not exists students (
  id          text primary key,              -- random uuid made on the phone (pseudonymous)
  class_code  text not null,
  nickname    text not null,
  simulated   boolean not null default false,
  updated_at  timestamptz not null default now()
);
create index if not exists students_class on students (class_code);

create table if not exists para_stats (
  id            text primary key,            -- studentId:chapterId:paraId:day, so upserts are idempotent
  student_id    text not null references students (id) on delete cascade,
  class_code    text not null,
  chapter_id    text not null,
  para_id       text not null,
  day           date not null,
  visits        int not null default 0,
  active_bucket text not null check (active_bucket in ('<1m', '1-3m', '>3m')),
  triggered     boolean not null default false,
  trigger_kind  text check (trigger_kind in ('slow', 'skim', 'help')),
  chip          text check (chip in ('busy', 'word', 'idea')),
  qc_correct    boolean,
  mis           text,
  resolved_by   text check (resolved_by in ('hint', 'simple', 'example', 'practice', 'qc')),
  simulated     boolean not null default false,
  updated_at    timestamptz not null default now()
);
create index if not exists para_stats_class on para_stats (class_code);

create table if not exists reviews (
  chapter_id  text not null,
  key         text not null,                 -- paraId:kind, e.g. p4:simple
  status      text not null check (status in ('draft', 'approved', 'rejected')),
  body        jsonb,                         -- teacher edit {en, hi}, or null
  updated_at  timestamptz not null default now(),
  primary key (chapter_id, key)
);

alter table students   enable row level security;
alter table para_stats enable row level security;
alter table reviews    enable row level security;

-- Newer Supabase projects no longer grant table access to the API roles automatically.
-- The server uses service_role, so grant it explicitly (anon/authenticated get nothing).
grant usage on schema public to service_role;
grant select, insert, update, delete on table students, para_stats, reviews to service_role;
