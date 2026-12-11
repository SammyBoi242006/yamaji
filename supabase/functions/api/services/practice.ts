import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { practiceMaterial, type LevelName } from "../repositories/content.ts";

export type QuestionSubject = "KANJI" | "VOCABULARY" | "GRAMMAR";
type Option = { id: string; text: string };
type Question = { id: string; subject: QuestionSubject; level: LevelName; prompt: string; options: Option[] };

async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, "0")).join("").slice(0, 20);
}

function answerOf(subject: QuestionSubject, item: any): string {
  if (subject === "GRAMMAR") return String(item.meaning || "").trim();
  const meanings = [...(item.meanings || [])].sort((a, b) => a.position - b.position);
  return String(meanings.find((x: any) => x.language === "en")?.meaning || meanings[0]?.meaning || "").trim();
}

function promptOf(subject: QuestionSubject, item: any) {
  if (subject === "KANJI") return `Choose the meaning of ${item.character}`;
  if (subject === "VOCABULARY") return `What does ${item.word} (${item.reading}) mean?`;
  return `What does ${item.pattern} express?`;
}

async function makeQuestion(subject: QuestionSubject, item: any, rows: any[]): Promise<{ question: Question; answer: string }> {
  const answer = answerOf(subject, item);
  const itemId = subject === "KANJI" ? item.character : item.id;
  const id = await digest(`${subject}:${itemId}`);
  const start = rows.findIndex((row) => (subject === "KANJI" ? row.character : row.id) === itemId);
  const distractors: string[] = [];
  for (let n = 1; n < rows.length && distractors.length < 3; n++) {
    const row = rows[(start + n) % rows.length];
    const value = answerOf(subject, row);
    if (value && value !== answer && !distractors.includes(value)) distractors.push(value);
  }
  const values = [answer, ...distractors].map((text) => ({ text, key: `${id}:${text}` }));
  let seed = 2166136261;
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  for (let i = values.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
    const j = (seed >>> 0) % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  const options: Option[] = [];
  for (const value of values) options.push({ id: await digest(value.key), text: value.text });
  return { question: { id, subject, level: item.level, prompt: promptOf(subject, item), options }, answer };
}

export async function getQuestions(db: SupabaseClient, subject: QuestionSubject, levels: LevelName[], limit: number, offset: number) {
  const rows = await practiceMaterial(db, subject, levels);
  const page = rows.slice(offset, offset + limit);
  const data = [];
  for (const item of page) {
    const sameLevel = rows.filter((row) => row.level === item.level);
    const value = await makeQuestion(subject, item, sameLevel);
    data.push(value.question);
  }
  return { data, total: rows.length, limit, offset };
}

export async function submitAnswer(db: SupabaseClient, subject: QuestionSubject, level: LevelName, questionId: string, optionId: string) {
  const rows = await practiceMaterial(db, subject, [level]);
  for (const item of rows) {
    const itemId = subject === "KANJI" ? item.character : item.id;
    if (await digest(`${subject}:${itemId}`) === questionId) {
      const value = await makeQuestion(subject, item, rows);
      const selected = value.question.options.find((option) => option.id === optionId);
      if (!selected) return { found: true, validOption: false };
      const correctOption = value.question.options.find((option) => option.text === value.answer);
      return { found: true, validOption: true, correct: selected.id === correctOption?.id, correctAnswer: value.answer };
    }
  }
  return { found: false, validOption: false };
}
