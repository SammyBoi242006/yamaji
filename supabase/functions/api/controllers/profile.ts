import type { RequestContext } from "../_shared/auth.ts";
import { json, problem } from "../_shared/http.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedLevels = new Set(["N5", "N4", "N3", "N2", "N1"]);
const allowedSubjects = new Set(["KANJI", "VOCABULARY", "GRAMMAR"]);
const fields = "id,display_name,onboarding_completed,target_level,daily_goal_minutes,preferred_subjects,created_at,updated_at";

export async function profileController(req: Request, ctx: RequestContext) {
  if (!ctx.user) return problem(401, "AUTH_REQUIRED", "Sign in to access your profile.");
  if (req.method === "DELETE") {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceRoleKey) return problem(503, "DELETE_UNAVAILABLE", "Account deletion is not configured yet.");
    const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.deleteUser(ctx.user.id);
    if (error) throw error;
    return json({ deleted: true });
  }
  if (req.method === "GET") {
    const { data, error } = await ctx.db.from("profiles").select(fields).eq("id", ctx.user.id).maybeSingle();
    if (error) throw error;
    return json({ data });
  }
  if (req.method !== "PATCH") return problem(405, "METHOD_NOT_ALLOWED", "Use GET or PATCH for this route.");

  let body: any;
  try { body = await req.json(); } catch { return problem(400, "INVALID_BODY", "Request body must be valid JSON."); }
  const patch: Record<string, unknown> = {};
  if (body?.display_name !== undefined) {
    if (typeof body.display_name !== "string" || body.display_name.trim().length < 1 || body.display_name.trim().length > 80)
      return problem(400, "INVALID_PROFILE", "display_name must contain 1–80 characters.");
    patch.display_name = body.display_name.trim();
  }
  if (body?.onboarding_completed !== undefined) {
    if (typeof body.onboarding_completed !== "boolean") return problem(400, "INVALID_PROFILE", "onboarding_completed must be a boolean.");
    patch.onboarding_completed = body.onboarding_completed;
  }
  if (body?.target_level !== undefined) {
    const value = String(body.target_level).toUpperCase();
    if (!allowedLevels.has(value)) return problem(400, "INVALID_PROFILE", "target_level must be N5, N4, N3, N2, or N1.");
    patch.target_level = value;
  }
  if (body?.daily_goal_minutes !== undefined) {
    const value = Number(body.daily_goal_minutes);
    if (!Number.isInteger(value) || value < 5 || value > 120) return problem(400, "INVALID_PROFILE", "daily_goal_minutes must be an integer from 5 to 120.");
    patch.daily_goal_minutes = value;
  }
  if (body?.preferred_subjects !== undefined) {
    if (!Array.isArray(body.preferred_subjects) || body.preferred_subjects.length < 1 || body.preferred_subjects.length > 3 || body.preferred_subjects.some((x: unknown) => typeof x !== "string" || !allowedSubjects.has(x.toUpperCase())))
      return problem(400, "INVALID_PROFILE", "preferred_subjects must contain one or more of KANJI, VOCABULARY, and GRAMMAR.");
    patch.preferred_subjects = [...new Set(body.preferred_subjects.map((x: string) => x.toUpperCase()))];
  }
  if (!Object.keys(patch).length) return problem(400, "EMPTY_PROFILE", "Provide at least one profile field to update.");

  const { data, error } = await ctx.db.from("profiles").upsert({ id: ctx.user.id, ...patch }, { onConflict: "id" }).select(fields).single();
  if (error) throw error;
  return json({ data });
}
