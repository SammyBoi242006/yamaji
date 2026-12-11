import { apiRoot, supabase } from "./auth/supabase";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

WebBrowser.maybeCompleteAuthSession();

type ApiEnvelope<T> = { data: T };
export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
export type OnboardingProfile = {
  id: string;
  display_name: string | null;
  onboarding_completed: boolean;
  target_level: "N5" | "N4" | "N3" | "N2" | "N1";
  daily_goal_minutes: number;
  preferred_subjects: ("KANJI" | "VOCABULARY" | "GRAMMAR")[];
};

export async function apiRequest<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  if (!apiRoot) throw new Error("Supabase is not configured. Check the Expo environment variables.");
  const headers = new Headers(init.headers);
  headers.set("apikey", process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "");
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${apiRoot}${path.startsWith("/") ? path : `/${path}`}`, { ...init, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiRequestError(body?.error?.message || `Request failed (${response.status}).`, response.status);
  return body as T;
}

export async function loadProfile(token: string) {
  const result = await apiRequest<ApiEnvelope<OnboardingProfile | null>>("/profile", token);
  return result.data;
}

export async function saveProfile(token: string, patch: Partial<Omit<OnboardingProfile, "id">>) {
  const result = await apiRequest<ApiEnvelope<OnboardingProfile>>("/profile", token, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return result.data;
}

const googleAccounts = requireOptionalNativeModule<{
  chooseAccount(clientId: string): Promise<{ token: string; nonce: string } | null>;
  clearSession(): Promise<void>;
}>("YamajiGoogle");

export const authRedirect = () => Linking.createURL("auth/callback", { scheme: "yamaji" });

let lastExchange: { code: string; result: Promise<void> } | undefined;
export async function completeAuthLink(url: string) {
  if (url.split(/[?#]/)[0] !== authRedirect()) return;
  const callback = new URL(url);
  const fragment = new URLSearchParams(callback.hash.slice(1));
  const failure = callback.searchParams.get("error_description") || fragment.get("error_description")
    || callback.searchParams.get("error") || fragment.get("error");
  if (failure) throw new Error(failure);
  const code = callback.searchParams.get("code");
  if (!code) throw new Error("This sign-in link is incomplete. Try logging in again.");
  // A running app can receive the same callback through Linking and the browser session.
  if (lastExchange?.code !== code) {
    const result = supabase.auth.exchangeCodeForSession(code).then(({ data, error }) => {
      if (error || !data.session) throw new Error("This link could not sign you in. If you confirmed your email, log in with your password.");
    });
    lastExchange = { code, result };
  }
  return lastExchange.result;
}

export async function socialSignIn(provider: "google" | "apple", useBrowser = false) {
  if (provider === "google" && Platform.OS === "android" && googleAccounts && !useBrowser) {
    const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (!clientId) throw new Error("Google account selection is unavailable in this build.");
    const credential = await googleAccounts.chooseAccount(clientId);
    if (!credential) throw new Error("Google returned without signing you in. Try again or continue in your browser.");
    const { data, error } = await supabase.auth.signInWithIdToken({ provider: "google", ...credential });
    if (error) throw error;
    if (!data.session) throw new Error("Google did not complete sign-in. Try again or continue in your browser.");
    return;
  }
  const redirectTo = authRedirect();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
    },
  });
  if (error) throw error;
  if (!data.url) throw new Error("The provider did not return a sign-in link.");
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success") throw new Error("Sign-in was closed before it finished.");
  await completeAuthLink(result.url);
}

export async function endSession() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
  await googleAccounts?.clearSession().catch(() => {});
}
