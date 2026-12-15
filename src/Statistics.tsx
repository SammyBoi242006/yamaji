import React, { useEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Flame from "lucide-react-native/icons/flame";
import Clock from "lucide-react-native/icons/clock";
import { activityStats, durationText, inPeriod, ranges, type Range } from "./activityStats";
import { quizBreakdown, score, sessionTitle, type Session, type QuizSubject } from "./study";
import { between, Label, row, T, Tap, useTheme } from "./ui";
import { useReducedMotion } from "./theme/useReducedMotion";
import { LessonAction } from "./lesson/LessonUI";

const colors = { quizzes: "#B9EF86", lessons: "#FFD18A", other: "#9DDDE4" };
const kinds = ["quizzes", "lessons", "other"] as const;
const names = { quizzes: "Quizzes", lessons: "Lessons", other: "Other" };
type Bucket = ReturnType<typeof activityStats>["buckets"][number];
const subjectStyles = {
  Kanji: ["字", "#C75137"], Vocabulary: ["語", "#328461"], Grammar: ["文", "#4177BF"],
  Radicals: ["部", "#8056AF"], Listening: ["聴", "#A76622"], Reading: ["読", "#347F90"],
};
function dateSpan(start: number, end: number) {
  const a = new Date(start), b = new Date(end - 1);
  const showYear = a.getFullYear() !== b.getFullYear() || a.getFullYear() !== new Date().getFullYear();
  const format = (date: Date) => date.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: showYear ? "numeric" : undefined,
  });
  return a.toDateString() === b.toDateString() ? format(a) : format(a) + " – " + format(b);
}

function ActivityChart({ buckets, selected, choose, reduce }: {
  reduce: boolean; buckets: Bucket[]; selected?: number; choose: (value?: number) => void;
}) {
  const grow = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const peak = Math.max(1, ...buckets.map(b => b.total));
  const chosen = selected === undefined ? undefined : buckets[selected];
  const visible = chosen ? [chosen] : buckets;
  const sum = (key: typeof kinds[number] | "days") => visible.reduce((n, b) => n + b[key], 0);
  const period = dateSpan(visible[0].start, visible[visible.length - 1].end);
  useEffect(() => {
    if (reduce) { grow.setValue(1); return; }
    grow.setValue(0);
    const motion = Animated.timing(grow, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    motion.start();
    return () => motion.stop();
  }, [grow, reduce]);
  return <View style={{ backgroundColor: "#153F32", borderRadius: 27, overflow: "hidden", padding: 18, gap: 14 }}>
    <Svg width={165} height={110} style={{ position: "absolute", top: 0, right: 0 }} pointerEvents="none">
      <Circle cx="120" cy="34" r="22" fill="#FFD18A" opacity=".86"/>
      <Path d="M4 97L74 32L90 32L165 92V110H4Z" fill="#33705B"/>
      <Path d="M51 54L74 32H90L115 52L94 45L88 55L80 44L69 55L69 47Z" fill="#BDD9C7"/>
      <Path d="M0 89Q45 59 88 78Q117 57 165 54V110H0Z" fill="#235644"/>
      <Path d="M0 72Q65 66 110 95L165 77V110H0Z" fill="#153F32"/>
    </Svg>
    <View style={{ gap: 4 }}>
      <Label color="#CEEBDB">STUDY ACTIVITY</Label>
      <View style={{ ...row, alignItems: "baseline", gap: 7, flexWrap: "wrap" }}>
        <T bold size={36} color="#FCFFF5">{sum("days")}</T>
        <T size={15} color="#E6F6EB">{sum("days") === 1 ? "active day" : "active days"}</T>
      </View>
      <View style={{ ...between, minHeight: 34, flexWrap: "wrap" }}>
        <T color="#D2E7DB" size={13}>{period}</T>
        {chosen && <Tap label="Clear date selection" onPress={() => choose()} style={{ paddingHorizontal: 7, paddingVertical: 8 }}>
          <T bold size={13} color={colors.quizzes}>Reset</T>
        </Tap>}
      </View>
    </View>
    <View style={{ flexDirection: "row", justifyContent: "space-evenly" }}>
      {buckets.map((b, i) => {
        const active = chosen === b;
        const height = b.total ? Math.max(6, b.total / peak * 94) : 0;
        const label = dateSpan(b.start, b.end);
        return <Tap key={b.start} selected={active} onPress={() => choose(active ? undefined : i)}
          label={label + ", " + b.quizzes + " quizzes, " + b.lessons + " lessons, " + b.other + " other activities"}
          style={{ flex: 1, gap: 6, alignItems: "center", opacity: !chosen || active ? 1 : .54 }}>
          <T bold size={12} color="#F2FFE9">{b.total}</T>
          <View style={{ width: "68%", maxWidth: 44, borderRadius: 12, backgroundColor: "#2C5547", height: 94,
            overflow: "hidden", justifyContent: "flex-end" }}>
            <Animated.View style={{ height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, height] }),
              borderRadius: 10, overflow: "hidden", flexDirection: "column-reverse" }}>
              {kinds.map(k => b[k] > 0 && <View key={k} style={{ flex: b[k], backgroundColor: colors[k] }}/>)}
            </Animated.View>
          </View>
          <T size={12} bold={active} color={active ? colors.quizzes : "#DEEEE4"}>{b.label}</T>
        </Tap>;
      })}
    </View>
    <View style={{ ...between, flexWrap: "wrap", borderTopWidth: 1, borderColor: "#3B6253", paddingTop: 13 }}>
      {kinds.map(k => <View key={k} style={{ ...row, gap: 5 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors[k] }}/>
        <T color="#EDF8F2" size={12}>{names[k]} {sum(k)}</T>
      </View>)}
    </View>
    {sum("other") > 0 && <T size={11} color="#C3D9CE">Other includes study cards, reviews and practice games.</T>}
    {!chosen && buckets.length > 1 && <T size={12} color="#D2E7DB">Tap a bar to explore that period.</T>}
  </View>;
}

