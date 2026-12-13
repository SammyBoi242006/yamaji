import React, { useEffect, useRef } from "react";
import {
  Animated, Easing, KeyboardAvoidingView, Platform,
  ScrollView, StyleSheet, View,
} from "react-native";
import { Text } from "../theme/typography";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { yamajiColors as authColors } from "../theme/yamaji";
import { useReducedMotion } from "../theme/useReducedMotion";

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

const petals = [
  { side: "left", top: "12%", offset: 25, size: 7, alpha: 0.48 },
  { side: "right", top: "20%", offset: 22, size: 10, alpha: 0.38 },
  { side: "left", top: "42%", offset: 11, size: 8, alpha: 0.29 },
  { side: "right", top: "61%", offset: 13, size: 8, alpha: 0.29 },
  { side: "left", top: "82%", offset: 17, size: 6, alpha: 0.27 },
] as const;

function PetalBackdrop() {
  const reduceMotion = useReducedMotion();
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      drift.setValue(0);
      return;
    }
    const float = (toValue: number) => Animated.timing(drift, {
      toValue, duration: 5000, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== "web",
    });
    const animation = Animated.loop(Animated.sequence([float(1), float(0)]));
    animation.start();
    return () => animation.stop();
  }, [drift, reduceMotion]);

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <View style={styles.outerRing} />
      <View style={styles.innerRing} />
      {petals.map(({ side, top, offset, size, alpha }, index) => (
        <Animated.View key={top} style={{
          position: "absolute", top, [side]: offset, width: size, height: size * 1.5,
          backgroundColor: authColors.accent, borderTopLeftRadius: size, borderBottomRightRadius: size,
          opacity: alpha,
          transform: [
            { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 10 + index * 2] }) },
            { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, side === "left" ? 7 : -7] }) },
            { rotate: index % 2 === 0 ? "36deg" : "-42deg" },
          ],
        }} />
      ))}
    </View>
  );
}

export function AuthWordmark() {
  return (
    <View accessible accessibilityLabel="Yamaji" style={styles.brand}>
      <Text style={authStyles.mark}>山路</Text>
      <Text style={authStyles.wordmark}>Yamaji</Text>
    </View>
  );
}

export function AuthLayout({ children, welcome = false }: { children: React.ReactNode; welcome?: boolean }) {
  return (
    <View style={styles.background}>
      <StatusBar style="light" />
      {!welcome && <PetalBackdrop />}
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.column}>{children}</View>
          </ScrollView>
        </KeyboardAvoidingView>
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
  outerRing: {
    position: "absolute", top: -206, right: -142, width: 390, height: 390,
    borderRadius: 195, borderWidth: 1, borderColor: "#30283D",
  },
  innerRing: {
    position: "absolute", top: -179, right: -115, width: 336, height: 336,
    borderRadius: 168, borderWidth: 1, borderColor: "#262438",
  },
});
