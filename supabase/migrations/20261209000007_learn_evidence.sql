-- Read a bounded window of original attempt events. Derived Learn state is not a second mastery store.
create function public.learn_evidence(
  p_learner uuid, p_course text, p_version int, p_preview boolean, p_published jsonb, p_concepts jsonb, p_limit int
) returns table (
  assignment_id uuid, session_id uuid, snapshot jsonb, evaluation jsonb, submitted_at timestamptz,
  assistance smallint, confusion text, corrective boolean
) language sql stable security invoker set search_path = '' as $$
  select a.id, a.session_id, a.snapshot,
    (t.evaluation - 'expected' - 'accepted' - 'normalized' - 'reading' - 'correction' - 'explanation' - 'original') ||
      case when a.snapshot #>> '{question,input}' = 'choice'
        then jsonb_build_object('original', t.evaluation->'original') else '{}'::jsonb end,
    t.submitted_at, t.assistance, t.confusion, a.corrective
  from public.smart_attempts t
  join public.smart_assignments a on a.id = t.assignment_id
  join public.smart_sessions s on s.id = a.session_id and s.learner_id = p_learner
  left join public.course_runs r on r.id = s.course_scope and r.learner_id = p_learner
  where t.learner_id = p_learner and a.concept in (select jsonb_array_elements_text(p_concepts))
    and t.submitted_at >= now() - interval '90 days'
    and a.snapshot #>> '{question,level}' = 'N5'
    and t.status in ('correct', 'incorrect', 'partially_correct')
    and (
      p_preview and r.course_key = p_course and r.version = p_version
      or not p_preview and (s.course_scope is null or r.course_key = p_course and
        r.version in (select jsonb_array_elements_text(p_published)::int))
        and coalesce(a.snapshot->>'previewPractice', 'false') = 'false'
        and coalesce(t.evaluation #>> '{educational,preview}', 'false') = 'false'
    )
  order by t.submitted_at desc, t.assignment_id desc
  limit least(greatest(p_limit, 0), 120)
$$;

revoke execute on function public.learn_evidence(uuid,text,int,boolean,jsonb,jsonb,int) from public, anon, authenticated;
grant execute on function public.learn_evidence(uuid,text,int,boolean,jsonb,jsonb,int) to service_role;
