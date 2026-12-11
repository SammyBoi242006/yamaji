create extension if not exists pgcrypto with schema extensions;

create type public.jlpt_level as enum ('N5', 'N4', 'N3', 'N2', 'N1');
create type public.content_subject as enum ('KANJI', 'VOCABULARY', 'GRAMMAR');

create table public.dataset_sources (
  id text primary key,
  name text not null,
  source_url text not null,
  version text not null,
  license text not null,
  attribution text not null,
  downloaded_at timestamptz not null,
  notes text
);

create table public.kanji (
  character text primary key check (char_length(character) = 1),
  level public.jlpt_level not null,
  strokes smallint check (strokes is null or strokes > 0),
  grade smallint check (grade is null or grade > 0),
  frequency_rank integer check (frequency_rank is null or frequency_rank > 0),
  radical text,
  radical_number smallint,
  source_id text not null references public.dataset_sources(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kanji_readings (
  id uuid primary key default gen_random_uuid(),
  kanji_character text not null references public.kanji(character) on delete cascade,
  reading text not null,
  reading_type text not null check (reading_type in ('on', 'kun', 'nanori')),
  position smallint not null check (position >= 0),
  source_id text not null references public.dataset_sources(id),
  unique (kanji_character, reading, reading_type)
);

create table public.kanji_meanings (
  id uuid primary key default gen_random_uuid(),
  kanji_character text not null references public.kanji(character) on delete cascade,
  language text not null default 'en',
  meaning text not null,
  position smallint not null check (position >= 0),
  source_id text not null references public.dataset_sources(id),
  unique (kanji_character, language, meaning)
);

create table public.vocabulary (
  id text primary key,
  word text not null,
  reading text not null,
  romaji text,
  level public.jlpt_level not null,
  jmdict_id bigint,
  part_of_speech text[] not null default '{}',
  source_id text not null references public.dataset_sources(id),
  unique (word, reading),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index vocabulary_word_idx on public.vocabulary (word);
create index vocabulary_reading_idx on public.vocabulary (reading);
create index vocabulary_level_idx on public.vocabulary (level, word);

create table public.vocabulary_meanings (
  id uuid primary key default gen_random_uuid(),
  vocabulary_id text not null references public.vocabulary(id) on delete cascade,
  language text not null default 'en',
  meaning text not null,
  position smallint not null check (position >= 0),
  source_id text not null references public.dataset_sources(id),
  unique (vocabulary_id, language, meaning)
);

create table public.vocabulary_kanji (
  vocabulary_id text not null references public.vocabulary(id) on delete cascade,
  kanji_character text not null references public.kanji(character),
  position smallint not null check (position >= 0),
  source_id text not null references public.dataset_sources(id),
  primary key (vocabulary_id, kanji_character)
);

create table public.grammar_patterns (
  id text primary key,
  pattern text not null,
  romaji text,
  level public.jlpt_level not null,
  meaning text not null,
  formation text,
  tags text[] not null default '{}',
  notes text,
  source_id text not null references public.dataset_sources(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sentences (
  id text primary key,
  japanese text not null,
  furigana text,
  english text,
  tatoeba_id bigint,
  source_id text not null references public.dataset_sources(id),
  unique (source_id, tatoeba_id)
);

create table public.vocabulary_sentences (
  vocabulary_id text not null references public.vocabulary(id) on delete cascade,
  sentence_id text not null references public.sentences(id) on delete cascade,
  position smallint not null default 0 check (position >= 0),
  primary key (vocabulary_id, sentence_id)
);

create table public.grammar_sentences (
  grammar_id text not null references public.grammar_patterns(id) on delete cascade,
  sentence_id text not null references public.sentences(id) on delete cascade,
  position smallint not null default 0 check (position >= 0),
  primary key (grammar_id, sentence_id)
);

create table public.radicals (
  character text primary key check (char_length(character) = 1),
  radical_number smallint,
  source_id text not null references public.dataset_sources(id)
);

create table public.kanji_radicals (
  kanji_character text not null references public.kanji(character) on delete cascade,
  radical_character text not null references public.radicals(character),
  primary key (kanji_character, radical_character)
);

create table public.stroke_orders (
  kanji_character text primary key references public.kanji(character) on delete cascade,
  storage_path text not null,
  paths text[] not null default '{}',
  source_id text not null references public.dataset_sources(id),
  license text not null,
  attribution text not null
);

create table public.practice_questions (
  id text primary key,
  subject public.content_subject not null,
  level public.jlpt_level not null,
  prompt text not null,
  answer_option_id text,
  source_id text not null references public.dataset_sources(id),
  created_at timestamptz not null default now()
);

create table public.practice_question_options (
  id text primary key,
  question_id text not null references public.practice_questions(id) on delete cascade,
  option_text text not null,
  position smallint not null check (position >= 0),
  unique (question_id, position),
  unique (question_id, option_text)
);

alter table public.practice_questions
  add constraint practice_questions_answer_option_fk
  foreign key (answer_option_id) references public.practice_question_options(id)
  deferrable initially deferred;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  onboarding_completed boolean not null default false,
  target_level public.jlpt_level not null default 'N5',
  daily_goal_minutes smallint not null default 10 check (daily_goal_minutes between 5 and 120),
  preferred_subjects public.content_subject[] not null default array['KANJI', 'VOCABULARY', 'GRAMMAR']::public.content_subject[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger kanji_updated_at before update on public.kanji
for each row execute function public.set_updated_at();
create trigger vocabulary_updated_at before update on public.vocabulary
for each row execute function public.set_updated_at();
create trigger grammar_patterns_updated_at before update on public.grammar_patterns
for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

grant usage on schema public to anon, authenticated;
grant select on public.dataset_sources, public.kanji, public.kanji_readings,
  public.kanji_meanings, public.vocabulary, public.vocabulary_meanings,
  public.vocabulary_kanji, public.grammar_patterns, public.sentences,
  public.vocabulary_sentences, public.grammar_sentences, public.radicals,
  public.kanji_radicals, public.stroke_orders, public.practice_questions,
  public.practice_question_options to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant insert on public.profiles to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'dataset_sources', 'kanji', 'kanji_readings', 'kanji_meanings',
    'vocabulary', 'vocabulary_meanings', 'vocabulary_kanji',
    'grammar_patterns', 'sentences', 'vocabulary_sentences',
    'grammar_sentences', 'radicals', 'kanji_radicals', 'stroke_orders',
    'practice_questions', 'practice_question_options'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy "Published N5 content is readable" on public.%I for select to anon, authenticated using (true)',
      table_name
    );
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "Users read their own profile" on public.profiles
for select to authenticated using ((select auth.uid()) = id);
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update their own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kanji-strokes', 'kanji-strokes', true, 2097152, array['image/svg+xml'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Kanji stroke SVGs are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'kanji-strokes');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
