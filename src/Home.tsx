import React from "react";
import { Image, View, StyleSheet } from "react-native";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import Layers from "lucide-react-native/icons/layers";
import LibraryBig from "lucide-react-native/icons/library-big";
import NotebookPen from "lucide-react-native/icons/notebook-pen";
import Puzzle from "lucide-react-native/icons/puzzle";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Svg, { Circle, Path } from "react-native-svg";
import {
  Button,
  Label,
  T,
  Tap,
  Link,
  Panel,
  row,
  between,
  useTheme,
} from "./ui";
import {
  entries,
  levels,
  motifs,
  subjects,
  descriptions,
  Level,
  Subject,
  Entry,
} from "./study";
const tones = [
  ["#ECD9CE", "#8E4034", "#D9B3A0"],
  ["#DCE4D6", "#3E5B49", "#B7C7B5"],
  ["#DFE3EB", "#465670", "#BDC4D3"],
  ["#E7E0EE", "#59436C", "#CDBFDC"],
];
function SubjectTile({
  subject,
  onPress,
}: {
  subject: Subject | "Radicals";
  onPress: () => void;
}) {
  const radical = subject === "Radicals";
  const index = radical ? subjects.length : subjects.indexOf(subject),
    [bg, ink, dec] = tones[index],
    Icon = [Layers, LibraryBig, NotebookPen, Puzzle][index];
  return (
    <Tap
      onPress={onPress}
      style={{
        backgroundColor: bg,
        borderRadius: 13,
        padding: 18,
        overflow: "hidden",
        flexGrow: 1,
        flexBasis: 0,
        minHeight: 154,
        justifyContent: "space-between",
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          width: 110,
          height: 105,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Svg width="110" height="105" style={StyleSheet.absoluteFill}>
          <Path
            d="M 0 52 L110 52 M55 0 L55 105 M0 0 L110 105 M110 0 L0 105"
            stroke={dec}
            strokeDasharray="3 4"
          />
        </Svg>
        <T display size={72} color={dec}>
          {radical ? "部" : motifs[subject]}
        </T>
      </View>
      <Icon color={ink} size={22} />
      <View style={{ gap: 4 }}>
        <T display size={26} color={ink}>
          {subject}
        </T>
        <View style={between}>
          <T size={12} color={ink}>
            {radical ? "Kanji building blocks" : descriptions[subject]}
          </T>
          <ArrowUpRight size={15} color={ink} />
        </View>
      </View>
    </Tap>
  );
}
function LevelTrail({
  level,
  learned,
  open,
}: {
  level: Level;
  learned: string[];
  open: (level: Level) => void;
}) {
  const c = useTheme();
  const stops = levels.map((name) => {
    const items = entries.filter((entry) => entry.level === name);
    const count = items.filter((entry) => learned.includes(entry.id)).length;
    return {
      name,
      count,
      total: items.length,
      fraction: items.length ? count / items.length : 0,
    };
  });
  const current = stops.find((stop) => stop.name === level)!;
  const circumference = 2 * Math.PI * 19;
  return (
    <Panel style={{ padding: 15, overflow: "hidden", gap: 14 }}>
      <View
        pointerEvents="none"
        style={{ position: "absolute", right: -18, top: -20 }}
        accessible={false}
      >
        <Svg width={116} height={88} viewBox="0 0 116 88">
          {[0, 1, 2, 3, 4].map((i) => (
            <Path
              key={i}
              d="M8 -8 C0 7 18 28 37 30 S65 25 73 47 S86 68 122 67"
              transform={`translate(${i * 6} ${-i * 7})`}
              stroke={c.line}
              fill="none"
            />
          ))}
        </Svg>
      </View>
      <View style={{ gap: 4 }}>
        <Label>CURRENT STUDY LEVEL</Label>
        <T display size={29}>
          JLPT {level}
        </T>
        <T size={13} color={c.muted}>
          {current.count} of {current.total} entries learned
        </T>
      </View>
      <View style={{ flexDirection: "row" }}>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: "10%",
            right: "10%",
            top: 22,
            height: 1,
            backgroundColor: c.line,
          }}
        />
        {stops.map(({ name, count, total, fraction }) => {
          const active = name === level;
          return (
            <Tap
              key={name}
              onPress={() => open(name)}
              label={`JLPT ${name}${active ? ", current study level" : ""}, ${count} of ${total} entries learned. Open library`}
              style={{ flex: 1, alignItems: "center", gap: 4 }}
            >
              <View
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  paddingHorizontal: 3,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? c.green : c.surface,
                  borderRadius: 24,
                }}
              >
                <Svg
                  width={44}
                  height={44}
                  viewBox="0 0 44 44"
                  style={{ position: "absolute" }}
                  accessible={false}
                >
                  <Circle
                    cx={22}
                    cy={22}
                    r={19}
                    fill="none"
                    stroke={active ? "#C0CBB5" : c.line}
                    strokeWidth={1.5}
                  />
                  {fraction > 0 && (
                    <Circle
                      cx={22}
                      cy={22}
                      r={19}
                      fill="none"
                      stroke={active ? "#F4EBD3" : c.accent}
                      strokeWidth={3}
                      strokeDasharray={[circumference, circumference]}
                      strokeDashoffset={circumference * (1 - fraction)}
                      transform="rotate(-90 22 22)"
                    />
                  )}
                </Svg>
                <T size={15} bold={active} color={active ? "#F4EBD3" : c.ink}>
                  {name}
                </T>
              </View>
              <T size={12} bold={active} color={active ? c.accent : c.muted}>
                {Math.round(fraction * 100)}%
              </T>
            </Tap>
          );
        })}
      </View>
    </Panel>
  );
}

