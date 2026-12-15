import React from "react";
import {
  Keyboard, KeyboardAvoidingView, Platform, TextInput, type ScrollViewProps,
  ScrollView, StyleSheet, View,
} from "react-native";
import { StudyBackdrop } from "../theme/StudyBackdrop";
import { Text } from "../theme/typography";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

const authColors = {
  background: "#EFF8E9", surface: "#FFFFFF", text: "#163927", muted: "#496650",
  accent: "#247346", onAccent: "#FFFFFF", border: "#C4DBC4", divider: "#CCDFCB",
};


export { authColors };

export const authStyles = StyleSheet.create({
  primary: {
    alignItems: "center",
    backgroundColor: authColors.accent,
    borderRadius: 16,
    justifyContent: "center",
    minHeight: 54,
    paddingHorizontal: 48,
    paddingVertical: 14,
  },
  primaryText: { color: authColors.onAccent, fontSize: 16, fontWeight: "700", textAlign: "center" },
  wordmark: { color: authColors.text, fontSize: 17, fontWeight: "700", letterSpacing: 0.8 },
  mark: {
    color: authColors.accent, borderColor: authColors.accent, borderWidth: 1,
    borderRadius: 8, overflow: "hidden", fontSize: 15, paddingHorizontal: 6, paddingVertical: 4,
  },
});

export function AuthWordmark() {
  return (
    <View accessible accessibilityLabel="Yamaji" style={styles.brand}>
      <Text style={authStyles.mark}>山路</Text>
      <Text style={authStyles.wordmark}>Yamaji</Text>
    </View>
  );
}

export function AuthScrollView(props: ScrollViewProps) {
  const scroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  React.useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      requestAnimationFrame(() => {
        const field = TextInput.State.currentlyFocusedInput();
        if (field) scroll.current?.scrollResponderScrollNativeHandleToKeyboard(field, 20, true);
      });
    });
    return () => subscription.remove();
  }, []);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" {...props} />
    </KeyboardAvoidingView>
  );
}

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.background}>
      <StatusBar style="dark" />
      <StudyBackdrop />
      <SafeAreaView style={styles.fill}>
        <AuthScrollView keyboardDismissMode="on-drag" contentContainerStyle={styles.scroll}>
          <View style={styles.column}>{children}</View>
        </AuthScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  background: { flex: 1, backgroundColor: authColors.background, overflow: "hidden" },
  scroll: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  column: { width: "100%", maxWidth: 460 },
  brand: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
});
