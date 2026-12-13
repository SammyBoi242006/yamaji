import React, { useEffect, useState } from "react";
import { Alert, AppState, Linking, Modal, Platform, Pressable, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import * as Speech from "expo-speech";
import Volume2 from "lucide-react-native/icons/volume-2";
import X from "lucide-react-native/icons/x";
import { Button, Chips, Link, Panel, T, Tap, between, row, useTheme } from "./ui";
import type { Store } from "./Journal";
import { japaneseVoice } from "./audio/voice";
import { LoadingSpinner } from "./LoadingSpinner";
export { japaneseVoice } from "./audio/voice";

const speeds = ["Very slow", "Slow", "Normal", "Fast", "Very fast"];
export const speechRates = [0.5, 0.7, 0.85, 1.1, 1.35];
export function Pronunciation({ store, close }: { store: Store; close: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { readAloud, speed, courseAutoplay, courseKana, courseSpeaking, courseAudioDownloads } = store.data;
  const inputChoices = { Keyboard: "native", "Romaji → ひらがな": "romaji-hiragana", "Romaji → カタカナ": "romaji-katakana" } as const;
  const [voice, setVoice] = useState<Speech.Voice | null>();
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function refresh() {
      const result = await japaneseVoice().catch(() => null);
      if (active) setVoice(result || null);
    }
    void refresh();
    const subscription = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => { active = false; subscription.remove(); void Speech.stop(); };
  }, []);
  async function settings() {
    if (Platform.OS === "android") {
      try { await Linking.sendIntent("com.android.settings.TTS_SETTINGS"); return; } catch {}
      Alert.alert("Voice settings", "Open Settings and search for Text-to-speech output to choose or install a Japanese voice.");
    } else {
      Alert.alert("Voice settings", "In the Settings app, open Accessibility, then Read & Speak or Spoken Content, and choose Voices.");
    }
  }
  async function test() {
    if (!voice) return;
    setMessage("");
    try {
      await Speech.stop();
      Speech.speak("こんにちは。日本語を勉強しましょう。", { language: "ja-JP", voice: voice.identifier, rate: speechRates[speed], onError: () => setMessage("Voice playback failed. Check your device voice settings.") });
    } catch { setMessage("Voice playback failed. Check your device voice settings."); }
  }
  return <Modal transparent animationType="slide" onRequestClose={close}>
    <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.48)", paddingTop: insets.top + 12 }}>
      <Pressable accessibilityLabel="Dismiss pronunciation settings" onPress={close} style={{ position: "absolute", inset: 0 }} />
      <ScrollView bounces={false} style={{ flexGrow: 0, backgroundColor: c.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26 }} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20, gap: 14 }}>
        <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
        <View style={between}><View style={row}><Volume2 color={c.accent} /><T display size={29}>Pronunciation</T></View><Tap label="Close pronunciation" onPress={close} style={{ padding: 12 }}><X color={c.ink} /></Tap></View>
        <T color={c.muted}>Use your device’s Japanese voice to hear kanji readings.</T>
        <Panel><View style={between}><View style={{ flex: 1, gap: 5 }}><T bold>Read practice kanji aloud</T><T size={13} color={c.muted}>Play the kanji when you move to the next question.</T></View><Switch accessibilityLabel="Read practice kanji aloud" value={readAloud} onValueChange={value => store.patch({ readAloud: value })} /></View></Panel>
        <Panel><View style={between}><View style={{ flex: 1, gap: 5 }}><T bold>Play Learn examples automatically</T><T size={13} color={c.muted}>Applies to teaching cards in Learn.</T></View><Switch accessibilityLabel="Play Learn examples automatically" value={courseAutoplay} onValueChange={value => store.patch({ courseAutoplay: value })} /></View></Panel>
        <Panel><T bold>Japanese input in Learn</T><T size={13} color={c.muted}>Romaji conversion is available on questions that allow assistance.</T>
          <Chips items={["Keyboard", "Romaji → ひらがな", "Romaji → カタカナ"] as const}
            value={courseKana === "romaji-hiragana" ? "Romaji → ひらがな" : courseKana === "romaji-katakana" ? "Romaji → カタカナ" : "Keyboard"}
            choose={value => store.patch({ courseKana: inputChoices[value] })} />
        </Panel>
        <Panel><View style={between}><T bold style={{ flex: 1 }}>Download eligible Learn audio</T><Switch accessibilityLabel="Download eligible Learn audio"
          value={courseAudioDownloads} onValueChange={value => store.patch({ courseAudioDownloads: value })} /></View></Panel>
        <Panel><View style={between}><T bold style={{ flex: 1 }}>Offer recording in Learn</T><Switch accessibilityLabel="Offer recording in Learn"
          value={courseSpeaking} onValueChange={value => store.patch({ courseSpeaking: value })} /></View></Panel>
        <Panel><View style={between}><T bold>Speech speed</T><T bold color={c.accent}>{speeds[speed]}</T></View>
          <Slider accessibilityLabel="Speech speed" accessibilityValue={{ text: speeds[speed] }} minimumValue={0} maximumValue={4} step={1} value={speed} onValueChange={value => store.patch({ speed: value })} minimumTrackTintColor={c.accent} maximumTrackTintColor={c.line} thumbTintColor={c.accent} />
          <View style={between}><T size={12}>Very slow</T><T size={12}>Normal</T><T size={12}>Very fast</T></View>
        </Panel>
        <View style={{ gap: 4 }}><T bold>Japanese voice</T>{voice === undefined
          ? <LoadingSpinner label="Checking Japanese voice…" />
          : <T color={c.muted}>{voice ? "Ready on this device" : "Install a Japanese voice in device settings."}</T>}</View>
        {!!message && <T color={c.accent}>{message}</T>}
        <View style={{ ...between, flexWrap: "wrap" }}><Button title="Test voice" disabled={!voice} onPress={test} /><Link title="Voice settings" onPress={settings} /></View>
      </ScrollView>
    </View>
  </Modal>;
}
