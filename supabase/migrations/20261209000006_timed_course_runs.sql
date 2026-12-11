alter table public.course_runs add column expires_at timestamptz;

create function public.course_begin_timed(p_learner uuid, p_course text, p_version int, p_target text, p_kind text,
  p_blocks int, p_budget int, p_prefs jsonb, p_bank jsonb, p_minutes int)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare run_id uuid;
begin
  if p_minutes is null or p_minutes not between 1 and 180 or p_kind <> 'checkpoint' or p_blocks <> 0 then
    raise exception 'Invalid timed course assessment';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select id into run_id from public.course_runs where learner_id = p_learner and course_key = p_course and finished_at is null;
  if found then return run_id; end if;
  run_id := public.course_begin(p_learner,p_course,p_version,p_target,p_kind,p_blocks,p_budget,p_prefs,p_bank);
  update public.course_runs set expires_at = created_at + make_interval(mins => p_minutes) where id = run_id;
  return run_id;
end $$;

create or replace function public.course_finalize(p_learner uuid, p_run uuid, p_result jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare run public.course_runs;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select * into run from public.course_runs where id = p_run and learner_id = p_learner for update;
  if not found or run.finished_at is not null then return; end if;
  if (run.expires_at is null or run.expires_at > clock_timestamp()) and
    exists (select 1 from public.smart_assignments where session_id = run.smart_session and answered_at is null) then return; end if;
  update public.smart_sessions set status = 'complete', completed_at = now(), bank = '[]' where id = run.smart_session;
  update public.course_runs set finished_at = now(), result = p_result where id = run.id;
end $$;

revoke execute on function public.course_begin_timed(uuid,text,int,text,text,int,int,jsonb,jsonb,int) from public, anon, authenticated;
grant execute on function public.course_begin_timed(uuid,text,int,text,text,int,int,jsonb,jsonb,int) to service_role;

create function public.check_course_attempt_deadline()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists (
    select 1 from public.smart_assignments as assignment
    join public.course_runs as run on run.smart_session = assignment.session_id
    where assignment.id = new.assignment_id and run.learner_id = new.learner_id
      and run.expires_at <= clock_timestamp()
  ) then
    raise exception 'This timed assessment has ended' using errcode = 'P7170';
  end if;
  return new;
end $$;

create trigger check_course_attempt_deadline before insert on public.smart_attempts
for each row execute function public.check_course_attempt_deadline();

create or replace function public.smart_hint(p_learner uuid, p_session uuid, p_assignment uuid, p_seen int)
returns int language plpgsql security invoker set search_path = '' as $$
declare result int;
begin
  update public.smart_assignments a set hint_count = least(greatest(a.hint_count,p_seen + 1), jsonb_array_length(a.snapshot -> 'hints'), 3)
  from public.smart_sessions s
  where a.id = p_assignment and a.session_id = p_session and s.id = a.session_id and s.learner_id = p_learner
    and s.status = 'active' and a.answered_at is null and p_seen <= a.hint_count
    and (s.mode <> 'diagnostic' or a.snapshot #>> '{question,audioExercise,optional}' = 'true')
  returning a.hint_count into result;
  return result;
end $$;
