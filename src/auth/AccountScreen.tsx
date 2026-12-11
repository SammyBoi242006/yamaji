import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, TextInput, View } from "react-native";
import { authRedirect, socialSignIn } from "../api";
import { supabase } from "./supabase";
import { Panel, T, Tap, row, useTheme } from "../ui";

type Mode = "login" | "signup";
type Method = "email" | "google" | "apple";
export function AccountScreen({ linkError, clearLinkError }: { linkError: string; clearLinkError: () => void }) {
  const c = useTheme();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<Method | null>(null);
  const locked = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [browserRetry, setBrowserRetry] = useState(false);
  const [appleEnabled, setAppleEnabled] = useState<boolean | undefined>();
  const passwordField = useRef<React.ComponentRef<typeof TextInput>>(null);
  const signup = mode === "signup";
  const action = signup ? "Create account" : "Log in";

  useEffect(() => {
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

  function switchMode(next: Mode) {
    setMode(next);
    setPassword("");
    setError("");
    setNotice("");
    setBrowserRetry(false);
    clearLinkError();
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (locked.current) return true;
      if (!signup) return false;
      switchMode("login");
      return true;
    });
    return () => sub.remove();
  }, [signup]);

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
  const input = { backgroundColor: c.bg, borderColor: c.line, borderWidth: 1, borderRadius: 9, paddingHorizontal: 13, minHeight: 48, fontSize: 16, color: c.ink };
  return <View style={{ gap: 18 }}>
    <View style={{ gap: 7 }}><T color={c.accent} bold>Yamaji · 山路</T>
      <T display size={36}>{signup ? "Create your account" : "Welcome back"}</T>
      <T color={c.muted}>{signup ? "Start your Japanese study journal." : "Log in to your study journal."}</T>
    </View>
    <Panel>
      {notice ? <T color={c.ink}>{notice}</T> : null}
      <View style={{ gap: 6 }}><T bold>Email</T>
        <TextInput accessibilityLabel="Email address" placeholder="you@example.com" placeholderTextColor={c.muted} style={input} value={email} onChangeText={setEmail} editable={!busy} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => passwordField.current?.focus()} />
      </View>
      <View style={{ gap: 6 }}><T bold>Password</T>
        <TextInput key={mode} ref={passwordField} accessibilityLabel="Password" style={input} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={signup ? "new-password" : "current-password"} returnKeyType="done" onSubmitEditing={() => void submit("email")} />
      </View>
      <Tap label={action} disabled={!!busy} onPress={() => void submit("email")} style={{ minHeight: 49, backgroundColor: c.green, borderRadius: 9, justifyContent: "center", alignItems: "center" }}>
        <T bold color="#FFF9E9">{busy === "email" ? (signup ? "Creating account…" : "Logging in…") : action}</T>
      </Tap>
      {(error || linkError) ? <View accessibilityLiveRegion="polite" style={{ gap: 4 }}><T color={c.accent}>{error || linkError}</T>
        {browserRetry && <Tap disabled={!!busy} onPress={() => void submit("google", true)} style={{ minHeight: 44, justifyContent: "center" }}><T color={c.accent} bold>Continue with Google in browser</T></Tap>}
      </View> : null}
    </Panel>
    <View style={row}><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /><T size={13} color={c.muted}>or</T><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /></View>
    <View style={{ gap: 8 }}>{(["google", "apple"] as const).map(provider => {
      const name = provider === "google" ? "Google" : "Apple";
      const unavailable = provider === "apple" && appleEnabled === false;
      return <Tap key={provider} disabled={!!busy || unavailable} onPress={() => void submit(provider)} style={{ minHeight: 48, justifyContent: "center", alignItems: "center", backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 9 }}>
        <T bold>{unavailable ? "Apple · Currently unavailable" : busy === provider ? "Opening " + name + "…" : "Continue with " + name}</T>
      </Tap>;
    })}</View>
    <Tap disabled={!!busy} onPress={() => switchMode(signup ? "login" : "signup")} style={{ ...row, justifyContent: "center", minHeight: 46, flexWrap: "wrap" }}>
      <T color={c.muted}>{signup ? "Already have an account?" : "New to Yamaji?"}</T><T bold color={c.accent}>{signup ? "Log in" : "Sign up"}</T>
    </Tap>
  </View>;
}
