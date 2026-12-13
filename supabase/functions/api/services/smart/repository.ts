import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { learningSubjects, type LearningLevel } from "../../../_shared/learning.ts";
import type { SmartFeedback, SmartMode, SmartPreferences } from "../../../_shared/smart.ts";
import type { SmartCandidate } from "./evaluation.ts";
import type { MasteryRow, Observation, ScheduleCandidate, Seen } from "./policy.ts";
import { learnDurations, learnPaces } from "../../../_shared/learn.ts";
import type { LearnPlan } from "../course/adaptive.ts";

export const smartLevels = ["N5", "N4", "N3", "N2", "N1"] as const;
export type SessionRow = { id: string; mode: SmartMode; status: "active" | "complete"; budget: number; preferences: SmartPreferences & {
  learnPlan?: LearnPlan; firstStepsCredit?: string[] };
  bank: SmartCandidate[]; created_at: string; completed_at?: string; course_scope?: string };
export type AssignmentRow = Seen & { id: string; snapshot: SmartCandidate; hint_count: number; introduced: boolean; answered_at: string | null };
export type AttemptRow = { assignment_id: string; assistance: number; error_codes: string[]; confusion?: string | null; status: SmartFeedback["status"];
  submitted_at: string; evaluation: SmartFeedback; smart_assignments?: { concept: string; skill: Seen["skill"]; corrective: boolean } };
export type LearningData = { mastery: MasteryRow[]; due: number; reviews: ScheduleCandidate[]; recent: AttemptRow[]; observations: Observation[]; today: number; known: Set<string> };

export function privateClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Learning storage is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function result<T>(response: { data: unknown; error: { message: string; code?: string } | null }): T {
  if (response.error) throw new Error(`${response.error.code ?? "DATABASE"}: ${response.error.message}`);
  return response.data as T;
}

const int = (number: unknown, low: number, high: number) => typeof number === "number" && Number.isInteger(number) && number >= low && number <= high;
export function preferencePatch(value: unknown): Partial<SmartPreferences> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const patch = value as Partial<SmartPreferences>;
  for (const name of Object.keys(patch) as (keyof SmartPreferences)[]) {
    switch (name) {
      case "level": if (!patch.level || !smartLevels.includes(patch.level)) return null; break;
      case "dailyMinutes": if (!int(patch.dailyMinutes, 5, 120)) return null; break;
      case "sessionMinutes": if (!int(patch.sessionMinutes, 3, 30)) return null; break;
      case "learnPace": if (!patch.learnPace || !learnPaces.includes(patch.learnPace)) return null; break;
      case "learnMinutes": if (!patch.learnMinutes || !learnDurations.includes(patch.learnMinutes)) return null; break;
      case "newLimit": if (!int(patch.newLimit, 0, 30)) return null; break;
      case "answerPreference": if (!patch.answerPreference || !["flexible", "japanese", "english"].includes(patch.answerPreference)) return null; break;
      case "inputPreference": if (!patch.inputPreference || !["balanced", "typed", "choices"].includes(patch.inputPreference)) return null; break;
      case "subjects": if (!Array.isArray(patch.subjects) || !patch.subjects.length || new Set(patch.subjects).size !== patch.subjects.length || patch.subjects.some(item => !learningSubjects.includes(item))) return null; break;
      case "showHints": case "showReadings": case "largerText": case "prioritizeReviews": if (typeof patch[name] !== "boolean") return null; break;
      default: return null;
    }
  }
  return patch;
}

export async function preferences(db: SupabaseClient, learner: string): Promise<SmartPreferences> {
  const [config, profile] = await Promise.all([
    db.from("smart_preferences").select("settings").eq("learner_id", learner).maybeSingle(),
    db.from("profiles").select("target_level,daily_goal_minutes,preferred_subjects").eq("id", learner).maybeSingle(),
  ]);
  const saved = result<{ settings: unknown } | null>(config);
  const source = result<{ target_level?: LearningLevel; daily_goal_minutes?: number; preferred_subjects?: string[] } | null>(profile);
  const subjects = learningSubjects.filter(subject => source?.preferred_subjects?.includes(subject.toUpperCase()) || subject === "Reading");
  return { level: source?.target_level ?? "N5", dailyMinutes: source?.daily_goal_minutes ?? 15, sessionMinutes: 10, newLimit: 8,
    subjects: subjects.length > 1 ? subjects : ["Kanji", "Vocabulary", "Grammar", "Reading"], answerPreference: "flexible", inputPreference: "balanced",
    showHints: true, showReadings: true, largerText: false, prioritizeReviews: true, ...(preferencePatch(saved?.settings) ?? {}) };
}

