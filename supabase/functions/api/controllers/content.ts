import type { RequestContext } from "../_shared/auth.ts";
import { cacheHeaders, json, problem } from "../_shared/http.ts";
import {
  getGrammar, getKanji, getRadical, getVocabulary, kanjiVocabulary,
  listGrammar, listKanji, listRadicals, listVocabulary, searchContent, vocabularySentences,
  type LevelName,
} from "../repositories/content.ts";
import { getQuestions, submitAnswer, type QuestionSubject } from "../services/practice.ts";
import { practiceSession } from "../services/practiceSession.ts";
import { learningSession } from "../services/learningSession.ts";

const levels = new Set(["N5", "N4", "N3", "N2", "N1"]);
const subjects = new Set(["KANJI", "VOCABULARY", "GRAMMAR"]);
const pageParams = (url: URL) => {
  const limit = Number(url.searchParams.get("limit") || 25);
  const offset = Number(url.searchParams.get("offset") || 0);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 100000) return null;
  const rawLevel = url.searchParams.get("level") || undefined;
  if (rawLevel && !levels.has(rawLevel)) return null;
  return { limit, offset, level: rawLevel as LevelName | undefined };
};
const page = (result: { data: unknown[]; total: number }, limit: number, offset: number) =>
  json({ data: result.data, pagination: { total: result.total, limit, offset, hasMore: offset + result.data.length < result.total } }, 200, cacheHeaders());

export async function contentController(req: Request, ctx: RequestContext, path: string, url: URL) {
  const segments = path.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  const root = segments[0];
  if (root === "practice" && segments[1] === "learning" && req.method === "POST") {
    if (segments.length === 2) return learningSession(req, ctx, false);
    if (segments.length === 3 && segments[2] === "submit") return learningSession(req, ctx, true);
  }
  if (root === "practice" && segments[1] === "session" && req.method === "POST") {
    if (segments.length === 2) return practiceSession(req, ctx, false);
    if (segments.length === 3 && segments[2] === "submit") return practiceSession(req, ctx, true);
  }
  if (root === "library" && segments.length === 2 && segments[1] === "counts" && req.method === "GET") {
    const { data, error } = await ctx.db.rpc("library_level_counts");
    if (error) throw error;
    return json({ data }, 200, cacheHeaders());
  }
  const params = pageParams(url);
  if (!params && ["kanji", "vocabulary", "grammar", "radicals"].includes(root)) return problem(400, "INVALID_QUERY", "Use a valid JLPT level and limit 1–100 with a nonnegative offset.");

  if (root === "kanji" && segments.length === 1 && req.method === "GET")
    return page(await listKanji(ctx.db, params!.level, params!.limit, params!.offset, url.searchParams.get("q") || undefined), params!.limit, params!.offset);
  if (root === "kanji" && segments.length === 2 && req.method === "GET") {
    const item = await getKanji(ctx.db, segments[1]);
    return item ? json({ data: item }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Kanji not found.");
  }
  if (root === "kanji" && segments.length === 3 && segments[2] === "vocabulary" && req.method === "GET") {
    const data = await kanjiVocabulary(ctx.db, segments[1]);
    return data ? json({ data }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Kanji not found.");
  }

  if (root === "vocabulary" && segments.length === 1 && req.method === "GET")
    return page(await listVocabulary(ctx.db, params!.level, params!.limit, params!.offset, url.searchParams.get("q") || undefined), params!.limit, params!.offset);
  if (root === "vocabulary" && segments.length === 2 && req.method === "GET") {
    const item = await getVocabulary(ctx.db, segments[1]);
    return item ? json({ data: item }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Vocabulary entry not found.");
  }
  if (root === "vocabulary" && segments.length === 3 && segments[2] === "sentences" && req.method === "GET") {
    const data = await vocabularySentences(ctx.db, segments[1], url.searchParams.has("limit") ? params!.limit : undefined);
    return data ? json({ data }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Vocabulary entry not found.");
  }

  if (root === "grammar" && segments.length === 1 && req.method === "GET")
    return page(await listGrammar(ctx.db, params!.level, params!.limit, params!.offset, url.searchParams.get("q") || undefined), params!.limit, params!.offset);
  if (root === "grammar" && segments.length === 2 && req.method === "GET") {
    const item = await getGrammar(ctx.db, segments[1]);
    return item ? json({ data: item }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Grammar pattern not found.");
  }

  if (root === "radicals" && segments.length === 1 && req.method === "GET")
    return page(await listRadicals(ctx.db, params!.limit, params!.offset, url.searchParams.get("q") || undefined), params!.limit, params!.offset);
  if (root === "radicals" && segments.length === 2 && req.method === "GET") {
    const item = await getRadical(ctx.db, segments[1]);
    return item ? json({ data: item }, 200, cacheHeaders()) : problem(404, "NOT_FOUND", "Radical not found.");
  }

  if (root === "search" && segments.length === 1 && req.method === "GET") {
    const q = (url.searchParams.get("q") || "").trim();
    const limit = Number(url.searchParams.get("limit") || 10);
    if (!q || q.length > 50 || !Number.isInteger(limit) || limit < 1 || limit > 25)
      return problem(400, "INVALID_QUERY", "Search requires q (1–50 characters) and limit (1–25).");
    return json({ data: await searchContent(ctx.db, q, limit) }, 200, cacheHeaders(30));
  }

  if (root === "questions" && segments.length === 1 && req.method === "GET") {
    const subject = (url.searchParams.get("subject") || "").toUpperCase();
    const rawLevels = (url.searchParams.get("levels") || url.searchParams.get("level") || "N5").split(",");
    const limit = Number(url.searchParams.get("limit") || 10);
    const offset = Number(url.searchParams.get("offset") || 0);
    if (!subjects.has(subject) || rawLevels.some((x) => !levels.has(x)) || !Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0)
      return problem(400, "INVALID_QUERY", "Choose a subject, valid JLPT levels, and a limit from 1 to 100.");
    return json(await getQuestions(ctx.db, subject as QuestionSubject, rawLevels as LevelName[], limit, offset));
  }

  if (root === "practice" && segments.length === 2 && segments[1] === "submit" && req.method === "POST") {
    let body: any;
    try { body = await req.json(); } catch { return problem(400, "INVALID_BODY", "Request body must be valid JSON."); }
    const subject = String(body?.subject || "").toUpperCase();
    const level = String(body?.level || "").toUpperCase();
    const questionId = body?.questionId;
    const optionId = body?.optionId;
    if (!subjects.has(subject) || !levels.has(level) || typeof questionId !== "string" || questionId.length > 64 || typeof optionId !== "string" || optionId.length > 64)
      return problem(400, "INVALID_BODY", "Provide subject, level, questionId, and optionId.");
    const result = await submitAnswer(ctx.db, subject as QuestionSubject, level as LevelName, questionId, optionId);
    if (!result.found) return problem(404, "QUESTION_NOT_FOUND", "Question is unavailable for this level.");
    if (!result.validOption) return problem(400, "INVALID_OPTION", "That option does not belong to this question.");
    return json({ correct: result.correct, correctAnswer: result.correct ? undefined : result.correctAnswer });
  }

  return null;
}
