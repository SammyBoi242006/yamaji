import React, { useState } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "../theme/typography";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { Tap } from "../ui";
import { AccountScreen } from "./AccountScreen";
import { AuthLayout, AuthWordmark, authColors, authStyles } from "./AuthLayout";

export function SignedOutScreen({ linkError, clearLinkError }: { linkError: string; clearLinkError: () => void }) {
  const [started, setStarted] = useState(false);
  const { width, height } = useWindowDimensions();
  const illustrationSize = Math.min(Math.max(0, width - 48), 412, Math.max(180, height * 0.43));

  if (started || linkError) {
    return (
      <AuthLayout key="account">
        <AccountScreen
          linkError={linkError}
          clearLinkError={() => { setStarted(true); clearLinkError(); }}
          onBack={() => { clearLinkError(); setStarted(false); }}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout key="welcome" welcome>
      <View style={styles.content}>
        <AuthWordmark />
        <Image
          accessible={false}
          source={require("../../assets/yamaji-welcome.jpg")}
          resizeMode="cover"
          style={[styles.illustration, { width: illustrationSize, height: illustrationSize }]}
        />
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>Your path to Japanese</Text>
          <Text style={styles.description}>Build a daily practice with kana, kanji, vocabulary and grammar.</Text>
        </View>
        <Tap label="Start your journey" onPress={() => setStarted(true)} style={authStyles.primary}>
          <Text style={authStyles.primaryText}>Start your journey</Text>
          <View style={styles.arrow} pointerEvents="none"><ArrowRight size={20} color={authColors.onAccent} /></View>
        </Tap>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingVertical: 22, gap: 22 },
  illustration: { alignSelf: "center", borderRadius: 24, backgroundColor: authColors.surface },
  copy: { alignItems: "center", gap: 9 },
  title: { color: authColors.text, fontSize: 36, fontWeight: "600", textAlign: "center", letterSpacing: -0.8 },
  description: { color: authColors.muted, fontSize: 15, lineHeight: 22, maxWidth: 290, textAlign: "center" },
  arrow: { position: "absolute", right: 18, top: 0, bottom: 0, justifyContent: "center" },
});