function Accuracy({ counts }: { counts: ReturnType<typeof quizBreakdown>["overall"] }) {
  const c = useTheme();
  const { total, correct, skipped } = counts;
  const wrong = total - correct - skipped;
  const parts = [
    { title: "Correct", n: correct, color: "#53AD74", start: 0 },
    { title: "Incorrect", n: wrong, color: "#E88160", start: correct },
    { title: "Skipped", n: skipped, color: "#DBB453", start: correct + wrong },
  ];
  const length = 2 * Math.PI * 45;
  return <View style={{ ...row, gap: 20 }}>
    <View style={{ width: 112, height: 112, alignItems: "center", justifyContent: "center" }}>
      <Svg width={112} height={112} style={{ position: "absolute" }}>
        <Circle cx={56} cy={56} r={45} stroke={c.rail} strokeWidth={12} fill="none"/>
        {parts.map(p => p.n > 0 && <Circle key={p.title} cx={56} cy={56} r={45} strokeWidth={12} fill="none"
          stroke={p.color} rotation={-90 + 360 * p.start / total} origin="56,56"
          strokeDasharray={[length * p.n / total, length]}/>)}
      </Svg>
      <T bold size={22}>{Math.round(100 * correct / total)}%</T>
      <T size={11} color={c.muted}>Accuracy</T>
    </View>
    <View style={{ flex: 1, gap: 10 }}>
      {parts.map(p => <View key={p.title} style={{ ...row, gap: 7 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.color }}/>
        <T size={14} style={{ flex: 1 }}>{p.title}</T><T bold>{p.n}</T>
      </View>)}
    </View>
  </View>;
}

type Props = {
  history: Session[]; learner: string; records?: Record<string, number>; streak: number;
  open: (session: Session) => void; practice: () => void;
};

