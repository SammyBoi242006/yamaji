import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseReady = Boolean(url && publishableKey);
export const supabase = createClient(
  url || "https://invalid.supabase.co",
  publishableKey || "missing-publishable-key",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: "pkce",
      lock: processLock,
    },
  },
);

const configuredApiRoot = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
export const apiRoot = configuredApiRoot || (url ? `${url.replace(/\/$/, "")}/functions/v1/api/api/v1` : "");
