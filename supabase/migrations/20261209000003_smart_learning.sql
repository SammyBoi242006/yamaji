create table public.smart_preferences (
  learner_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null check (jsonb_typeof(settings) = 'object')
);

create table public.smart_sessions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('smart', 'diagnostic', 'topic', 'checkpoint')),
  status text not null default 'active' check (status in ('active', 'complete')),
  budget integer not null check (budget between 1 and 24),
  preferences jsonb not null,
  bank jsonb not null check (jsonb_typeof(bank) = 'array'),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create unique index smart_one_active on public.smart_sessions (learner_id) where status = 'active';
create index smart_sessions_history on public.smart_sessions (learner_id, created_at desc);

create table public.smart_introductions (
  learner_id uuid not null references auth.users(id) on delete cascade,
  concept text not null,
  introduced_at timestamptz not null default now(),
  primary key (learner_id, concept)
);
create index smart_introductions_recent on public.smart_introductions (learner_id, introduced_at desc);

create table public.smart_assignments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.smart_sessions(id) on delete cascade,
  sequence integer not null check (sequence > 0),
  candidate_key text not null,
  concept text not null,
  skill text not null,
  snapshot jsonb not null,
  reason text not null,
  corrective boolean not null default false,
  introduced boolean not null default false,
  hint_count smallint not null default 0 check (hint_count between 0 and 3),
  presented_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (session_id, sequence)
);
create unique index smart_one_pending on public.smart_assignments (session_id) where answered_at is null;

create table public.smart_attempts (
  assignment_id uuid primary key references public.smart_assignments(id) on delete cascade,
  learner_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  status text not null check (status in ('correct','partially_correct','incorrect','uncertain','skipped','invalid_question')),
  score numeric check (score between 0 and 1),
  response_ms bigint not null check (response_ms >= 0),
  original jsonb,
  evaluation jsonb not null,
  assistance smallint not null check (assistance between 0 and 3),
  error_codes text[] not null default '{}',
  confusion text,
  submitted_at timestamptz not null default now(),
  unique (learner_id, request_id)
);
create index smart_recent_attempts on public.smart_attempts (learner_id, submitted_at desc);
create index smart_diagnostics on public.smart_attempts using gin (error_codes);

create table public.smart_mastery (
  learner_id uuid not null references auth.users(id) on delete cascade,
  concept text not null,
  skill text not null,
  title text not null,
  positive double precision not null default 0 check (positive >= 0),
  negative double precision not null default 0 check (negative >= 0),
  attempts integer not null default 0,
  successes integer not null default 0,
  independent integer not null default 0,
  assisted integer not null default 0,
  recognition integer not null default 0,
  production integer not null default 0,
  delayed integer not null default 0,
  contexts text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (learner_id, concept, skill)
);

create table public.smart_reviews (
  learner_id uuid not null references auth.users(id) on delete cascade,
  concept text not null,
  skill text not null,
  snapshot jsonb not null,
  model text not null check (model = 'FSRS-6'),
  retention numeric not null check (retention > 0 and retention < 1),
  schedule jsonb not null,
  due_at timestamptz not null,
  revision integer not null check (revision > 0),
  primary key (learner_id, concept, skill)
);
create index smart_reviews_due on public.smart_reviews (learner_id, due_at);

create table public.smart_review_events (
  assignment_id uuid primary key references public.smart_attempts(assignment_id) on delete cascade,
  learner_id uuid not null references auth.users(id) on delete cascade,
  concept text not null,
  skill text not null,
  previous jsonb,
  next jsonb not null,
  automatic text not null,
  final text not null,
  override_reason text,
  reviewed_at timestamptz not null default now(),
  foreign key (learner_id, concept, skill) references public.smart_reviews(learner_id, concept, skill) on delete cascade
);

