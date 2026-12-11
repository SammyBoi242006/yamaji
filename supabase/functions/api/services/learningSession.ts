import { exerciseLabels, learningSubjects, mockQuestionCount, mockSubjects, type FocusItem, type LearningLevel, type LearningRequest } from "../../_shared/learning.ts";
import type { RequestContext } from "../_shared/auth.ts";
import { json, problem } from "../_shared/http.ts";
import { grade, makeLearningDeck, type Check } from "./learningDeck.ts";
import { openTicket, quizTicketKey, sealTicket } from "./quizTicket.ts";

const levels: readonly LearningLevel[] = ["N5", "N4", "N3", "N2", "N1"];

function selection<T extends string>(value: unknown, choices: readonly T[]): value is T[] {
  return Array.isArray(value) && value.length > 0 && value.length <= choices.length &&
    value.every(item => choices.includes(item)) && new Set(value).size === value.length;
}

function focusItems(value: unknown): value is FocusItem[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 25 && value.every(item =>
    item && typeof item.itemKey === "string" && item.itemKey.length > 0 && item.itemKey.length <= 100 &&
    typeof item.type === "string" && Object.hasOwn(exerciseLabels, item.type));
}

function planFrom(body: unknown): LearningRequest | null {
  if (!body || typeof body !== "object") return null;
  const { mode, subjects, levels: selected, count, focus } = body as Record<string, unknown>;
  if (!selection(selected, levels)) return null;
  if (mode === "mock") return selected.length === 1 ? { mode, subjects: mockSubjects, levels: selected, count: mockQuestionCount } : null;
  if (!selection(subjects, learningSubjects) || typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > 100) return null;
  if (mode === "focus") return focusItems(focus) ? { mode, subjects, levels: selected, count, focus } : null;
  return mode === "practice" ? { mode, subjects, levels: selected, count } : null;
}

export async function learningSession(req: Request, ctx: RequestContext, submit: boolean) {
  const body = await req.json().catch(() => null);
  const user = ctx.user?.id ?? "";
  if (submit) {
    const ticket = body?.ticket;
    const answers = body?.answers;
    if (typeof ticket !== "string" || ticket.length > 262_144 || !Array.isArray(answers) || answers.length > 100) {
      return problem(400, "INVALID_BODY", "Provide the session ticket and your answers.");
    }
    const key = await quizTicketKey("learning-v1");
    const checks = await openTicket<Check[]>(key, ticket, user).catch(() => null);
    if (!checks) return problem(400, "INVALID_TICKET", "This quiz could not be verified. Start a new quiz.");
    if (answers.length > checks.length) return problem(400, "INVALID_ANSWER", "Too many answers for this session.");
    const results = checks.map((check, i) => grade(check, answers[i] ?? null));
    if (results.some(result => result === null)) return problem(400, "INVALID_ANSWER", "An answer does not match its question format.");
    return json({ results });
  }

  const plan = planFrom(body);
  if (!plan) return problem(400, "INVALID_BODY", "Choose a valid learning mode, subjects, levels, and question count.");
  const catalogSubjects = plan.subjects.filter(subject => subject !== "Reading");
  const { data, error } = catalogSubjects.length ? await ctx.db.rpc("sample_learning_material", {
    requested_subjects: catalogSubjects, requested_levels: plan.levels, question_count: plan.count,
    focus_keys: [...new Set(plan.focus?.map(item => item.itemKey))],
  }) : { data: [], error: null };
  if (error) throw error;
  const deck = makeLearningDeck(plan, data ?? []);
  if (!deck) return problem(409, "MOCK_UNAVAILABLE", "There are not enough questions to build this mock test.");
  return json({ questions: deck.questions, ticket: await sealTicket(await quizTicketKey("learning-v1"), deck.checks, user) });
}
