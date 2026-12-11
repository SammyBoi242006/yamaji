import type { RequestContext } from "../_shared/auth.ts";
import { json, problem } from "../_shared/http.ts";
import type { LevelName } from "../repositories/content.ts";
import { openTicket, quizTicketKey, sealTicket } from "./quizTicket.ts";

const subjects = ["Kanji", "Vocabulary", "Grammar", "Radicals"] as const;
const levels = ["N5", "N4", "N3", "N2", "N1"] as const;
type Subject = (typeof subjects)[number];
type Material = { subject: Subject; level: LevelName; term: string; reading: string; answer: string | null };
type AnswerKey = [correct: number, optionCount: number][];

function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function prompt({ subject, term, reading }: Material) {
  switch (subject) {
    case "Kanji": return `What does ${term} mean?`;
    case "Vocabulary": return `What does ${term}${reading && reading !== term ? ` (${reading})` : ""} mean?`;
    case "Grammar": return `What does ${term} express?`;
    case "Radicals": return `What is the primary radical of ${term}?`;
  }
}

function makeDeck(material: Material[], selected: Subject[], count: number) {
  const pools = new Map(selected.map(subject => [subject, material.filter(row => row.subject === subject && row.answer?.trim())]));
  const choices = new Map(Array.from(pools, ([subject, rows]) => [subject, [...new Set(rows.map(row => row.answer!.trim()))]]));
  const questions = [];
  const answerKey: AnswerKey = [];
  const order = shuffle(selected).filter(subject => choices.get(subject)!.length >= 2);
  for (let position = 0; questions.length < count && order.some(subject => position < pools.get(subject)!.length); position++) {
    for (const subject of order) {
      const row = pools.get(subject)![position];
      if (!row || questions.length === count) continue;
      const answer = row.answer!.trim();
      const options = shuffle([answer, ...shuffle(choices.get(subject)!.filter(value => value !== answer)).slice(0, 3)]);
      answerKey.push([options.indexOf(answer), options.length]);
      questions.push({
        id: String(questions.length), subject, level: row.level, term: row.term, prompt: prompt(row),
        options: options.map((text, id) => ({ id: String(id), text })),
      });
    }
  }
  return { questions, answerKey };
}

function validSelection<T extends string>(value: unknown, choices: readonly T[]): value is T[] {
  return Array.isArray(value) && value.length > 0 && value.length <= choices.length &&
    value.every(item => choices.includes(item)) && new Set(value).size === value.length;
}

export async function practiceSession(req: Request, ctx: RequestContext, submit: boolean) {
  const body = await req.json().catch(() => null);
  const user = ctx.user?.id ?? "";
  if (submit) {
    const ticket = body?.ticket;
    const answers = body?.answers;
    if (typeof ticket !== "string" || ticket.length > 2048 || !Array.isArray(answers) || answers.length > 100) {
      return problem(400, "INVALID_BODY", "Provide a quiz ticket and your selected answers.");
    }
    const key = await quizTicketKey("v1");
    const answerKey = await openTicket<AnswerKey>(key, ticket, user).catch(() => null);
    if (!answerKey) return problem(400, "INVALID_TICKET", "This quiz could not be verified. Start a new quiz.");
    if (answers.length > answerKey.length || answers.some((option, i) => option !== null && (
      typeof option !== "string" || !/^[0-3]$/.test(option) || Number(option) >= answerKey[i][1]
    ))) return problem(400, "INVALID_OPTION", "An answer does not belong to this quiz.");
    return json({ correctOptions: answerKey.map(([correct]) => String(correct)) });
  }

  const selected = body?.subjects;
  const selectedLevels = body?.levels;
  const count = body?.count;
  if (!validSelection(selected, subjects) || !validSelection(selectedLevels, levels) || !Number.isInteger(count) || count < 5 || count > 100) {
    return problem(400, "INVALID_BODY", "Choose one or more practice subjects and JLPT levels, and 5 to 100 questions.");
  }
  const { data, error } = await ctx.db.rpc("sample_practice_material", {
    requested_subjects: selected, requested_levels: selectedLevels, question_count: count,
  });
  if (error) throw error;
  const { questions, answerKey } = makeDeck(data ?? [], selected, count);
  return json({ questions, ticket: await sealTicket(await quizTicketKey("v1"), answerKey, user) });
}
