import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export type PageResult = { data: unknown[]; total: number };
export type LevelName = "N5" | "N4" | "N3" | "N2" | "N1";
const kanjiFields = "character,level,strokes,grade,frequency_rank,radical,radical_number,readings:kanji_readings(reading,reading_type,position),meanings:kanji_meanings(meaning,language,position)";
const vocabFields = "id,word,reading,romaji,level,part_of_speech,meanings:vocabulary_meanings(meaning,language,position)";
const grammarFields = "id,pattern,romaji,level,meaning,formation,tags,notes,sentences:grammar_sentences(sentence:sentences(id,japanese,furigana,english),position)";

export async function listKanji(db: SupabaseClient, level: LevelName | undefined, limit: number, offset: number, q?: string): Promise<PageResult> {
  let query = db.from("kanji").select(kanjiFields, { count: "exact" }).order("character").range(offset, offset + limit - 1);
  if (level) query = query.eq("level", level);
  if (q) query = query.ilike("character", `%${q}%`);
  const { data, count, error } = await query;
  if (error) throw error;
  return { data: data || [], total: count || 0 };
}

export async function getKanji(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("kanji").select(kanjiFields + ",stroke_order:stroke_orders(paths)").eq("character", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function kanjiVocabulary(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("kanji")
    .select("links:vocabulary_kanji(vocabulary(id,word,reading,romaji,level,meanings:vocabulary_meanings(meaning,language,position)))")
    .eq("character", id).order("position", { referencedTable: "links" }).maybeSingle();
  if (error) throw error;
  return data ? data.links.map(row => row.vocabulary).filter(Boolean) : null;
}

export async function listVocabulary(db: SupabaseClient, level: LevelName | undefined, limit: number, offset: number, q?: string): Promise<PageResult> {
  let query = db.from("vocabulary").select(vocabFields, { count: "exact" }).order("word").order("id").range(offset, offset + limit - 1);
  if (level) query = query.eq("level", level);
  if (q) query = query.ilike("word", `%${q}%`);
  const { data, count, error } = await query;
  if (error) throw error;
  return { data: data || [], total: count || 0 };
}

export async function getVocabulary(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("vocabulary").select(vocabFields).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function vocabularySentences(db: SupabaseClient, id: string, limit?: number) {
  let query = db.from("vocabulary")
    .select("links:vocabulary_sentences(sentence:sentences(id,japanese,furigana,english,tatoeba_id))")
    .eq("id", id).order("position", { referencedTable: "links" });
  if (limit) query = query.limit(limit, { referencedTable: "links" });
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data ? data.links.map(row => row.sentence).filter(Boolean) : null;
}

export async function listGrammar(db: SupabaseClient, level: LevelName | undefined, limit: number, offset: number, q?: string): Promise<PageResult> {
  let query = db.from("grammar_patterns").select(grammarFields, { count: "exact" }).order("pattern").order("id").range(offset, offset + limit - 1);
  if (level) query = query.eq("level", level);
  if (q) query = query.ilike("pattern", `%${q}%`);
  const { data, count, error } = await query;
  if (error) throw error;
  return { data: data || [], total: count || 0 };
}

export async function getGrammar(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("grammar_patterns").select(grammarFields).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listRadicals(db: SupabaseClient, limit: number, offset: number, q?: string): Promise<PageResult> {
  let query = db.from("radicals")
    .select("character,radical_number,kanji:kanji_radicals(kanji:kanji(character,level,strokes))", { count: "exact" })
    .order("radical_number", { ascending: true, nullsFirst: false })
    .order("character")
    .range(offset, offset + limit - 1);
  if (q) query = query.ilike("character", `%${q}%`);
  const { data, count, error } = await query;
  if (error) throw error;
  return { data: data || [], total: count || 0 };
}

export async function getRadical(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("radicals")
    .select("character,radical_number,kanji:kanji_radicals(kanji:kanji(character,level,strokes))")
    .eq("character", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function searchContent(db: SupabaseClient, q: string, limit: number) {
  const pattern = `%${q}%`;
  const [kanji, vocabulary, grammar, radicals] = await Promise.all([
    db.from("kanji").select("character,level,radical").ilike("character", pattern).limit(limit),
    db.from("vocabulary").select("id,word,reading,level").ilike("word", pattern).limit(limit),
    db.from("grammar_patterns").select("id,pattern,meaning,level").ilike("pattern", pattern).limit(limit),
    db.from("radicals").select("character,radical_number").ilike("character", pattern).limit(limit),
  ]);
  for (const result of [kanji, vocabulary, grammar, radicals]) if (result.error) throw result.error;
  return {
    kanji: kanji.data || [], vocabulary: vocabulary.data || [], grammar: grammar.data || [], radicals: radicals.data || [],
  };
}

export async function practiceMaterial(db: SupabaseClient, subject: "KANJI" | "VOCABULARY" | "GRAMMAR", levels: LevelName[]) {
  const table = subject === "KANJI" ? "kanji" : subject === "VOCABULARY" ? "vocabulary" : "grammar_patterns";
  const fields = subject === "KANJI" ? kanjiFields : subject === "VOCABULARY" ? vocabFields : "id,pattern,meaning,level";
  const rows: any[] = [];
  const pageSize = 500;
  while (true) {
    const { data, error } = await db.from(table).select(fields).in("level", levels)
      .order(subject === "KANJI" ? "character" : subject === "VOCABULARY" ? "word" : "pattern")
      .order(subject === "KANJI" ? "character" : "id").range(rows.length, rows.length + pageSize - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < pageSize) return rows;
  }
}
