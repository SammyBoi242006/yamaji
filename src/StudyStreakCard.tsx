import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, View } from "react-native";
import Check from "lucide-react-native/icons/check";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Flame from "lucide-react-native/icons/flame";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { JourneySheet } from "./journey/JourneySheet";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { streak, studyCalendar, studyWeek, type lessonStreak, type StudyActivity } from "./study";
import { useReducedMotion } from "./theme/useReducedMotion";
import { dark, Panel, row, T, Tap, useTheme } from "./ui";

const cellSize = 10;
const step = cellSize + 3;
const gridHeight = 7 * step - 3;
const lightColors = ["#ECEDE4", "#C8DFC6", "#87B489", "#4F8A5C", "#26583D"];
const darkColors = ["#354138", "#365A42", "#4D7955", "#71A673", "#A3CD9C"];
const weekdays = ["", "Mon", "", "Wed", "", "Fri", ""];

export function StudyStreakCard({ history }: { history: readonly StudyActivity[] }) {
  const c = useTheme();
  const reducedMotion = useReducedMotion();
  const [details, setDetails] = useState(false);
  const today = new Date();
  const days = streak(history, today);

  const week = studyWeek(history, today);
  const studied = week.filter(day => day.studied).map(day => day.date.toLocaleDateString("en-US", { weekday: "long" }));
  return <>
    <Tap label={`${days} day streak. Studied this week: ${studied.join(", ") || "no days yet"}. View study activity`}
      onPress={() => setDetails(true)}
      style={{ ...row, gap: 7, minHeight: 54, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 18, backgroundColor: c.surface }}>
      <View style={{ ...row, gap: 4 }}>
        <Flame size={21} color="#E57224" fill="#FFB649"/>
        <View>
          <T bold size={15}>{days} {days === 1 ? "day" : "days"}</T>
          <T size={10} color={c.muted}>Streak</T>
        </View>
      </View>
      <View style={{ ...row, flex: 1, gap: 3 }}>
        {week.map(day => <View key={day.date.getTime()} style={{ flex: 1, alignItems: "center" }}>
          <View style={{ width: "100%", maxWidth: 27, aspectRatio: 1, borderRadius: 15,
            alignItems: "center", justifyContent: "center", backgroundColor: day.studied ? "#307B49" : c.rail,
            borderWidth: day.isToday ? 1.5 : 0, borderColor: day.studied ? "#94D567" : c.accent }}>
            <T size={11} bold={day.studied || day.isToday} color={day.studied ? "#FFFFFF" : day.isToday ? c.accent : c.muted}>
              {day.date.toLocaleDateString("en-US", { weekday: "narrow" })}
            </T>
          </View>
        </View>)}
      </View>
      <ChevronRight size={15} color={c.muted}/>
    </Tap>
    {details && <JourneySheet title="Study activity" eyebrow="Streak" close={() => setDetails(false)} reducedMotion={reducedMotion}>
      <WeekStrip week={week} dates />
      <YearCalendar history={history} />
    </JourneySheet>}
  </>;
}

function WeekStrip({ week, dates = false }: { week: ReturnType<typeof studyWeek>; dates?: boolean }) {
  const c = useLessonColors();
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {week.map(({ date, studied, isToday }) => {
        const label = date.toLocaleDateString("en-US", { weekday: "long" });
        return (
          <View key={date.toDateString()} accessible
            accessibilityLabel={`${label} ${date.getDate()}${isToday ? ", today" : ""}${studied ? ", studied" : ", no study recorded"}`}
            style={{ flex: 1, alignItems: "center", gap: 4, flexDirection: dates ? "column-reverse" : "column" }}>
            <View style={{ width: 27, height: 27, borderRadius: 14, justifyContent: "center", alignItems: "center",
              backgroundColor: studied ? c.positive : c.rail, borderWidth: isToday ? 1 : 0, borderColor: studied ? c.positive : c.selection }}>
              {studied ? <Check size={15} strokeWidth={2.6} color={c.bg === dark.bg ? dark.bg : c.cream} />
                : dates && <T size={12} bold={isToday} color={isToday ? c.ink : c.muted}>{date.getDate()}</T>}
            </View>
            <T size={11} bold={studied || isToday} color={studied ? c.positive : isToday ? c.ink : c.muted}>{label[0]}</T>
          </View>
        );
      })}
    </View>
  );
}

export function DailyCelebration({ pending, learner, mark }: {
  pending: ReturnType<typeof lessonStreak>; learner: string; mark: (learner: string, day: string) => void;
}) {
  const reduced = useReducedMotion();
  const [result, setResult] = useState<ReturnType<typeof lessonStreak>>();
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      if (pending.day === new Date().toDateString()) {
        setResult({ ...pending, week: pending.week.map(entry => ({ ...entry, date: new Date(entry.date) })) });
      }
      mark(learner, pending.day);
    }, 1250);
    return () => clearTimeout(timer);
  }, [pending, learner, mark]);
  if (!result) return null;
  const close = () => setResult(undefined);
  return <JourneySheet title="Streak updated" eyebrow="Daily progress" reducedMotion={reduced} close={close}>
    <StreakCelebration result={result} reducedMotion={reduced} />
    <LessonAction title="Continue" press={close} />
  </JourneySheet>;
}

