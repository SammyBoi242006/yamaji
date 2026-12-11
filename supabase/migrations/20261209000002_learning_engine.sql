create function public.sample_learning_material(
  requested_subjects text[], requested_levels public.jlpt_level[], question_count integer, focus_keys text[]
)
returns table (subject text, level public.jlpt_level, item_key text, term text, reading text,
               glosses text[], on_readings text[], kun_readings text[], formation text)
language sql volatile security invoker
set search_path = ''
as $$
  with candidates as (
    select 'Kanji' as subject, k.level, 'kanji:' || k.character as item_key, k.character as term,
           k.character as entry_id, '' as reading, null::text as meaning, null::text as formation
    from public.kanji k
    where 'Kanji' = any(requested_subjects) and k.level = any(requested_levels)
    union all
    select 'Vocabulary', v.level, 'vocab:' || v.id, v.word, v.id, v.reading, null, null
    from public.vocabulary v
    where 'Vocabulary' = any(requested_subjects) and v.level = any(requested_levels)
    union all
    select 'Grammar', g.level, 'grammar:' || g.id, g.pattern, g.id, '', g.meaning, g.formation
    from public.grammar_patterns g
    where 'Grammar' = any(requested_subjects) and g.level = any(requested_levels) and btrim(g.meaning) <> ''
    union all
    select 'Radicals', k.level, 'radical:' || k.character, k.character, k.character, '', k.radical, null
    from public.kanji k
    where 'Radicals' = any(requested_subjects) and k.level = any(requested_levels) and btrim(k.radical) <> ''
  ), ranked as (
    select c.*, c.item_key = any(focus_keys) as focused,
           row_number() over (partition by c.subject, c.level order by (c.item_key = any(focus_keys)) desc, random()) as position
    from candidates c
  ), sampled as materialized (
    select r.* from ranked r
    order by r.focused desc, r.position, random()
    limit least(greatest(question_count, 1), 100) * 3 + 100
  )
  select s.subject, s.level, s.item_key, s.term, s.reading,
    case s.subject
      when 'Kanji' then array(select m.meaning from public.kanji_meanings m
        where m.kanji_character = s.entry_id and m.language = 'en' and btrim(m.meaning) <> ''
        order by m.position, m.meaning)
      when 'Vocabulary' then array(select m.meaning from public.vocabulary_meanings m
        where m.vocabulary_id = s.entry_id and m.language = 'en' and btrim(m.meaning) <> ''
        order by m.position, m.meaning)
      else array[s.meaning]
    end,
    case when s.subject = 'Kanji' then array(select r.reading from public.kanji_readings r
      where r.kanji_character = s.entry_id and r.reading_type = 'on' order by r.position, r.reading) else '{}'::text[] end,
    case when s.subject = 'Kanji' then array(select r.reading from public.kanji_readings r
      where r.kanji_character = s.entry_id and r.reading_type = 'kun' order by r.position, r.reading) else '{}'::text[] end,
    s.formation
  from sampled s
  order by s.focused desc, s.position;
$$;

revoke execute on function public.sample_learning_material(text[], public.jlpt_level[], integer, text[]) from public;
grant execute on function public.sample_learning_material(text[], public.jlpt_level[], integer, text[]) to anon, authenticated;
