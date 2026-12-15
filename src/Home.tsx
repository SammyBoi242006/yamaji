import React from "react";
import { Image, View, StyleSheet } from "react-native";
import Heart from "lucide-react-native/icons/heart";
import Layers from "lucide-react-native/icons/layers";
import LibraryBig from "lucide-react-native/icons/library-big";
import NotebookPen from "lucide-react-native/icons/notebook-pen";
import PencilLine from "lucide-react-native/icons/pencil-line";
import Puzzle from "lucide-react-native/icons/puzzle";
import Type from "lucide-react-native/icons/type";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Svg, { Circle, Path } from "react-native-svg";
import type { Journal } from "./Journal";
import { levelTotals } from "./levelTotals";
import { DailyKanji } from "./DailyKanji";
import { Scout } from "./Valley";
import { StudyStreakCard } from "./StudyStreakCard";
import {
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
  StudyActivity,
  Subject,
  Entry,
} from "./study";
const tones = [
  ["#ECD9CE", "#8E4034", "#D9B3A0"],
  ["#DCE4D6", "#3E5B49", "#B7C7B5"],
  ["#DFE3EB", "#465670", "#BDC4D3"],
  ["#E7E0EE", "#59436C", "#CDBFDC"],
];
const kanaTiles = {
  Hiragana: { motif: "あ", tone: ["#F0E2C8", "#694D2E", "#DAC399"], Icon: PencilLine },
  Katakana: { motif: "ア", tone: ["#D8E7E3", "#315C56", "#AAC9C1"], Icon: Type },
};

function SubjectTile({
  subject,
  onPress,
}: {
  subject: Subject | "Radicals" | keyof typeof kanaTiles;
  onPress?: () => void;
}) {
  const kana = subject === "Hiragana" || subject === "Katakana";
  const index = kana || subject === "Radicals" ? subjects.length : subjects.indexOf(subject);
  const [bg, ink, dec] = kana ? kanaTiles[subject].tone : tones[index];
  const Icon = kana ? kanaTiles[subject].Icon : [Layers, LibraryBig, NotebookPen, Puzzle][index];
  const motif = kana ? kanaTiles[subject].motif : subject === "Radicals" ? "部" : motifs[subject];
  const description = kana ? undefined : subject === "Radicals" ? "Kanji building blocks" : descriptions[subject];
  const style = [styles.subjectTile, { backgroundColor: bg, padding: kana ? 14 : 18 }];
  const content = (
    <>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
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
          {motif}
        </T>
      </View>
      <Icon color={ink} size={22} />
      <View style={{ gap: 4 }}>
        <T display size={kana ? 22 : 26} color={ink}>
          {subject}
        </T>
        {description && <View style={between}>
          <T size={12} color={ink}>
            {description}
          </T>
        </View>}
      </View>
    </>
  );
  return onPress ? <Tap onPress={onPress} style={style}>{content}</Tap> : <View style={style}>{content}</View>;
}

