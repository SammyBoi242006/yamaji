import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

export type RequestContext = { db: SupabaseClient; user: User | null };

export async function createRequestContext(req: Request): Promise<RequestContext> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !key) throw new Error("Supabase function environment is not configured.");

  const authorization = req.headers.get("authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || null;
  const verifier = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let user: User | null = null;
  if (token && token !== key) {
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data.user) throw new Error("AUTH_REQUIRED");
    user = data.user;
  }

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token && token !== key ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
  return { db, user };
}
