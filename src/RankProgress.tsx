import React, { useState } from "react";
import { Image, ScrollView, View } from "react-native";
import Check from "lucide-react-native/icons/check";
import Lock from "lucide-react-native/icons/lock";
import { JourneySheet } from "./journey/JourneySheet";
import { samuraiRanks, studyRank, xpPerAnswer, type Session } from "./study";
import { useReducedMotion } from "./theme/useReducedMotion";
import { Label, T, Tap, between, row, useTheme } from "./ui";

const ink = "#142B28";
const gold = "#F5CF85";
const paper = "#FFF9EB";
const artwork = require("../assets/samurai-ranks.png");
type Rank = (typeof samuraiRanks)[number];

// Two paintings per row. Inset the frame slightly to hide the painted seams.
function Painting({ index }: { index: number }) {
  return <View style={{ width: "100%", aspectRatio: 1.68, overflow: "hidden" }}>
    <Image accessible={false} source={artwork} resizeMode="stretch" style={{
      position: "absolute", width: "204%", height: "510%",
      left: `${-1 - (index % 2) * 102}%`, top: `${-1 - Math.floor(index / 2) * 102}%`,
    }} />
  </View>;
}

export function RankProgress({ history, learner, name, streakDays }: {
  history: readonly Session[]; learner?: string; name: string; streakDays: number;
}) {
  const c = useTheme();
  const reducedMotion = useReducedMotion();
  const [preview, setPreview] = useState<Rank | null>(null);
  const { current, next, xp, progress, sessions } = studyRank(history, learner);
  const status = (rank: Rank) => rank === current ? "Current rank" : xp < rank.threshold ? "Locked" : "Earned";

  return <View style={{ gap: 16 }}>
    <View style={{ gap: 3 }}>
      {!!name && <T display size={26}>{name}</T>}
      <T size={14} color={c.muted}>{sessions} {sessions === 1 ? "session" : "sessions"} · {streakDays} day streak</T>
    </View>

    <View style={{ backgroundColor: ink, borderRadius: 22, overflow: "hidden" }}>
      <Painting index={current.index} />
      <View style={{ padding: 18, gap: 10, borderTopWidth: 2, borderColor: gold }}>
        <View style={between}>
          <Label color={gold}>RANK {current.index + 1} / {samuraiRanks.length}</Label>
          <T bold color={paper}>{xp.toLocaleString()} XP</T>
        </View>
        <T display size={26} color={paper}>{current.title}</T>
        <View accessibilityRole="progressbar" accessibilityLabel="Rank progress"
          accessibilityValue={{ min: 0, now: Math.round(progress * 100), max: 100 }}
          style={{ height: 7, borderRadius: 4, backgroundColor: "#405450", marginTop: 4 }}>
          <View style={{ height: 7, borderRadius: 4, width: `${progress * 100}%`, backgroundColor: gold }} />
        </View>
        <T color={gold} size={14}>{next ? `${(next.threshold - xp).toLocaleString()} XP to ${next.title}` : "Highest rank achieved"}</T>
      </View>
    </View>

    <View style={{ gap: 10 }}>
      <View style={between}>
        <T bold size={19}>Samurai ranks</T>
        <T size={13} color={c.muted}>{current.index + 1} of {samuraiRanks.length} unlocked</T>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}
        contentOffset={{ x: Math.max(0, current.index - 1) * 164, y: 0 }}>
        {samuraiRanks.map(rank => {
          const active = rank === current;
          const Icon = rank.threshold > xp ? Lock : Check;
          return <Tap key={rank.title} onPress={() => setPreview(rank)}
            label={`Preview rank ${rank.index + 1}, ${rank.title}, ${status(rank)}, ${rank.threshold} XP`}
            style={{ width: 154, borderRadius: 15, overflow: "hidden", backgroundColor: active ? c.wash : c.surface,
              borderWidth: 1, borderColor: active ? c.accent : c.line }}>
            <Painting index={rank.index} />
            <View style={{ ...row, position: "absolute", top: 7, left: 7, backgroundColor: ink,
              gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 }}>
              <Icon color={paper} size={12} />
              <T bold size={12} color={paper}>{rank.index + 1}</T>
            </View>
            <View style={{ flex: 1, padding: 11, gap: 6, justifyContent: "space-between" }}>
              <T bold size={15}>{rank.title}</T>
              <T size={13} color={active ? c.accent : c.muted}>{active ? "Current rank" : `${rank.threshold.toLocaleString()} XP`}</T>
            </View>
          </Tap>;
        })}
      </ScrollView>
    </View>

    {preview && <JourneySheet title={preview.title} eyebrow={`Rank ${preview.index + 1} · ${status(preview)}`}
      reducedMotion={reducedMotion} close={() => setPreview(null)}>
      <View style={{ borderRadius: 16, overflow: "hidden" }}><Painting index={preview.index} /></View>
      <T bold size={18}>{xp < preview.threshold
        ? `${(preview.threshold - xp).toLocaleString()} XP left to reach ${preview.threshold.toLocaleString()} XP`
        : preview.index === 0 ? "Starting rank" : `Unlocked at ${preview.threshold.toLocaleString()} XP`}</T>
      <T color={c.muted}>Each correct quiz answer earns {xpPerAnswer} XP.</T>
    </JourneySheet>}
  </View>;
}