export async function savePreferences(db: SupabaseClient, learner: string, patch: Partial<SmartPreferences>) {
  const config = { ...await preferences(db, learner), ...patch };
  result(await db.from("smart_preferences").upsert({ learner_id: learner, settings: config }));
  return config;
}

export const sessionFields = "id,mode,status,budget,preferences,bank,created_at,completed_at";
export const assignmentFields = "id,candidate_key,concept,skill,snapshot,sequence,hint_count,introduced,answered_at,reason,corrective";

export async function ownedSession(db: SupabaseClient, learner: string, id?: string) {
  let query = db.from("smart_sessions").select(sessionFields).eq("learner_id", learner);
  query = (id ? query.eq("id", id) : query.eq("status", "active")).is("course_scope", null);
  return result<SessionRow | null>(await query.maybeSingle());
}

export async function assignments(db: SupabaseClient, session: Pick<SessionRow, "id">) {
  return result<AssignmentRow[]>(await db.from("smart_assignments").select(assignmentFields).eq("session_id", session.id).order("sequence"));
}

const attemptFields = "assignment_id,assistance,error_codes,confusion,status,submitted_at,evaluation";
export async function attempts(db: SupabaseClient, learner: string, list: AssignmentRow[]) {
  if (!list.length) return [];
  return result<AttemptRow[]>(await db.from("smart_attempts").select(attemptFields).eq("learner_id", learner)
    .in("assignment_id", list.map(item => item.id)).order("submitted_at", { ascending: false }));
}

export async function learningData(db: SupabaseClient, learner: string, now: number, bank: SmartCandidate[] = []): Promise<LearningData> {
  const stamp = new Date(now).toISOString();
  const midnight = stamp.slice(0, 10) + "T00:00:00Z";
  const keys = [...new Set(bank.map(candidate => candidate.question.concept))];
  const introBatches = Array.from({ length: Math.ceil(keys.length / 60) }, (_, i) => keys.slice(i * 60, (i + 1) * 60));
  const [mastery, overdue, recent, today, known] = await Promise.all([
    db.from("smart_mastery").select("concept,skill,title,positive,negative,attempts,successes,independent,assisted,delayed,contexts,updated_at")
      .eq("learner_id", learner).order("updated_at", { ascending: false }).limit(500),
    db.from("smart_reviews").select("concept,skill,due_at,snapshot", { count: "exact" }).eq("learner_id", learner).lte("due_at", stamp).order("due_at").limit(36),
    db.from("smart_attempts").select(attemptFields + ",smart_assignments!inner(concept,skill,corrective)").eq("learner_id", learner)
      .eq("smart_assignments.corrective", false).is("evaluation->educational->>preview", null).order("submitted_at", { ascending: false }).limit(50),
    db.from("smart_introductions").select("concept", { count: "exact", head: true }).eq("learner_id", learner).gte("introduced_at", midnight),
    Promise.all(introBatches.map(batch => db.from("smart_introductions").select("concept").eq("learner_id", learner).in("concept", batch))),
  ]);
  const measured = result<MasteryRow[]>(mastery);
  const history = result<AttemptRow[]>(recent);
  result(today);
  return { mastery: measured, due: overdue.count ?? 0, reviews: result<ScheduleCandidate[]>(overdue), recent: history,
    observations: history.filter(item => !item.evaluation.audio?.assisted).map(item => ({ status: item.status, errors: item.error_codes, concept: item.smart_assignments?.concept,
      skill: item.smart_assignments?.skill, assistance: item.assistance, confusion: item.confusion })), today: today.count ?? 0,
    known: new Set([...known.flatMap(reply => result<{ concept: string }[]>(reply).map(item => item.concept)), ...measured.map(item => item.concept)]),
  };
}
