import React from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import X from "lucide-react-native/icons/x";
import { T, Tap, row } from "../ui";
import { useJourneyColors } from "./LearningPath";

export function JourneyAction({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  const c = useJourneyColors();
  const ink = secondary ? c.ink : c.actionInk;
  return <Tap onPress={onPress} style={{ ...row, justifyContent: "center", minHeight: 48, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 11, backgroundColor: secondary ? c.rail : c.action }}>
    <T bold color={ink} style={{ flexShrink: 1, textAlign: "center" }}>{title}</T>
    {!secondary && <ArrowRight size={17} color={ink} />}
  </Tap>;
}

export function JourneySheet({ title, eyebrow, close, reducedMotion, children }: {
  title: string; eyebrow: string; close: () => void; reducedMotion: boolean; children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const c = useJourneyColors();
  return <Modal transparent animationType={reducedMotion ? "none" : "slide"} onRequestClose={close}>
    <View style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: c.library ? "rgba(22,21,34,0.65)" : "rgba(12,20,15,0.65)", paddingTop: insets.top + 24 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss sheet" onPress={close} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
      <View accessibilityViewIsModal onAccessibilityEscape={close}
        style={{ width: "100%", maxWidth: 620, maxHeight: "94%", flexShrink: 1, paddingBottom: insets.bottom,
          borderTopLeftRadius: 25, borderTopRightRadius: 25, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
        <View style={{ width: 33, height: 3, borderRadius: 2, backgroundColor: c.line, alignSelf: "center", marginTop: 10 }} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 19, paddingTop: 8, gap: 15 }}>
          <View style={{ ...row, justifyContent: "space-between" }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T size={13} color={c.muted}>{eyebrow}</T>
              <T bold size={25}>{title}</T>
            </View>
            <Tap label="Close sheet" onPress={close} style={{ width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.rail }}>
              <X size={21} color={c.ink} />
            </Tap>
          </View>
          {children}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
