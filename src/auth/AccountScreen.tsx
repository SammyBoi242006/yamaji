import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, StyleSheet, View } from "react-native";
import { Text, TextInput } from "../theme/typography";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import Svg, { Path } from "react-native-svg";
import { authRedirect, socialSignIn } from "../api";
import { supabase, supabaseReady } from "./supabase";
import { Tap } from "../ui";
import { AuthWordmark, authColors, authStyles } from "./AuthLayout";
import { Scout } from "../Valley";
import { LoadingSpinner } from "../LoadingSpinner";

type Mode = "login" | "signup";
type Method = "email" | "google" | "apple";
export function AccountScreen({ linkError, clearLinkError, onBack }: {
  linkError: string;
  clearLinkError: () => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(null);
  const [busy, setBusy] = useState<Method | null>(null);
  const locked = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [browserRetry, setBrowserRetry] = useState(false);
  const [appleEnabled, setAppleEnabled] = useState<boolean | undefined>();
  const passwordField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const signup = mode === "signup";
  const action = signup ? "Sign up" : "Log in";

  useEffect(() => {
    if (!supabaseReady) return;
    const controller = new AbortController();
    fetch(process.env.EXPO_PUBLIC_SUPABASE_URL + "/auth/v1/settings", {
      headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "" }, signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const settings = await response.json();
      if (!controller.signal.aborted) setAppleEnabled(settings.external?.apple === true);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  const switchMode = useCallback((next: Mode) => {
    Keyboard.dismiss();
    setMode(next);
    setPassword("");
    setShowPassword(false);
    setFocusedField(null);
    setError("");
    setNotice("");
    setBrowserRetry(false);
    clearLinkError();
  }, [clearLinkError]);

  const goBack = useCallback(() => {
    if (locked.current) return true;
    if (signup) switchMode("login");
    else onBack();
    return true;
  }, [onBack, signup, switchMode]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", goBack);
    return () => sub.remove();
  }, [goBack]);

  async function submit(method: Method, browser = false) {
    if (locked.current) return;
    locked.current = true;
    Keyboard.dismiss();
    setBusy(method);
    setError("");
    setNotice("");
    clearLinkError();
    setBrowserRetry(false);
    try {
      if (method !== "email") {
        await socialSignIn(method, browser);
        return;
      }
      const address = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error("Enter a valid email address.");
      if (!password) throw new Error("Enter your password.");
      if (signup) {
        const { data, error } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: authRedirect() } });
        if (error) throw error;
        if (!data.session) {
          setMode("login");
          setPassword("");
          setShowPassword(false);
          setNotice("Check your inbox at " + address + ". Open the confirmation link, then log in.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
        if (!data.session) throw new Error("Login did not finish. Please try again.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t complete this request. Please try again.");
      setBrowserRetry(method === "google" && !browser);
    } finally {
      locked.current = false;
      setBusy(null);
    }
  }
  const alert = error || linkError || (!supabaseReady
    ? "Supabase environment is missing. Add the project URL and publishable key, then restart Expo."
    : "");
  const VisibilityIcon = showPassword ? EyeOff : Eye;

  return (
    <View style={styles.content}>
      <View style={styles.navigation}>
        <Tap label={signup ? "Back to log in" : "Back to welcome"} disabled={!!busy} onPress={goBack} style={styles.back}>
          <ArrowLeft size={20} color={authColors.text} />
        </Tap>
        <AuthWordmark />
      </View>

      <View style={styles.heading}>
        <Scout size={76}/>
        <Text accessibilityRole="header" style={styles.title}>{signup ? "Create your account" : "Log in to Yamaji"}</Text>
        <Text style={styles.subtitle}>{signup ? "Start your Japanese study journey." : "Pick up where you left off."}</Text>
      </View>

      <View style={styles.switcher}>
        {(["login", "signup"] as const).map(option => (
          <Tap key={option} selected={mode === option} disabled={!!busy}
            onPress={() => { if (option !== mode) switchMode(option); }}
            style={[styles.tab, mode === option && { backgroundColor: authColors.surface }]}>
            <Text style={[styles.label, { color: mode === option ? authColors.accent : authColors.muted }]}>
              {option === "login" ? "Log in" : "Sign up"}
            </Text>
          </Tap>
        ))}
      </View>
      {busy && <LoadingSpinner color={authColors.accent} label={busy === "email" ? (signup ? "Signing up…" : "Logging in…") : busy === "google" ? "Opening Google…" : "Opening Apple…"} />}

      <View style={styles.providers}>
        {(["google", "apple"] as const).map(provider => {
          const name = provider === "google" ? "Google" : "Apple";
          const unavailable = provider === "apple" && appleEnabled === false;
          const label = unavailable ? "Apple · Currently unavailable" : "Continue with " + name;
          return (
            <Tap key={provider} label={label} disabled={!!busy || unavailable} onPress={() => void submit(provider)} style={styles.provider}>
              <View style={styles.providerIcon}><ProviderIcon provider={provider} /></View>
              <Text style={styles.providerText}>{label}</Text>
            </Tap>
          );
        })}
        {browserRetry && (
          <Tap disabled={!!busy} onPress={() => void submit("google", true)} style={styles.link}>
            <Text style={styles.linkText}>Continue with Google in browser</Text>
          </Tap>
        )}
      </View>

      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>or use email</Text>
        <View style={styles.line} />
      </View>

      <View style={styles.form}>
        {!!(alert || notice) && (
          <Text accessibilityLiveRegion="polite" style={[styles.message, alert ? styles.error : styles.notice]}>{alert || notice}</Text>
        )}
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            accessibilityLabel="Email address"
            placeholder="you@example.com"
            placeholderTextColor={authColors.muted}
            selectionColor={authColors.accent}
            style={[styles.input, styles.fieldSurface, focusedField === "email" && styles.focused]}
            value={email}
            onChangeText={setEmail}
            onFocus={() => setFocusedField("email")}
            onBlur={() => setFocusedField(null)}
            editable={!busy}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardAppearance="light"
            keyboardType="email-address"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordField.current?.focus()}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <View style={[styles.password, styles.fieldSurface, focusedField === "password" && styles.focused]}>
            <TextInput
              key={mode}
              ref={passwordField}
              accessibilityLabel="Password"
              placeholder={signup ? "Create a password" : "Enter your password"}
              placeholderTextColor={authColors.muted}
              selectionColor={authColors.accent}
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(null)}
              editable={!busy}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={signup ? "new-password" : "current-password"}
              keyboardAppearance="light"
              returnKeyType="done"
              onSubmitEditing={() => void submit("email")}
            />
            <Tap label={showPassword ? "Hide password" : "Show password"} onPress={() => setShowPassword(visible => !visible)} style={styles.visibility}>
              <VisibilityIcon color={authColors.muted} size={19} />
            </Tap>
          </View>
        </View>
        <Tap disabled={!!busy} onPress={() => void submit("email")} style={authStyles.primary}>
          <Text style={authStyles.primaryText}>{action}</Text>
        </Tap>
      </View>

    </View>
  );
}

function ProviderIcon({ provider }: { provider: "google" | "apple" }) {
  return provider === "google" ? (
    <Svg width={19} height={19} viewBox="0 0 48 48">
      <Path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
      <Path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
      <Path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.2H5.8a20 20 0 0 0 0 17.6Z" />
      <Path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 5.8 15.2l6.8 5.2C14.2 15.6 18.7 12 24 12Z" />
    </Svg>
  ) : (
    <Svg width={19} height={19} viewBox="0 0 24 24">
      <Path fill={authColors.text} d="M17.2 12.4c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.1-1.7-1.3-.2-2.5.7-3.2.7-.6 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.5 2.1 2.6 2.1 1.1 0 1.5-.7 2.8-.7 1.2 0 1.6.7 2.7.7 1.2 0 1.9-1.1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.3-.9-2.3-3.2Zm-2.1-6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.6 1.3-.6.6-1.1 1.6-1 2.6 1 .1 2-.5 2.7-1.2Z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: "row", backgroundColor: "#DCEED8", borderRadius: 18, padding: 4 },
  tab: { flex: 1, borderRadius: 15, alignItems: "center", justifyContent: "center", minHeight: 44 },
  content: { paddingHorizontal: 24, paddingVertical: 24, gap: 15 },
  navigation: { minHeight: 44, justifyContent: "center" },
  back: {
    position: "absolute", left: 0, top: 0, zIndex: 1, width: 44, height: 44,
    borderWidth: 1, borderColor: authColors.divider, borderRadius: 16, alignItems: "center", justifyContent: "center",
  },
  heading: { alignItems: "center", gap: 6 },
  title: { color: authColors.text, fontSize: 34, fontWeight: "700", letterSpacing: -1.15, textAlign: "center" },
  subtitle: { color: authColors.muted, fontSize: 15, textAlign: "center" },
  providers: { gap: 9 },
  provider: {
    minHeight: 49, borderRadius: 25, borderWidth: 1, borderColor: authColors.border,
    backgroundColor: authColors.surface, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 43, paddingVertical: 10,
  },
  providerIcon: { position: "absolute", left: 16, top: 0, bottom: 0, justifyContent: "center" },
  providerText: { color: authColors.text, fontSize: 14, fontWeight: "700", textAlign: "center" },
  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  line: { height: 1, flex: 1, backgroundColor: authColors.divider },
  dividerText: { color: authColors.muted, fontSize: 13 },
  form: { gap: 13 },
  field: { gap: 6 },
  label: { color: authColors.text, fontSize: 14, fontWeight: "700" },
  fieldSurface: { borderWidth: 1, borderColor: authColors.border, borderRadius: 17, backgroundColor: authColors.surface },
  focused: { borderColor: authColors.accent },
  input: { minHeight: 52, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: authColors.text },
  password: { flexDirection: "row", alignItems: "center" },
  passwordInput: { flex: 1, minWidth: 0, paddingRight: 0 },
  visibility: { minWidth: 46, alignSelf: "stretch", minHeight: 44, alignItems: "center", justifyContent: "center" },
  link: { minHeight: 44, paddingVertical: 8, justifyContent: "center", alignItems: "center" },
  linkText: { color: authColors.accent, fontSize: 15, fontWeight: "700", textDecorationLine: "underline" },
  message: { padding: 12, borderRadius: 10, fontSize: 14, lineHeight: 20 },
  error: { color: "#972D19", backgroundColor: "#FFE8E1" },
  notice: { color: authColors.text, backgroundColor: authColors.surface },
});
