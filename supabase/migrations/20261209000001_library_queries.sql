create index if not exists kanji_level_character_idx on public.kanji (level, character);
create index if not exists grammar_level_pattern_id_idx on public.grammar_patterns (level, pattern, id);
create index if not exists kanji_radicals_radical_character_idx on public.kanji_radicals (radical_character, kanji_character);
create index if not exists vocabulary_kanji_character_position_idx on public.vocabulary_kanji (kanji_character, position, vocabulary_id);
create index if not exists vocabulary_sentences_position_idx on public.vocabulary_sentences (vocabulary_id, position, sentence_id);

create function public.library_level_counts()
returns table (subject text, level public.jlpt_level, total integer)
language sql stable security invoker
set search_path = ''
as $$
  select 'Kanji', k.level, count(*)::integer from public.kanji k group by k.level
  union all
  select 'Vocabulary', v.level, count(*)::integer from public.vocabulary v group by v.level
  union all
  select 'Grammar', g.level, count(*)::integer from public.grammar_patterns g group by g.level;
$$;

revoke execute on function public.library_level_counts() from public;
grant execute on function public.library_level_counts() to anon, authenticated;