do $$
declare tbl text;
begin
  foreach tbl in array array['smart_preferences','smart_sessions','smart_introductions','smart_assignments','smart_attempts','smart_mastery','smart_reviews','smart_review_events'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('revoke all on public.%I from public, anon, authenticated', tbl);
    execute format('grant select, insert, update, delete on public.%I to service_role', tbl);
  end loop;
end $$;

create function public.smart_assign(p_learner uuid, p_session uuid, p_snapshot jsonb, p_key text, p_reason text, p_corrective boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.smart_sessions; next_no integer; pending uuid; concept_key text; introduced boolean := false; cap int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select * into s from public.smart_sessions where id = p_session and learner_id = p_learner for update;
  if not found then return jsonb_build_object('outcome','not_found'); end if;
  if s.status <> 'active' then return jsonb_build_object('outcome','complete'); end if;
  select id into pending from public.smart_assignments where session_id = s.id and answered_at is null;
  if found then return jsonb_build_object('outcome','pending','id',pending); end if;
  select coalesce(max(sequence),0) + 1 into next_no from public.smart_assignments where session_id = s.id;
  if p_snapshot is null or next_no > s.budget then
    update public.smart_sessions set status = 'complete', completed_at = now(), bank = '[]' where id = s.id;
    return jsonb_build_object('outcome','complete');
  end if;
  concept_key := p_snapshot #>> '{question,concept}';
  if s.mode = 'smart' and not p_corrective and not exists (select 1 from public.smart_introductions where learner_id = p_learner and concept = concept_key) then
    cap := (s.preferences ->> 'newLimit')::int;
    if (select count(*) from public.smart_introductions where learner_id = p_learner
          and introduced_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') >= cap then
      return jsonb_build_object('outcome','limit');
    end if;
    introduced := true;
  end if;
  insert into public.smart_assignments (session_id,sequence,candidate_key,concept,skill,snapshot,reason,corrective,introduced)
  values (s.id,next_no,p_key,concept_key,p_snapshot #>> '{question,skill}',p_snapshot,p_reason,p_corrective,introduced) returning id into pending;
  return jsonb_build_object('outcome','assigned','id',pending);
end $$;

create function public.smart_hint(p_learner uuid, p_session uuid, p_assignment uuid, p_seen int)
returns int language plpgsql security invoker set search_path = '' as $$
declare result int;
begin
  update public.smart_assignments a set hint_count = least(greatest(a.hint_count,p_seen + 1), jsonb_array_length(a.snapshot -> 'hints'), 3)
  from public.smart_sessions s
  where a.id = p_assignment and a.session_id = p_session and s.id = a.session_id and s.learner_id = p_learner
    and s.status = 'active' and s.mode <> 'diagnostic' and a.answered_at is null and p_seen <= a.hint_count
  returning a.hint_count into result;
  return result;
end $$;

create function public.smart_commit(p_learner uuid, p_session uuid, p_assignment uuid, p_request uuid, p_hint int,
  p_result jsonb, p_evidence jsonb, p_review jsonb, p_confusion text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.smart_sessions; a public.smart_assignments; m public.smart_reviews; prior jsonb; e jsonb;
  skill_key text; revision_no integer; weight double precision; is_positive boolean; independent_attempt boolean;
  stamp timestamptz := now(); delayed_recall boolean := false; inserted_score jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  select * into s from public.smart_sessions where id = p_session and learner_id = p_learner for update;
  if not found then return jsonb_build_object('outcome','not_found'); end if;
  select * into a from public.smart_assignments where id = p_assignment and session_id = s.id for update;
  if not found then return jsonb_build_object('outcome','not_found'); end if;
  select evaluation into prior from public.smart_attempts where assignment_id = a.id and learner_id = p_learner;
  if found then return jsonb_build_object('outcome','replayed','feedback',prior); end if;
  if s.status <> 'active' then return jsonb_build_object('outcome','closed'); end if;
  if a.hint_count <> p_hint then return jsonb_build_object('outcome','stale'); end if;
  if exists (select 1 from public.smart_attempts where learner_id = p_learner and request_id = p_request) then return jsonb_build_object('outcome','request_conflict'); end if;
  if p_review is not null then
    skill_key := p_review ->> 'skill';
    select * into m from public.smart_reviews where learner_id = p_learner and concept = a.concept and skill = skill_key for update;
    revision_no := coalesce(m.revision, 0);
    if revision_no <> (p_review ->> 'revision')::integer then return jsonb_build_object('outcome','stale'); end if;
    delayed_recall := revision_no > 0 and p_hint = 0 and m.due_at <= stamp and p_review->>'automatic' in ('Good','Easy');
  end if;
  insert into public.smart_attempts (assignment_id,learner_id,request_id,status,score,response_ms,original,evaluation,assistance,error_codes,confusion)
  values (a.id,p_learner,p_request,p_result->>'status',(p_result->>'score')::numeric,
    greatest(0, floor(extract(epoch from (stamp - a.presented_at)) * 1000)), p_result->'original', p_result,p_hint,
    array(select jsonb_array_elements_text(p_result->'errors')),p_confusion) returning evaluation into inserted_score;
  if a.introduced and p_result->>'status' not in ('skipped','invalid_question') then
    insert into public.smart_introductions (learner_id,concept,introduced_at) values (p_learner,a.concept,stamp)
    on conflict (learner_id,concept) do nothing;
  end if;
  update public.smart_assignments set answered_at = stamp,
    introduced = a.introduced and p_result->>'status' not in ('skipped','invalid_question') where id = a.id;
  for e in select value from jsonb_array_elements(p_evidence) loop
    weight := (e->>'weight')::double precision;
    if a.corrective or weight <= 0 then continue; end if;
    skill_key := e->>'skill';
    is_positive := (e->>'positive')::boolean;
    independent_attempt := (e->>'independent')::boolean;
    insert into public.smart_mastery as current_skill (learner_id,concept,skill,title,positive,negative,attempts,successes,independent,assisted,recognition,production,delayed,contexts,updated_at)
    values (p_learner,a.concept,skill_key,a.snapshot #>> '{question,title}',
      case when is_positive then weight else 0 end, case when is_positive then 0 else weight end, 1, is_positive::int,
      (is_positive and independent_attempt)::int, (is_positive and p_hint > 0)::int,
      (is_positive and a.snapshot #>> '{question,input}' = 'choice')::int,
      (is_positive and skill_key in ('production','spelling','conjugation','construction'))::int,
      (is_positive and delayed_recall and skill_key = p_review->>'skill')::int,
      array[a.snapshot #>> '{question,template}'],stamp)
    on conflict (learner_id,concept,skill) do update set
      positive = current_skill.positive * power(0.5, greatest(0, extract(epoch from (stamp - current_skill.updated_at))) / 7776000) + excluded.positive,
      negative = current_skill.negative * power(0.5, greatest(0, extract(epoch from (stamp - current_skill.updated_at))) / 7776000) + excluded.negative,
      attempts = current_skill.attempts + 1, successes = current_skill.successes + excluded.successes,
      independent = current_skill.independent + excluded.independent, assisted = current_skill.assisted + excluded.assisted,
      recognition = current_skill.recognition + excluded.recognition, production = current_skill.production + excluded.production,
      delayed = current_skill.delayed + excluded.delayed,
      contexts = case when excluded.contexts[1] = any(current_skill.contexts) then current_skill.contexts else current_skill.contexts || excluded.contexts end,
      updated_at = stamp;
  end loop;
  if p_review is not null then
    skill_key := p_review->>'skill';
    insert into public.smart_reviews (learner_id,concept,skill,snapshot,model,retention,schedule,due_at,revision)
    values (p_learner,a.concept,skill_key,a.snapshot,'FSRS-6',(p_review->>'retention')::numeric,
      p_review->'schedule',(p_review->>'due')::timestamptz,revision_no + 1)
    on conflict (learner_id,concept,skill) do update set schedule = excluded.schedule, due_at = excluded.due_at,
      revision = excluded.revision, snapshot = excluded.snapshot, retention = excluded.retention;
    insert into public.smart_review_events (assignment_id,learner_id,concept,skill,previous,next,automatic,final,override_reason)
    values (a.id,p_learner,a.concept,skill_key,m.schedule,p_review->'schedule',p_review->>'automatic',p_review->>'final',p_review->>'overrideReason');
  end if;
  return jsonb_build_object('outcome','saved','feedback',inserted_score);
end $$;

create function public.smart_complete(p_learner uuid, p_session uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_learner::text, 7));
  update public.smart_sessions set status = 'complete', completed_at = coalesce(completed_at, now()), bank = '[]'
  where learner_id = p_learner and id = p_session;
  return found;
end $$;

revoke execute on function public.smart_assign(uuid,uuid,jsonb,text,text,boolean), public.smart_hint(uuid,uuid,uuid,int),
  public.smart_commit(uuid,uuid,uuid,uuid,int,jsonb,jsonb,jsonb,text), public.smart_complete(uuid,uuid) from public, anon, authenticated;
grant execute on function public.smart_assign(uuid,uuid,jsonb,text,text,boolean), public.smart_hint(uuid,uuid,uuid,int),
  public.smart_commit(uuid,uuid,uuid,uuid,int,jsonb,jsonb,jsonb,text), public.smart_complete(uuid,uuid) to service_role;
