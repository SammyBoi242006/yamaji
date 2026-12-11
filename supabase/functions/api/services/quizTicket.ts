const encoder = new TextEncoder();

export async function quizTicketKey(version: "v1" | "learning-v1") {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("Practice ticket key is unavailable.");
  const key = await crypto.subtle.digest("SHA-256", encoder.encode(`yamaji-practice-${version}:${secret}`));
  return crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function sealTicket(key: CryptoKey, payload: unknown, user: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encoder.encode(user) }, key, encoder.encode(JSON.stringify(payload)));
  const bytes = new Uint8Array(encrypted);
  let binary = String.fromCharCode(...iv);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export async function openTicket<T>(key: CryptoKey, ticket: string, user: string): Promise<T> {
  const bytes = Uint8Array.from(atob(ticket), char => char.charCodeAt(0));
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: encoder.encode(user) }, key, bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(decrypted));
}
