-- Evidence from a lesson or diagnostic represents previously studied material.
-- Allow the existing Smart planner to review it even when the new-item cap is zero.
create or replace function public.smart_assign(p_learner uuid, p_session uuid, p_snapshot jsonb, p_key text, p_reason text, p_corrective boolean)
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
  if s.mode = 'smart' and not p_corrective
    and not exists (select 1 from public.smart_introductions where learner_id = p_learner and concept = concept_key)
    and not exists (select 1 from public.smart_mastery where learner_id = p_learner and concept = concept_key) then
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
