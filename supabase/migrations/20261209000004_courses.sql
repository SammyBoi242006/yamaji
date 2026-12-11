alter table public.smart_sessions add column course_scope uuid;
drop index public.smart_one_active;
create unique index smart_one_active on public.smart_sessions (learner_id) where status = 'active' and course_scope is null;
create unique index smart_course_scope on public.smart_sessions (course_scope) where course_scope is not null;

create table public.course_enrollments (
  learner_id uuid not null references auth.users(id) on delete cascade,
  course_key text not null,
  enrolled_at timestamptz not null default now(),
  primary key (learner_id, course_key)
);

create table public.course_runs (
  id uuid primary key,
  learner_id uuid not null,
  course_key text not null,
  version integer not null check (version > 0),
  target text not null,
  kind text not null check (kind in ('lesson','checkpoint','challenge','final')),
  smart_session uuid not null unique references public.smart_sessions(id) on delete cascade,
  block_count integer not null check (block_count >= 0),
  block_index integer not null default 0 check (block_index >= 0 and block_index <= block_count),
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  result jsonb,
  foreign key (learner_id, course_key) references public.course_enrollments(learner_id, course_key) on delete cascade,
  check ((finished_at is null) = (result is null))
);

create unique index course_active_run on public.course_runs(learner_id,course_key) where finished_at is null;
create index course_history on public.course_runs(learner_id,course_key,target,finished_at desc);

alter table public.course_enrollments enable row level security;
alter table public.course_runs enable row level security;
revoke all on public.course_enrollments, public.course_runs from public, anon, authenticated;
grant select, insert, update, delete on public.course_enrollments, public.course_runs to service_role;

create function public.course_begin(p_learner uuid, p_course text, p_version int, p_target text, p_kind text,
  p_blocks int, p_budget int, p_prefs jsonb, p_bank jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare run_id uuid; session_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select id into run_id from public.course_runs where learner_id = p_learner and course_key = p_course and finished_at is null;
  if found then return run_id; end if;
  run_id := gen_random_uuid();
  insert into public.course_enrollments (learner_id,course_key) values (p_learner,p_course) on conflict do nothing;
  insert into public.smart_sessions (learner_id,mode,budget,preferences,bank,course_scope)
  values (p_learner,case when p_kind = 'lesson' then 'topic' else 'diagnostic' end,p_budget,p_prefs,p_bank,run_id) returning id into session_id;
  insert into public.course_runs (id,learner_id,course_key,version,target,kind,smart_session,block_count)
  values (run_id,p_learner,p_course,p_version,p_target,p_kind,session_id,p_blocks);
  return run_id;
end $$;

create function public.course_advance_block(p_learner uuid, p_run uuid, p_expected int)
returns void language sql security invoker set search_path = '' as $$
  update public.course_runs set block_index = block_index + 1
   where id = p_run and learner_id = p_learner and finished_at is null and block_index = p_expected and block_index < block_count;
$$;

create function public.course_finalize(p_learner uuid, p_run uuid, p_result jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare run public.course_runs;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select * into run from public.course_runs where id = p_run and learner_id = p_learner for update;
  if not found or run.finished_at is not null then return; end if;
  if exists (select 1 from public.smart_assignments where session_id = run.smart_session and answered_at is null) then return; end if;
  update public.smart_sessions set status = 'complete', completed_at = now(), bank = '[]' where id = run.smart_session;
  update public.course_runs set finished_at = now(), result = p_result where id = run.id;
end $$;

revoke execute on function public.course_begin(uuid,text,int,text,text,int,int,jsonb,jsonb), public.course_advance_block(uuid,uuid,int),
  public.course_finalize(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.course_begin(uuid,text,int,text,text,int,int,jsonb,jsonb), public.course_advance_block(uuid,uuid,int),
  public.course_finalize(uuid,uuid,jsonb) to service_role;
