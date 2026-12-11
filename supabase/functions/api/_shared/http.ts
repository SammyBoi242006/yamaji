export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
};

export function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extra,
    },
  });
}

export function problem(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}

export function cacheHeaders(seconds = 60) {
  return { "Cache-Control": `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=300` };
}
