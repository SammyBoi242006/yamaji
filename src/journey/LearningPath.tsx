import React, { memo, useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import AudioLines from "lucide-react-native/icons/audio-lines";
import BookOpen from "lucide-react-native/icons/book-open";
import Check from "lucide-react-native/icons/check";
import Flag from "lucide-react-native/icons/flag";
import Headphones from "lucide-react-native/icons/headphones";
import Keyboard from "lucide-react-native/icons/keyboard";
import Languages from "lucide-react-native/icons/languages";
import LibraryBig from "lucide-react-native/icons/library-big";
import LockKeyhole from "lucide-react-native/icons/lock-keyhole";
import MessageCircle from "lucide-react-native/icons/message-circle";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import Sparkles from "lucide-react-native/icons/sparkles";
import type { Node, NodeState, Unit } from "./model";
import { statusLabels } from "./model";
import { dark, T, useTheme } from "../ui";

const icons = {
  writing: Languages, vocabulary: LibraryBig, kanji: Languages, grammar: BookOpen, reading: BookOpen,
  listening: AudioLines, application: MessageCircle, checkpoint: Flag, challenge: ShieldCheck, final: Flag,
};
const writingGlyphs: Record<string, string> = { voicing: "が", "hira-voiced": "が", "small-kana": "っ", "hira-timing": "っ", "kata-voiced": "ガ", "kata-combinations": "ャ",
  "vowel-family": "え", "meet-k-sounds": "か", "complete-k-family": "け" };
const firstStepsIcons: Record<string, typeof AudioLines> = {
  "remember-vowels": RotateCcw, "remember-k-sounds": RotateCcw, "listen-type-repeat": Keyboard, "understand-what-you-hear": Headphones,
};

export function useJourneyColors() {
  const c = useTheme();
  const night = c.bg === dark.bg;
  return {
    ...c,
    panel: night ? "#24372C" : "#E7EDE0",
    trail: night ? "#5F7C68" : "#8FB982",
    passed: night ? "#769980" : "#368457",
    passedEdge: night ? "#355544" : "#345341",
    current: night ? "#489B30" : "#4FAD30",
    currentEdge: night ? "#295F24" : "#337529",
    ring: night ? "#F1B59A" : c.accent,
    badge: night ? "#E8BEA1" : c.wash,
    badgeInk: night ? "#48291E" : c.accent,
    locked: night ? "#304139" : "#E2E8DC",
    lockedEdge: night ? "#26332B" : "#C9D3C6",
    action: night ? "#D8E4CD" : c.button,
    actionInk: night ? "#203326" : c.onButton,
  };
}

const ringRadius = 40;
const ringLength = 2 * Math.PI * ringRadius;

function NodeProgressRing({ color, track, fraction }: { color: string; track: string; fraction?: number }) {
  return <Svg width={86} height={86} viewBox="0 0 86 86" style={{ position: "absolute", top: 0, left: 0 }}>
    <Circle cx={43} cy={43} r={ringRadius} stroke={fraction === undefined ? color : track} strokeWidth={2} fill="none" />
    {fraction !== undefined && <Circle cx={43} cy={43} r={ringRadius} stroke={color} strokeWidth={3} fill="none"
      strokeLinecap="round" rotation={-90} origin="43,43" strokeDasharray={[ringLength, ringLength]} strokeDashoffset={ringLength * (1 - fraction)} />}
  </Svg>;
}

const LearningNode = memo(function LearningNode({ node, state, current, fraction, onPress }: {
  node: Node; state: NodeState; current: boolean; fraction?: number; onPress: () => void;
}) {
  const c = useJourneyColors();
  const locked = state.status === "locked" || state.status === "unpublished";
  const muted = locked || state.status === "unknown";
  const focused = current || state.status === "in-progress";
  const Icon = firstStepsIcons[node.id] ?? icons[node.kind];
  const Marker = state.status === "in-progress" ? undefined : state.status === "verified" ? ShieldCheck
    : state.done ? Check : state.status === "reinforce" ? RotateCcw : locked ? LockKeyhole : undefined;
  const fill = focused ? c.current : state.done ? c.passed : muted ? c.locked : c.panel;
  const edge = focused ? c.currentEdge : state.done ? c.passedEdge : c.lockedEdge;
  const icon = focused ? "#FFF3DD" : state.done ? "#FFF9E9" : muted ? c.muted : c.ink;
  return <Pressable accessibilityRole="button"
    accessibilityLabel={[node.title, statusLabels[state.status], state.status === "in-progress" && fraction !== undefined ? Math.round(100 * fraction) + "% through activity" : ""].filter(Boolean).join(", ")}
    onPress={onPress} style={({ pressed }) => [{ alignItems: "center", gap: 5, width: "100%" },
      pressed && { opacity: 0.79, transform: [{ scale: 0.97 }] }]}>
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: 86, height: 90, alignItems: "center", paddingTop: 7 }}>
      {focused && <NodeProgressRing color={c.ring} track={c.line} fraction={state.status === "in-progress" ? fraction : undefined} />}
      <View style={{ width: 70, height: 76, borderRadius: 35, backgroundColor: edge }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, borderWidth: 1.5, borderColor: focused ? "#D9FBAE" : c.line,
          backgroundColor: fill, alignItems: "center", justifyContent: "center" }}>
          {node.kind === "writing" ? <T bold size={32} color={icon}>{writingGlyphs[node.id] ?? (node.id.startsWith("kata") ? "ア" : "あ")}</T>
            : <Icon size={31} strokeWidth={1.7} color={icon} />}
        </View>
      </View>
      {Marker && <View style={{ position: "absolute", right: 2, bottom: 7, borderRadius: 13, width: 25, height: 25,
        backgroundColor: state.done ? c.action : muted ? c.lockedEdge : c.badge, alignItems: "center", justifyContent: "center" }}>
        <Marker size={14} color={state.done ? c.actionInk : muted ? c.muted : c.badgeInk} strokeWidth={2.2} />
      </View>}
    </View>
    <T bold={focused} size={15} color={muted ? c.muted : c.ink}
      style={{ textAlign: "center", paddingHorizontal: 4, backgroundColor: c.surface, borderRadius: 10, paddingVertical: 3 }}>{node.title}</T>
    {(focused || state.status === "reinforce" || state.status === "verified") && <T size={12} bold
      color={focused ? c.badgeInk : c.ink}
      style={{ textAlign: "center", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 7, backgroundColor: focused ? c.badge : c.panel }}>
      {statusLabels[state.status]}
    </T>}
  </Pressable>;
});

