-- Retain the Smart Practice limit and allow longer, resumable course assessments.
alter table public.smart_sessions drop constraint smart_sessions_budget_check;
alter table public.smart_sessions add constraint smart_sessions_budget_check
  check (budget between 1 and 24 or (course_scope is not null and budget between 25 and 256));
