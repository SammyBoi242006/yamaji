-- Run against a local or disposable Supabase database after applying migrations.
begin;

insert into auth.users (id) values
  ('06770000-0000-0000-0000-000000000001'),
  ('06770000-0000-0000-0000-000000000002');

set local role authenticated;
do $$
begin
  if has_table_privilege(current_user, 'public.smart_assignments', 'select')
    or has_table_privilege(current_user, 'public.smart_mastery', 'update')
    or has_function_privilege(current_user, 'public.smart_complete(uuid,uuid)', 'execute') then
    raise exception 'Mobile clients have direct access to the private learning store';
  end if;
end $$;

set local role service_role;
do $$
declare
  learner constant uuid := '06770000-0000-0000-0000-000000000001';
  stranger constant uuid := '06770000-0000-0000-0000-000000000002';
  snapshot constant jsonb := '{"question":{"concept":"eat","title":"食べます","skill":"conjugation","input":"text","template":"cloze"},"hints":["Daily habit"]}';
  evaluation constant jsonb := '{"status":"correct","score":1,"original":"eat","errors":[]}';
  evidence constant jsonb := '[{"skill":"contextual","positive":true,"weight":0.75,"independent":true}]';
  reply jsonb;
  sid uuid;
  aid uuid;
begin
  insert into public.smart_sessions (learner_id, mode, budget, preferences, bank)
  values (learner, 'smart', 4, '{"newLimit":1}', '[]') returning id into sid;
  if public.smart_assign(stranger, sid, snapshot, 'a', 'new_item', false)->>'outcome' <> 'not_found' then
    raise exception 'A different learner could assign this session';
  end if;
  reply := public.smart_assign(learner, sid, snapshot, 'a', 'new_item', false);
  if reply->>'outcome' <> 'assigned' then raise exception 'Expected a new assignment'; end if;
  aid := (reply->>'id')::uuid;
  if public.smart_assign(learner, sid, snapshot, 'a', 'new_item', false)->>'id' <> aid::text then
    raise exception 'Assignment retry created a duplicate';
  end if;
  if public.smart_hint(learner, sid, aid, 0) <> 1 or public.smart_hint(learner, sid, aid, 0) <> 1 then
    raise exception 'Hint retry revealed an additional hint';
  end if;
  if public.smart_commit(learner, sid, aid, aid, 0, evaluation, evidence, null, null)->>'outcome' <> 'stale' then
    raise exception 'Attempt used an outdated assistance count';
  end if;
  if public.smart_commit(stranger, sid, aid, aid, 1, evaluation, evidence, null, null)->>'outcome' <> 'not_found' then
    raise exception 'A different learner could submit to this session';
  end if;
  if public.smart_commit(learner, sid, aid, aid, 1, evaluation, evidence, null, null)->>'outcome' <> 'saved'
    or public.smart_commit(learner, sid, aid, aid, 1, evaluation, evidence, null, null)->>'outcome' <> 'replayed' then
    raise exception 'Attempt retry was not idempotent';
  end if;
  if not exists (select 1 from public.smart_mastery where learner_id = learner and concept = 'eat' and skill = 'contextual' and attempts = 1)
    or exists (select 1 from public.smart_mastery where learner_id = learner and skill = 'conjugation')
    or exists (select 1 from public.smart_reviews where learner_id = learner) then
    raise exception 'Semantic acceptance gave unsupported credit or scheduled Japanese recall';
  end if;
  reply := public.smart_assign(learner, sid, jsonb_set(snapshot, '{question,concept}', '"other"'), 'b', 'new_item', false);
  if reply->>'outcome' <> 'limit' then raise exception 'Daily new-item cap was bypassed'; end if;
  if public.smart_complete(stranger, sid) or not public.smart_complete(learner, sid) then
    raise exception 'Session completion did not enforce learner ownership';
  end if;
end $$;

rollback;
