import { createRequestContext } from "./_shared/auth.ts";
import { corsHeaders, json, problem } from "./_shared/http.ts";
import { contentController } from "./controllers/content.ts";
import { profileController } from "./controllers/profile.ts";
import { smartController } from "./services/smart/session.ts";
import { courseController } from "./services/course/service.ts";

const buckets = new Map<string, { startsAt: number; count: number }>();
const windowMs = 60_000;
const requestLimit = 120;

function limited(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const current = buckets.get(ip);
  if (!current || now - current.startsAt >= windowMs) {
    buckets.set(ip, { startsAt: now, count: 1 });
    return false;
  }
  current.count++;
  return current.count > requestLimit;
}

Deno.serve(async (req) => {
  const started = Date.now();
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (limited(req)) return problem(429, "RATE_LIMITED", "Too many requests. Try again in a minute.");

  const versionIndex = url.pathname.lastIndexOf("/api/v1");
  const path = (versionIndex >= 0 ? url.pathname.slice(versionIndex) : url.pathname.replace(/^\/functions\/v1\/api/, ""))
    .replace(/\/+$/, "") || "/";
  if (!path.startsWith("/api/v1")) return problem(404, "NOT_FOUND", "API route not found.");
  if (path === "/api/v1/health" && req.method === "GET") return json({ status: "ok", version: "v1" });
  if (path === "/api/v1" && req.method === "GET") return json({
    name: "Yamaji learning API",
    version: "v1",
    documentation: "https://github.com/yamaji-study/yamaji/blob/main/docs/api.md",
    resources: ["kanji", "vocabulary", "grammar", "radicals", "search", "questions", "profile"],
  });

  try {
    const ctx = await createRequestContext(req);
    let response: Response | null = null;
    if (path === "/api/v1/profile" && ["GET", "PATCH", "DELETE"].includes(req.method)) {
      response = await profileController(req, ctx);
    } else if (path === "/api/v1/learning" || path.startsWith("/api/v1/learning/")) {
      response = await smartController(req, ctx, path.replace(/^\/api\/v1\/?/, ""));
    } else if (path === "/api/v1/courses" || path.startsWith("/api/v1/courses/")) {
      response = await courseController(req, ctx, path.replace(/^\/api\/v1\/?/, ""));
    } else {
      response = await contentController(req, ctx, path.replace(/^\/api\/v1\/?/, ""), url);
    }
    if (!response) response = problem(404, "NOT_FOUND", "API route not found.");
    console.log(JSON.stringify({ method: req.method, path, status: response.status, durationMs: Date.now() - started }));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown API error";
    const authFailure = message === "AUTH_REQUIRED";
    console.error(JSON.stringify({ method: req.method, path, error: authFailure ? "AUTH_REQUIRED" : message.slice(0, 180) }));
    return authFailure
      ? problem(401, "AUTH_REQUIRED", "A valid Supabase access token is required.")
      : problem(500, "INTERNAL_ERROR", "The request could not be completed.");
  }
});