const lanes = [0.46, 0.76, 0.55, 0.22, 0.42, 0.72, 0.52, 0.26];

export function PathGeometry({ width, height, points, states }: {
  width: number; height: number; points: ({ x: number; y: number } | undefined)[]; states: NodeState[];
}) {
  const c = useJourneyColors();
  if (width <= 0 || height <= 0) return null;
  return <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
    style={{ position: "absolute", left: 0, top: 0, width, height }}>
    <Svg width={width} height={height}>
      {[0, 1].map(band => {
        const y = band ? height * 0.72 : 108;
        return <React.Fragment key={band}>
          {[0, 16, 32].map(delta => <Path key={delta}
            d={`M 2 ${y + delta} C ${width * .37} ${y + delta - 82}, ${width * .32} ${y + delta + 120}, ${width - 2} ${y + delta - 21}`}
            stroke={c.trail} opacity={0.15} strokeWidth={1} fill="none" />)}
        </React.Fragment>;
      })}
      <Path d={`M ${width - 68} ${height * .46 + 52} l 32 -52 l 32 52 z m 10 0 l 33 -36 l 24 36`}
        opacity={0.2} stroke={c.trail} strokeWidth={1} fill="none" />
      {points.slice(1).map((end, i) => {
        const start = points[i];
        if (!start || !end) return null;
        const mid = (start.y + end.y) / 2;
        return <Path key={i} d={`M ${start.x} ${start.y} C ${start.x} ${mid}, ${end.x} ${mid}, ${end.x} ${end.y}`}
          fill="none" stroke={states[i].done ? c.passed : c.trail} strokeWidth={states[i].done ? 5 : 4}
          opacity={states[i].done ? 1 : 0.68} strokeLinecap="round" strokeDasharray={states[i].done ? undefined : "2 11"} />;
      })}
    </Svg>
  </View>;
}

export function UnitPathSegment({ unit, states, current, fraction, open, position }: {
  unit: Unit; states: NodeState[]; current?: string; fraction?: number; open: (node: Node) => void; position: (id: string, y: number) => void;
}) {
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [offsets, setOffsets] = useState<Record<string, number>>({});
  const labelWidth = Math.min(220, frame.width * 0.55);
  const centers = unit.nodes.map((_, i) => Math.max(labelWidth / 2, Math.min(frame.width - labelWidth / 2,
    frame.width / 2 + (lanes[i % lanes.length] - 0.5) * Math.min(frame.width, 440))));
  function measure(node: Node, event: LayoutChangeEvent) {
    const y = event.nativeEvent.layout.y;
    setOffsets(previous => previous[node.id] === y ? previous : { ...previous, [node.id]: y });
    position(node.id, y);
  }
  return <View onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    setFrame(previous => previous.width === width && previous.height === height ? previous : { width, height });
  }} style={{ paddingTop: 23, paddingBottom: 16 }}>
    <PathGeometry width={frame.width} height={frame.height} states={states}
      points={unit.nodes.map((node, i) => offsets[node.id] === undefined ? undefined : { x: centers[i], y: offsets[node.id] + 43 })} />
    {unit.nodes.map((node, i) => <View key={node.id} onLayout={event => measure(node, event)}
      style={{ width: frame.width ? labelWidth : "70%", marginLeft: frame.width ? centers[i] - labelWidth / 2 : "15%", marginBottom: 11, minHeight: 106 }}>
      <LearningNode node={node} state={states[i]} current={current === node.id} fraction={fraction} onPress={() => open(node)} />
    </View>)}
  </View>;
}

export function MilestoneMark() {
  const c = useJourneyColors();
  return <Sparkles size={22} color={c.accent} strokeWidth={1.7} />;
}