export function Statistics({ history, learner, records, streak, open, practice }: Props) {
  const c = useTheme();
  const reduce = useReducedMotion();
  const [range, setRange] = useState<Range>("7 days");
  const [selected, setSelected] = useState<number>();
  const [filter, setFilter] = useState<QuizSubject>();
  const [limit, setLimit] = useState(5);
  const [collapsed, collapse] = useState(false);
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh(n => n + 1);
    const sub = AppState.addEventListener("change", state => { if (state === "active") update(); });
    const timer = setInterval(update, 60_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);
  const { buckets, sessions } = activityStats(history, records ?? {}, learner, range, new Date());
  const period = selected !== undefined && buckets[selected] ? buckets[selected] : { start: buckets[0].start, end: buckets[buckets.length - 1].end };
  const quizzes = sessions.filter(s => inPeriod(s.time, period)).sort((a, b) => b.time - a.time);
  const { overall, subjects, seconds } = quizBreakdown(quizzes);
  const subject = subjects.find(item => item.subject === filter && item.total > 0);
  const list = subject?.sessions ?? quizzes;
  const surface = { borderRadius: 23, padding: 17, backgroundColor: c.surface, gap: 14 };
  function chooseDate(i?: number) {
    collapse(false);
    setSelected(i);
    setFilter(undefined);
    setLimit(5);
  }
  return <View style={{ gap: 15, width: "100%", maxWidth: 620, alignSelf: "center" }}>
    <View style={between}>
      <T bold size={30} style={{ letterSpacing: -1 }}>Your stats</T>
      <Label>記録</Label>
    </View>
    <View style={{ ...row, gap: 3, padding: 5, backgroundColor: c.surface, borderRadius: 19 }}>
      {ranges.map(value => <Tap key={value} selected={range === value} onPress={() => { setRange(value); chooseDate(); }}
        style={{ flex: 1, alignItems: "center", justifyContent: "center", minHeight: 42, borderRadius: 15,
          backgroundColor: range === value ? "#24553C" : "transparent" }}>
        <T bold size={14} color={range === value ? "#FAFFEE" : c.muted}>{value}</T>
      </Tap>)}
    </View>
    <ActivityChart key={range} reduce={reduce} buckets={buckets} selected={selected} choose={chooseDate}/>
    <View style={{ flexDirection: "row", gap: 11 }}>
      {[
        { label: "Current streak", value: streak + (streak === 1 ? " day" : " days"), Icon: Flame, ink: "#8E431D", bg: "#FFE6CE" },
        { label: "Quiz time", value: durationText(seconds), Icon: Clock, ink: "#315B68", bg: "#D6EEF0" },
      ].map(({ label, value, Icon, ink, bg }) => <View key={label} style={{ flex: 1, gap: 7, backgroundColor: bg, borderRadius: 20, padding: 14 }}>
        <View style={{ ...row, gap: 6 }}><Icon size={17} color={ink}/><T bold size={13} color={ink} style={{ flexShrink: 1 }}>{label}</T></View>
        <T bold size={24} color={ink}>{value}</T>
      </View>)}
    </View>
    <View style={surface}>
      <View style={between}>
        <T bold size={19}>Quiz results</T>
        <T size={13} color={c.muted}>{overall.total} questions</T>
      </View>
      {overall.total > 0 ? <Accuracy counts={overall}/> : <>
        <T color={c.muted}>No quizzes in this period. Complete a quiz to see your accuracy and subject scores.</T>
        <LessonAction title="Build a quiz" press={practice}/>
      </>}
    </View>
    {overall.total > 0 && <View style={surface}>
      <T bold size={19}>Accuracy by subject</T>
      <T size={13} color={c.muted}>Tap a subject to filter your quiz history.</T>
      {subjects.filter(item => item.total > 0).map(item => {
        const [glyph, color] = subjectStyles[item.subject];
        const active = item === subject;
        const percent = Math.round(100 * item.correct / item.total);
        return <Tap key={item.subject} selected={active}
          label={item.subject + ", " + item.correct + " correct out of " + item.total + ", filter quiz history"}
          onPress={() => { setFilter(active ? undefined : item.subject); setLimit(5); collapse(false); }}
          style={{ ...row, paddingVertical: 6 }}>
          <View style={{ backgroundColor: color, width: 39, height: 39, alignItems: "center", justifyContent: "center", borderRadius: 13 }}>
            <T bold color="white" size={19}>{glyph}</T>
          </View>
          <View style={{ flex: 1, gap: 7 }}>
            <View style={between}>
              <T bold size={14} color={active ? c.accent : c.ink}>{item.subject}</T>
              <T color={c.muted} size={12}>{item.correct}/{item.total}</T>
            </View>
            <View style={{ height: 7, borderRadius: 4, backgroundColor: c.rail }}>
              <View style={{ width: `${percent}%`, height: 7, borderRadius: 4, backgroundColor: color }}/>
            </View>
          </View>
          <View style={{ backgroundColor: active ? c.wash : c.rail, minWidth: 54, padding: 7, borderRadius: 11, alignItems: "center" }}>
            <T bold size={13} color={active ? c.accent : c.ink}>{percent}%</T>
          </View>
        </Tap>;
      })}
    </View>}
    {quizzes.length > 0 && <>
      <View style={{ ...between, flexWrap: "wrap" }}>
        <Tap label={collapsed ? "Expand quiz history" : "Collapse quiz history"} onPress={() => collapse(!collapsed)}
          style={{ ...row, gap: 5, minHeight: 44 }}>
          <T bold size={20}>Quiz history</T>
          <ChevronRight size={18} color={c.muted} style={{ transform: [{ rotate: collapsed ? "0deg" : "90deg" }] }}/>
        </Tap>
        {subject ? <Tap label="Clear subject filter" onPress={() => { setFilter(undefined); setLimit(5); }} style={{ paddingVertical: 12 }}>
          <T bold size={13} color={c.accent}>{subject.subject} ×</T>
        </Tap> : <T color={c.muted} size={13}>{list.length} {list.length === 1 ? "session" : "sessions"}</T>}
      </View>
      {!collapsed && list.slice(0, limit).map(session => <Tap key={session.id} onPress={() => open(session)}
        style={{ ...row, padding: 15, borderRadius: 19, backgroundColor: c.surface }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T bold size={15}>{sessionTitle(session)}</T>
          <T color={c.muted} size={12}>{(session.levels || [session.level]).join(" + ")} · {new Date(session.time).toLocaleDateString("en-US", {
            month: "short", day: "numeric", year: "numeric",
          })} · {durationText(session.seconds)}</T>
        </View>
        <T bold size={17}>{score(session)}/{session.answers.length}</T>
        <ChevronRight size={17} color={c.muted}/>
      </Tap>)}
      {!collapsed && list.length > limit && <LessonAction secondary title="Show more sessions" press={() => setLimit(n => n + 10)}/>}
    </>}
  </View>;
}