const styles = StyleSheet.create({
  subjectTile: { borderRadius: 21, overflow: "hidden", flexGrow: 1, flexBasis: 0, minHeight: 154, justifyContent: "space-between" },
  kanaRow: { flexDirection: "row", gap: 12 },
});
function LevelTrail({
  level,
  journal, learner,
  open,
}: {
  level: Level;
  journal: Journal; learner: string;
  open: (level: Level) => void;
}) {
  const c = useTheme();
  const stops = levels.map((name) => {
    const items = levelTotals(name, journal, learner);
    const count = items.reduce((sum, item) => sum + item.count, 0);
    const total = items.reduce((sum, item) => sum + item.total, 0);
    return {
      name,
      count,
      total,
      fraction: total ? count / total : 0,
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

function HomeFooter() {
  return (
    <View style={{ backgroundColor: "#15372C", borderRadius: 18, overflow: "hidden" }}>
      <Image accessible={false} pointerEvents="none" source={require("../assets/yamaji-dusk.png")}
        style={{ position: "absolute", bottom: 0, width: "100%", aspectRatio: 2 }} />
      <View style={{ paddingTop: 22, paddingHorizontal: 18, alignItems: "center", gap: 6 }}>
        <Heart accessible={false} size={22} color="#F4AD80" fill="#F4AD80" />
        <T display size={24} color="#FFF6E2" style={{ textAlign: "center" }}>Support Yamaji</T>
        <T size={14} color="#E0E8DA" style={{ textAlign: "center" }}>Donations coming soon</T>
      </View>
      <View pointerEvents="none" style={{ width: "100%", aspectRatio: 3 }} />
    </View>
  );
}

type Props = {
  name: string; goal: number; minutes: number; resume?: () => void;
  journal: Journal; learner: string;
  level: Level;
  history: readonly StudyActivity[];
  study: () => void;
  kana: (script: keyof typeof kanaTiles) => void;
  library: (s?: Subject, level?: Level) => void;
  entry: (e: Entry) => void;
  radicals: () => void;
};
export function Home({
  name, goal, minutes, resume,
  level,
  journal, learner,
  history,
  study,
  kana,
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
      <View style={{ gap: 16 }}>
        <View style={between}>
          <View style={{ flex: 1, gap: 5 }}>
            <T bold size={30} style={{ letterSpacing: -1 }}>Hey, {name.split(" ")[0]}!</T>
            <T color={c.muted}>{minutes >= goal ? "Daily goal reached!" : "Ready for a little Japanese?"}</T>
          </View>
          <Scout size={70}/>
        </View>
        <StudyStreakCard history={history} />
        <View style={{ backgroundColor: "#153D2C", borderRadius: 26, overflow: "hidden" }}>
          <Image accessible={false} source={require("../assets/yamaji-dusk.png")} style={{ position: "absolute", bottom: 0, width: "100%", aspectRatio: 2 }}/>
          <View style={{ padding: 20, gap: 10, alignItems: "flex-start", backgroundColor: "#10372766" }}>
            <Label color="#C4EDAA">JLPT {level}</Label>
            <T size={25} bold color="#FFFFF4">{resume ? "Your learning path" : "Daily practice"}</T>
            <Tap onPress={resume ?? study} style={{ ...row, marginTop: 17, paddingHorizontal: 19, minHeight: 48, backgroundColor: "#B8EF76", borderRadius: 16 }}>
              <T bold color="#183A27">{resume ? "Continue" : "Start practice"}</T><ChevronRight size={17} color="#183A27"/>
            </Tap>
          </View>
        </View>
        <Tap onPress={study} style={{ backgroundColor: c.surface, padding: 17, borderRadius: 21, gap: 12 }}>
          <View style={between}>
            <T bold size={17}>Daily quiz goal</T>
            <T bold color={c.accent}>{minutes} / {goal} min</T>
          </View>
          <View style={{ height: 10, borderRadius: 6, backgroundColor: c.rail }}>
            <View style={{ height: 10, borderRadius: 6, backgroundColor: "#67B54A", width: `${Math.min(100, minutes * 100 / goal)}%` }}/>
          </View>
          <T color={c.muted} size={13}>Choose a practice quiz</T>
        </Tap>
        <Tap
          onPress={() => entry(daily)}
          label={`Kanji of the day: ${daily.term}, ${daily.reading}, ${daily.meaning}. Open study card`}
        >
          <DailyKanji entry={daily} learned={journal.learned.includes(daily.id)} />
        </Tap>
        <LevelTrail
          level={level}
          journal={journal} learner={learner}
          open={(selected) => library(undefined, selected)}
        />
      </View>
      <View style={{ gap: 10 }}>
        <View style={between}>
          <T display size={27}>
            Study library
          </T>
          <Link title="Browse all" onPress={() => library()} />
        </View>
        <View style={{ gap: 12 }}>
          <View style={styles.kanaRow}>
            <SubjectTile subject="Hiragana" onPress={() => kana("Hiragana")} />
            <SubjectTile subject="Katakana" onPress={() => kana("Katakana")} />
          </View>
          {subjects.map((s) => (
            <SubjectTile key={s} subject={s} onPress={() => library(s)} />
          ))}
          <SubjectTile subject="Radicals" onPress={radicals} />
        </View>
      </View>
      <HomeFooter />
    </View>
  );
}