function StreakCelebration({ result, reducedMotion }: {
  result: NonNullable<ReturnType<typeof lessonStreak>>; reducedMotion: boolean;
}) {
  const c = useLessonColors();
  const fire = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;
    const pulse = Animated.sequence([
      Animated.timing(fire, { toValue: 1, duration: 430, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(fire, { toValue: 0, duration: 620, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]);
    const motion = Animated.loop(pulse);
    motion.start();
    return () => { motion.stop(); fire.setValue(0); };
  }, [fire, reducedMotion]);

  const stats = [
    { label: "Study days", value: result.activeDays },
    { label: "Lessons", value: result.lessons },
    { label: "Practice sessions", value: result.practice },
  ];

  return (
    <Panel style={{ gap: 16, padding: 16 }}>
      <View style={{ alignItems: "center", gap: 2 }}>
        <View style={{ width: 104, height: 104, alignItems: "center", justifyContent: "center",
          borderRadius: 52, backgroundColor: c.wash, borderWidth: 1, borderColor: c.line }}>
          <Animated.View style={{ transform: [
            { scale: fire.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) },
            { translateY: fire.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
            { rotate: fire.interpolate({ inputRange: [0, 1], outputRange: ["-3deg", "5deg"] }) },
          ] }}>
            <Svg width={61} height={64} viewBox="0 0 60 64" accessible={false}>
              <Defs><LinearGradient id="flame" x1="0%" y1="0%" x2="80%" y2="100%">
                <Stop offset="0%" stopColor="#FFBB61" /><Stop offset="100%" stopColor="#DB5639" />
              </LinearGradient></Defs>
              <Path fill="url(#flame)" fillRule="evenodd"
                d="M33 3c3 13 19 21 21 38 1 13-9 21-23 21S7 53 7 41c0-10 6-19 12-25 1 5 4 8 7 10C25 17 30 9 33 3ZM33 31c0 6-4 9-6 13-2-1-3-3-4-5-4 5-5 13 1 17 5 4 13 2 16-3 4-7-2-16-7-22Z" />
            </Svg>
          </Animated.View>
        </View>
        <T display size={59} style={{ lineHeight: 69 }}>{result.days}</T>
        <T bold size={22}>Day streak</T>
        <T size={14} color={c.muted} style={{ textAlign: "center", marginTop: 3 }}>
          {result.days === 1 ? "You started a new streak!" : "Your streak grew by a day!"}
        </T>
      </View>
      <WeekStrip week={result.week} dates />
      <Panel style={{ padding: 12, gap: 10, backgroundColor: c.raised }}>
        <T bold size={13} color={c.muted} style={{ textAlign: "center" }}>Your stats</T>
        <View style={{ flexDirection: "row" }}>
          {stats.map(({ label, value }) => (
            <View key={label} style={{ flex: 1, alignItems: "center", gap: 2 }}>
              <T bold size={21}>{value}</T>
              <T size={11} style={{ textAlign: "center" }} color={c.muted}>{label}</T>
            </View>
          ))}
        </View>
      </Panel>
    </Panel>
  );
}

function YearCalendar({ history }: { history: readonly StudyActivity[] }) {
  const c = useTheme();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const colors = c === dark ? darkColors : lightColors;
  const { days, weekCount, activeDays } = studyCalendar(history);
  const gridWidth = weekCount * step - 3;
  const summary = `${activeDays} study ${activeDays === 1 ? "day" : "days"} in the past year`;

  return (
    <Panel style={{ paddingHorizontal: 14, paddingVertical: 9, gap: 6 }}>
      <T size={12} color={c.muted}>{summary}</T>

      <View style={styles.chart}>
        <View style={styles.weekdays} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {weekdays.map((day, index) => (
            <View key={index} style={styles.weekday}>
              {!!day && <T size={10} color={c.muted}>{day}</T>}
            </View>
          ))}
        </View>
        <ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
          style={styles.scroller}
        >
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel="Daily study calendar for the past year. Greener squares represent more completed sessions. Today's square is outlined."
            style={{ width: gridWidth }}
          >
            <View style={styles.months}>
              {days.map(({ key, week, monthLabel }) => monthLabel && (
                <T key={key} size={10} color={c.muted} style={{ position: "absolute", left: Math.min(week * step, gridWidth - 25) }}>
                  {monthLabel}
                </T>
              ))}
            </View>
            <Svg width={gridWidth} height={gridHeight}>
              {days.map(({ key, week, weekday, sessions, isToday }) => (
                <Rect
                  key={key}
                  x={week * step + 0.5}
                  y={weekday * step + 0.5}
                  width={cellSize - 1}
                  height={cellSize - 1}
                  rx={2}
                  fill={colors[Math.min(sessions, colors.length - 1)]}
                  stroke={isToday ? c.muted : "none"}
                  strokeWidth={1}
                />
              ))}
            </Svg>
          </View>
        </ScrollView>
      </View>

      <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <T size={10} color={c.muted}>Less</T>
        {colors.map((color) => <View key={color} style={[styles.swatch, { backgroundColor: color }]} />)}
        <T size={10} color={c.muted}>More</T>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 6, direction: "ltr" },
  weekdays: { width: 23, height: gridHeight },
  weekday: { height: step, justifyContent: "center" },
  scroller: { flex: 1 },
  months: { height: 16 },
  legend: { ...row, gap: 3, justifyContent: "flex-end" },
  swatch: { width: cellSize - 1, height: cellSize - 1, borderRadius: 2 },
});