type Props = {
  learned: string[];
  level: Level;
  study: () => void;
  library: (s?: Subject, level?: Level) => void;
  entry: (e: Entry) => void;
  radicals: () => void;
};
export function Home({
  level,
  learned,
  study,
  library,
  entry,
  radicals,
}: Props) {
  const c = useTheme();
  const kanji = entries.filter((e) => e.subject === "Kanji");
  const today = new Date();
  const daily =
    kanji[
      Math.floor(
        Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) /
          86400000,
      ) % kanji.length
    ];
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 14 }}>
        <LevelTrail
          level={level}
          learned={learned}
          open={(selected) => library(undefined, selected)}
        />
        <Tap
          onPress={() => entry(daily)}
          label={`Kanji of the day: ${daily.term}, ${daily.reading}, ${daily.meaning}. Open study card`}
          style={{
            ...row,
            minHeight: 84,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 14,
            backgroundColor: "#284737",
          }}
        >
          <View
            style={{
              width: 54,
              height: 54,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 12,
              backgroundColor: "#385B46",
              borderWidth: 1,
              borderColor: "#718872",
            }}
          >
            <T display size={34} color="#F4EBD3">
              {daily.term}
            </T>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Label color="#D9DFCB">KANJI OF THE DAY</Label>
            <T size={15} bold color="#F4EBD3">
              {daily.reading} ? {daily.meaning}
            </T>
          </View>
          <ChevronRight size={19} color="#C0CBB5" />
        </Tap>
        <View
          style={{
            minHeight: 285,
            borderRadius: 16,
            backgroundColor: "#F2DCB2",
            overflow: "hidden",
            justifyContent: "center",
          }}
        >
          <Image
            accessible={false}
            source={require("../assets/mountain-print.jpg")}
            resizeMode="stretch"
            style={{
              width: "135%",
              height: 145,
              position: "absolute",
              right: 0,
              bottom: 0,
            }}
          />
          <View
            style={{
              padding: 20,
              alignItems: "flex-start",
              gap: 12,
              marginBottom: 78,
            }}
          >
            <T display size={36} color="#28382C">
              Daily practise
            </T>
            <T color="#405043" size={15}>
              A study session shaped by what you know and what’s due for review.
            </T>
            <Button title="Start learning" onPress={study} />
          </View>
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <View style={between}>
          <T display size={27}>
            Study library
          </T>
          <Link title="Browse all" onPress={() => library()} />
        </View>
        <View style={{ gap: 12 }}>
          {subjects.map((s) => (
            <SubjectTile key={s} subject={s} onPress={() => library(s)} />
          ))}
          <SubjectTile subject="Radicals" onPress={radicals} />
        </View>
      </View>
      <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 10, paddingBottom: 4 }}>
        <View style={{ alignSelf: "flex-start", alignItems: "center" }}>
          <Image
            accessibilityLabel="Yamaji logo"
            source={require("../assets/android-icon-monochrome.png")}
            style={{ width: 68, height: 54, tintColor: c.ink }}
            resizeMode="contain"
          />
          <T size={13} color={c.muted} style={{ textDecorationLine: "underline" }}>Support us</T>
        </View>
      </View>
    </View>
  );
}
