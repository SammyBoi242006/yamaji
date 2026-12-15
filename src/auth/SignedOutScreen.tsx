import React, { useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { T, Tap } from "../ui";
import { Valley } from "../Valley";
import { AccountScreen } from "./AccountScreen";
import { AuthLayout } from "./AuthLayout";
import { OnboardingScreen, type Plan } from "./AuthScreens";

export function SignedOutScreen({ linkError, clearLinkError, draft, setDraft }: {
  linkError: string; clearLinkError: () => void; draft?: Plan; setDraft: (plan?: Plan) => void;
}) {
  const [screen, show] = useState<"welcome" | "plan" | "account">("welcome");
  const { height, width } = useWindowDimensions();
  const scene = Math.min(width * 1.24, Math.max(315, height * .56));
  if (screen === "account" || linkError) return <AuthLayout>
    <AccountScreen linkError={linkError} clearLinkError={() => { show("account"); clearLinkError(); }}
      onBack={() => { clearLinkError(); show(draft ? "plan" : "welcome"); }} />
  </AuthLayout>;
  if (screen === "plan") return <AuthLayout>
    <View style={{ padding: 22 }}>
      <OnboardingScreen initialName={draft?.display_name ?? ""} draft={draft} saving={false} error=""
        onBack={() => show("welcome")} onComplete={value => { setDraft(value); show("account"); }} />
    </View>
  </AuthLayout>;
  return <View style={{ flex: 1, backgroundColor: "#123D2A" }}>
    <StatusBar style="dark" />
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ height: scene, alignItems: "center" }}>
        <Valley height={scene}/>
        <SafeAreaView edges={["top"]} style={{ position: "absolute", top: 12 }}>
          <T size={26} bold color="#123D2A" style={{ backgroundColor: "#FFFFF1E8", paddingHorizontal: 16, paddingVertical: 5, borderRadius: 22 }}>山路  Yamaji</T>
        </SafeAreaView>
      </View>
      <SafeAreaView edges={["bottom"]} style={{ flexGrow: 1, justifyContent: "space-evenly", paddingHorizontal: 24, gap: 22, paddingVertical: 14, maxWidth: 490, width: "100%", alignSelf: "center" }}>
        <View style={{ gap: 12 }}>
          <T size={34} bold color="#FCFFE9" style={{ textAlign: "center", letterSpacing: -1 }}>Your path to Japanese</T>
          <T size={16} color="#D6EBD6" style={{ textAlign: "center", lineHeight: 24 }}>Learn your first kana or prepare for the JLPT with a little practice every day.</T>
        </View>
        <View style={{ gap: 8 }}>
          <Tap onPress={() => show("plan")} style={{ backgroundColor: "#B9EF67", borderBottomWidth: 5, borderColor: "#72AE41", padding: 16, borderRadius: 19, alignItems: "center" }}>
            <T bold size={18} color="#123D2A">Start learning</T>
          </Tap>
          <Tap onPress={() => { setDraft(); show("account"); }} style={{ minHeight: 48, justifyContent: "center", alignItems: "center" }}>
            <T bold color="#FCFFE9">Already have an account? Log in</T>
          </Tap>
        </View>
      </SafeAreaView>
    </ScrollView>
  </View>;
}
