alter table public.profiles
  add column onboarding_completed boolean not null default false,
  add column target_level public.jlpt_level not null default 'N5',
  add column daily_goal_minutes smallint not null default 10
    check (daily_goal_minutes between 5 and 120),
  add column preferred_subjects public.content_subject[] not null
    default array['KANJI', 'VOCABULARY', 'GRAMMAR']::public.content_subject[];
