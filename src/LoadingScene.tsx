import React, { useEffect, useRef, useState } from "react";
import {
  Animated, Easing, Image, Platform, ScrollView, StyleSheet, View, useWindowDimensions,
} from "react-native";
import { StudyBackdrop } from "./theme/StudyBackdrop";
import { Text } from "./theme/typography";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { useReducedMotion } from "./theme/useReducedMotion";
import { yamajiColors as c } from "./theme/yamaji";

const avatarSource = require("../assets/loading/avatar.png");
const scenes = [
  {
    speech: ["おはよう！", "今日もがんばろう。"],
    meaning: "Good morning! Let’s do our best today.",
    tint: c.accent, duration: 2400, drift: [12, -11], turn: 0, scale: 1.2,
  },
  {
    speech: ["桜がきれいだね。", "春だね！"],
    meaning: "The cherry blossoms are beautiful. It’s spring!",
    tint: "#F5ADBF", duration: 2700, drift: [-24, 11], turn: 135, scale: 0.8, petal: true,
  },
  {
    speech: ["お茶はいかが？", "ありがとう。"],
    meaning: "Would you like some tea? Thank you.",
    tint: "#FFD19A", duration: 3000, drift: [0, -4], turn: 0, scale: 1.65,
  },
  {
    speech: ["また明日！", "おやすみ。"],
    meaning: "See you tomorrow! Good night.",
    tint: "#C4BAF5", duration: 3300, drift: [-20, -7], turn: 0, scale: 1,
  },
] as const;

export function LoadingScene({ label }: { label: string }) {
  const [scene] = useState(() => scenes[Math.floor(Math.random() * scenes.length)]);
  const motion = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const size = Math.min(88, width * 0.28, height * 0.23);

  useEffect(() => {
    motion.setValue(0);
    if (reduced) return;
    const animate = (toValue: number) => Animated.timing(motion, {
      toValue, duration: scene.duration, easing: Easing.inOut(Easing.sin),
      useNativeDriver: Platform.OS !== "web", isInteraction: false,
    });
    const loop = Animated.loop(Animated.sequence([animate(1), animate(0)]));
    loop.start();
    return () => loop.stop();
  }, [motion, scene.duration, reduced]);

  const avatar = (
    <Animated.View style={{
      width: size, height: size,
      transform: [{ translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }],
    }}>
      <Image accessible={false} source={avatarSource} style={{ width: size, height: size }} resizeMode="contain" />
    </Animated.View>
  );
  const bubbles = (
    <View style={styles.bubbles}>
      {scene.speech.map((line, index) => (
        <Animated.View key={line} style={[
          styles.bubble, index === 1 && styles.reply,
          {
            borderColor: index === 1 ? scene.tint : c.border,
            opacity: motion.interpolate({ inputRange: [0, 1], outputRange: index === 0 ? [1, 0.86] : [0.86, 1] }),
          },
        ]}>
          <Text accessibilityLanguage="ja-JP" style={styles.japanese}>{line}</Text>
        </Animated.View>
      ))}
    </View>
  );

  return (
    <View style={styles.scene}>
      <View style={styles.portrait} accessible={false}>
        {avatar}
        {bubbles}
      </View>
      <Text style={styles.translation}>{scene.meaning}</Text>
      <View style={styles.status}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.mark}
        >
          <Animated.View style={[styles.sun, "petal" in scene && styles.petal, {
            backgroundColor: scene.tint, opacity: motion.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
            transform: [
              { translateX: motion.interpolate({ inputRange: [0, 1], outputRange: [0, scene.drift[0]] }) },
              { translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [0, scene.drift[1]] }) },
              { rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ["0deg", scene.turn + "deg"] }) },
              { scale: motion.interpolate({ inputRange: [0, 1], outputRange: [1, scene.scale] }) },
            ],
          }]} />
          <Animated.View style={{
            transform: [{ translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [0, 2] }) }],
          }}>
            <Svg width={54} height={42} viewBox="0 0 64 47">
              <Path d="M5 36 24 12 35 26 43 16 59 36 M10 44h44" stroke={c.text} fill="none" strokeWidth={3}
                strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        </View>
        <Text style={styles.wordmark}>Yamaji</Text>
        <Text
          accessibilityRole="progressbar"
          accessibilityState={{ busy: true }}
          accessibilityLiveRegion="polite"
          style={styles.label}
        >{label}</Text>
      </View>
    </View>
  );
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <SafeAreaView style={styles.shell}>
      <StatusBar style="light" />
      <StudyBackdrop night library />
      <ScrollView contentContainerStyle={styles.viewport}>
        <LoadingScene label={label} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: c.background },
  viewport: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  scene: {
    borderRadius: 24, backgroundColor: c.background, width: "100%", maxWidth: 460, alignSelf: "center",
    alignItems: "center", gap: 16, paddingHorizontal: 12, paddingVertical: 22,
  },
  portrait: { alignItems: "center", gap: 10, width: "100%", maxWidth: 250 },
  bubbles: { alignSelf: "stretch", gap: 6 },
  bubble: {
    alignSelf: "flex-start", backgroundColor: c.surface, borderWidth: 1, borderRadius: 14,
    borderBottomLeftRadius: 4, paddingHorizontal: 12, paddingVertical: 5, maxWidth: "100%",
  },
  reply: { alignSelf: "flex-end", borderBottomLeftRadius: 14, borderBottomRightRadius: 4 },
  japanese: { color: c.text, fontSize: 16, fontWeight: "600" },
  translation: { color: c.muted, textAlign: "center", fontSize: 13, maxWidth: 280 },
  status: { alignItems: "center", gap: 5 },
  mark: { justifyContent: "center", alignItems: "center", width: 72, height: 48 },
  sun: { position: "absolute", top: 9, left: "60%", width: 8, height: 8, borderRadius: 4 },
  petal: { borderTopLeftRadius: 0, borderBottomRightRadius: 0 },
  wordmark: { color: c.text, fontWeight: "700", fontSize: 17, letterSpacing: 1 },
  label: { color: c.muted, textAlign: "center", fontSize: 14 },
});
