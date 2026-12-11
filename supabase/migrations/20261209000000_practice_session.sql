create function public.sample_practice_material(
  requested_subjects text[], requested_levels public.jlpt_level[], question_count integer
)
returns table (subject text, level public.jlpt_level, term text, reading text, answer text)
language sql volatile security invoker
set search_path = ''
as $$
  with candidates as (
    select 'Kanji' as subject, k.level, k.character as term, '' as reading, k.character as entry_id, null::text as answer
    from public.kanji k
    where 'Kanji' = any(requested_subjects) and k.level = any(requested_levels)
    union all
    select 'Vocabulary', v.level, v.word, v.reading, v.id, null
    from public.vocabulary v
    where 'Vocabulary' = any(requested_subjects) and v.level = any(requested_levels)
    union all
    select 'Grammar', g.level, g.pattern, '', g.id, g.meaning
    from public.grammar_patterns g
    where 'Grammar' = any(requested_subjects) and g.level = any(requested_levels) and btrim(g.meaning) <> ''
    union all
    select 'Radicals', k.level, k.character, '', k.character, k.radical
    from public.kanji k
    where 'Radicals' = any(requested_subjects) and k.level = any(requested_levels) and btrim(k.radical) <> ''
  ), ranked as (
    select c.*, row_number() over (partition by c.subject, c.level order by random()) as position
    from candidates c
  ), sampled as materialized (
    select r.* from ranked r
    order by r.position, random()
    limit least(greatest(question_count, 1), 100) * 3 + 80
  )
  select s.subject, s.level, s.term, s.reading,
    coalesce(s.answer, case
      when s.subject = 'Kanji' then (
        select m.meaning from public.kanji_meanings m
        where m.kanji_character = s.entry_id and btrim(m.meaning) <> ''
        order by (m.language = 'en') desc, m.position, m.meaning limit 1
      )
      when s.subject = 'Vocabulary' then (
        select m.meaning from public.vocabulary_meanings m
        where m.vocabulary_id = s.entry_id and btrim(m.meaning) <> ''
        order by (m.language = 'en') desc, m.position, m.meaning limit 1
      )
    end) as answer
  from sampled s
  order by s.position;
$$;

revoke execute on function public.sample_practice_material(text[], public.jlpt_level[], integer) from public;
grant execute on function public.sample_practice_material(text[], public.jlpt_level[], integer) to anon, authenticated;
