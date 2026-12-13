import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, ScrollView, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import BookOpen from "lucide-react-native/icons/book-open";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Flame from "lucide-react-native/icons/flame";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";
import type { CourseAvailability, CourseProgress, CourseReference, CourseRoadmap, CourseRun, LessonBlock } from "../../supabase/functions/_shared/course";
import { apiRequest } from "../api";
import { type Level } from "../study";
import { Meter, T, Tap, between, row } from "../ui";
import { cachedContent, progressKey, savedRunKey } from "./courseQueries";
import { JourneyAction, JourneySheet } from "./JourneySheet";
import { MilestoneMark, UnitPathSegment, useJourneyColors } from "./LearningPath";
import { buildJourney, nodeKinds, nodeState, statusLabels, type Node, type Section, type Unit } from "./model";
import { LearnPreferencesSheet } from "./LearnPreferencesSheet";
import { LoadingScene } from "../LoadingScene";
import { LoadingSpinner } from "../LoadingSpinner";
import { useReducedMotion } from "../theme/useReducedMotion";

type Launch = (course: string, target: string, resume?: string, timed?: boolean) => void;
type Sheet = { kind: "levels" | "courses" | "sections" | "units" | "guide" | "preferences" } | { kind: "node"; node: Node };

export function LearnJourneyScreen({ level, token, learner, open, review, streak, brand, profile, visible }: {
  level: Level; token: string; learner: string; open: Launch; review: (level: Level) => void;
  streak: number; brand: React.ReactNode; profile: React.ReactNode; visible: boolean;
}) {
  const c = useJourneyColors();
  const [selected, select] = useState<Level>("N5");
  const [classicN5, setClassicN5] = useState(false);
  const [sheet, setSheet] = useState<Sheet>();
  const reducedMotion = useReducedMotion();
  const catalogue = useQuery({ queryKey: ["courses"], queryFn: ({ signal }) =>
    cachedContent<{ courses: CourseAvailability[]; firstSteps?: CourseAvailability }>("/courses", signal) });
  const firstSteps = catalogue.data?.value.firstSteps;
  const classic = catalogue.data?.value.courses.find(item => item.level === selected);
  const edition = selected === "N5" && !classicN5 && firstSteps ? firstSteps : classic;
  const courseId = selected === "N5" && edition?.available ? edition.courseId : undefined;
  const metadata = useQuery({ queryKey: ["course-roadmap", courseId], enabled: !!courseId,
    queryFn: ({ signal }) => cachedContent<CourseRoadmap>('/courses/' + courseId, signal) });
  const progress = useQuery({ queryKey: progressKey(learner, courseId ?? ""), enabled: !!learner && !!courseId && !!token, staleTime: 0, retry: 1,
    queryFn: ({ signal }) => apiRequest<CourseProgress>('/courses/' + courseId + '/progress', token, { signal }) });
  const activeId = progress.data?.active?.id;
  const saved = useQuery({
    queryKey: ["course-journey-saved-run", learner, courseId, activeId, progress.dataUpdatedAt],
    enabled: visible && !!learner && !!courseId && !!activeId,
    queryFn: async () => {
      const data = await AsyncStorage.getItem(savedRunKey(learner, courseId!));
      const run = data ? JSON.parse(data) as CourseRun : undefined;
      return run?.id === activeId && run?.status === "active" ? run : null;
    },
    staleTime: 0,
    gcTime: 0,
  });
  const course = metadata.data?.value;
  const close = () => setSheet(undefined);
  return <View style={{ flex: 1, width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 16 }}>
    <View style={{ ...between, paddingVertical: 6, flexWrap: "wrap", columnGap: 8, rowGap: 0, minHeight: 55 }}>
      <View style={{ flexShrink: 1 }}>{brand}</View>
      <View style={{ ...row, gap: 7 }}>
        <View accessible accessibilityLabel={streak + " day streak"} style={{ ...row, gap: 4, paddingHorizontal: 3 }}>
          <Flame size={17} color={c.accent} /><T bold size={14}>{streak}</T>
        </View>
        <Tap label={"Choose JLPT level, " + selected + " selected"} onPress={() => setSheet({ kind: "levels" })}
          style={{ ...row, gap: 5, borderWidth: 1, borderColor: c.line, borderRadius: 10, minHeight: 44, paddingHorizontal: 10 }}>
          <T bold size={14}>{selected}</T><ChevronDown size={14} color={c.ink} />
        </Tap>
        {!!course && (!course.preview || course.playablePreview) && <Tap label="Learning preferences" onPress={() => setSheet({ kind: "preferences" })}
          style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
          <SlidersHorizontal size={18} color={c.ink} />
        </Tap>}
        {profile}
      </View>
    </View>
    {selected === "N5" && firstSteps?.available && !!classic?.available && <Tap label={"Choose N5 course, " + edition?.title}
      onPress={() => setSheet({ kind: "courses" })} style={{ ...row, gap: 6, minHeight: 44 }}>
      <T bold>{edition?.title}</T><ChevronDown size={16} color={c.muted} />
    </Tap>}
    {course ? <Journey key={course.id + "." + course.version} course={course} progress={progress.data} saved={saved.data ?? undefined}
      syncing={progress.isPending} syncError={!!progress.error} cached={!!metadata.data?.cached} retry={() => { void metadata.refetch(); void progress.refetch(); }}
      open={open} review={review} reducedMotion={reducedMotion} sheet={sheet} show={setSheet} close={close} />
      : selected === "N5" && (catalogue.isFetching || metadata.isFetching || !catalogue.data && !catalogue.error)
        ? <ScrollView contentContainerStyle={{ paddingVertical: 12 }}><LoadingScene label="Opening your learning path…" /></ScrollView>
        : <View style={{ paddingVertical: 24, gap: 12 }}>
        <T bold size={23}>{selected !== "N5" ? selected + " course is coming soon"
          : catalogue.error || metadata.error ? "Course outline unavailable"
          : "N5 course unavailable"}</T>
        {selected !== "N5" && <><T color={c.muted}>Your {level} study preferences still apply in Practice and Smart Learning.</T>
          <JourneyAction title="Explore N5" onPress={() => select("N5")} /></>}
        {selected === "N5" && (catalogue.error || metadata.error || (catalogue.data && !courseId)) &&
          <JourneyAction title="Retry" onPress={() => { void catalogue.refetch(); if (courseId) void metadata.refetch(); }} />}
      </View>}
    {sheet?.kind === "levels" && <JourneySheet title="JLPT courses" eyebrow="Yamaji" close={close} reducedMotion={reducedMotion}>
      {(["N5", "N4", "N3", "N2", "N1"] as const).map(item => <Tap key={item} selected={selected === item}
        onPress={() => { select(item); close(); }} style={{ ...between, minHeight: 48, paddingHorizontal: 11, backgroundColor: selected === item ? c.panel : c.rail, borderRadius: 9 }}>
        <T bold>{item}</T><T color={c.muted}>{item === "N5" ? "Structured course" : "Coming soon"}</T>
      </Tap>)}
    </JourneySheet>}
    {sheet?.kind === "courses" && <JourneySheet title="Choose an N5 course" eyebrow="Learn" close={close} reducedMotion={reducedMotion}>
      <JourneyAction title="First Steps" secondary={classicN5} onPress={() => { setClassicN5(false); close(); }} />
      <JourneyAction title="Japanese Foundations" secondary={!classicN5} onPress={() => { setClassicN5(true); close(); }} />
    </JourneySheet>}
    {sheet?.kind === "preferences" && course && <LearnPreferencesSheet course={course.id} learner={learner} token={token} close={close} reducedMotion={reducedMotion} />}
  </View>;
}

function Journey({ course, progress, saved, syncing, syncError, cached, retry, open, review, reducedMotion, sheet, show, close }: {
  course: CourseRoadmap; progress?: CourseProgress; saved?: CourseRun; syncing: boolean; syncError: boolean; cached: boolean;
  retry: () => void; open: Launch; review: (level: Level) => void; reducedMotion: boolean;
  sheet?: Sheet; show: (sheet: Sheet) => void; close: () => void;
}) {
  const c = useJourneyColors();
  const sections = useMemo(() => buildJourney(course), [course]);
  const units = useMemo(() => sections.flatMap(section => section.units), [sections]);
  const active = progress?.active;
  const trackPreview = !course.preview || course.playablePreview;
  const loadingProgress = trackPreview && syncing && !progress;
  const target = active?.target ?? (trackPreview ? progress?.next : undefined);
  const positionTarget = target ?? (progress?.finalPassed && !course.preview ? "final" : undefined);
  const targetUnit = units.find(unit => unit.nodes.some(node => node.id === positionTarget) || (!!positionTarget && unit.challenge?.id === positionTarget));
  const recommended = targetUnit?.nodes.find(node => node.id === target) ?? (targetUnit?.challenge?.id === target ? targetUnit?.challenge : undefined);
  const [browsing, browse] = useState<{ section: number; unitId?: string }>();
  const section = sections[(browsing?.section ?? sections.find(item => item.units.includes(targetUnit ?? units[0]))?.number ?? 1) - 1];
  const unit = browsing ? section.units.find(item => item.id === browsing.unitId) ?? section.units[0] : targetUnit ?? section.units[0];
  const index = unit ? units.indexOf(unit) : -1;
  const later = index >= 0 ? units[index + 1] : undefined;
  const earlier = index > 0 ? units[index - 1] : undefined;
  const states = useMemo(() => unit?.nodes.map(node => nodeState(node, unit, course, progress)) ?? [], [unit, course, progress]);
  const completed = states.filter(state => state.done).length;
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const viewport = useRef(0);
  const offsets = useRef(new Map<string, number>());
  const pendingScroll = useRef<string | undefined>(undefined);
  const recommendation = useRef<string | undefined>(undefined);
  const animation = useRef<number | undefined>(undefined);
  const fraction = saved?.budget ? Math.min(1, saved.completed / saved.budget) : undefined;
  const previousTargetUnit = useRef<Unit | undefined>(undefined);
  const [completion, setCompletion] = useState<Unit>();

  const align = useCallback((id: string, animate: boolean) => {
    const y = offsets.current.get(id);
    if (y === undefined || !list.current) { pendingScroll.current = id; return; }
    pendingScroll.current = undefined;
    if (animation.current !== undefined) cancelAnimationFrame(animation.current);
    animation.current = requestAnimationFrame(() => {
      // Leave room for the active circle, a wrapped title and its state below it.
      const context = Math.max(92, Math.min(265, viewport.current - 208));
      list.current?.scrollTo({ y: Math.max(0, y - context), animated: animate });
    });
  }, []);
  useEffect(() => () => { if (animation.current !== undefined) cancelAnimationFrame(animation.current); }, []);
  const position = useCallback((id: string, y: number) => {
    offsets.current.set(id, y);
    if (pendingScroll.current === id) align(id, false);
  }, [align]);
  useEffect(() => {
    if (!positionTarget || browsing || positionTarget === recommendation.current) return;
    recommendation.current = positionTarget;
    const previous = previousTargetUnit.current;
    if (previous && targetUnit && previous.id !== targetUnit.id &&
      previous.nodes.every(node => nodeState(node, previous, course, progress).done)) setCompletion(previous);
    previousTargetUnit.current = targetUnit;
    if (targetUnit && targetUnit.nodes.some(node => node.id === positionTarget)) align(positionTarget, false);
  }, [positionTarget, targetUnit, align, browsing, course, progress]);

  function choose(sectionNumber: number, next?: Unit) {
    close();
    setCompletion(undefined);
    pendingScroll.current = undefined;
    if (animation.current !== undefined) cancelAnimationFrame(animation.current);
    if (next?.id === unit?.id) list.current?.scrollTo({ y: 0, animated: !reducedMotion });
    browse({ section: sectionNumber, unitId: next?.id });
  }
  function chooseUnit(unit: Unit) {
    const destination = sections.find(item => item.units.includes(unit));
    if (destination) choose(destination.number, unit);
  }
  function returnToCurrent() {
    browse(undefined);
    if (target && targetUnit?.nodes.some(node => node.id === target)) {
      if (unit?.id === targetUnit.id) align(target, !reducedMotion);
      else pendingScroll.current = target;
    }
    else if (recommended) show({ kind: "node", node: recommended });
  }
  function launch(nodeId: string, timed?: boolean) {
    close();
    if (nodeId === target) browse(undefined);
    open(course.id, nodeId, active?.target === nodeId ? active.id : undefined, timed);
  }
  const showNode = (node: Node) => show({ kind: "node", node });
  const preview = unit && sheet?.kind === "node" ? sheet.node : undefined;
  const previewUnit = preview && units.find(item => item.nodes.includes(preview) || item.challenge === preview);
  const nextState = recommended && targetUnit ? nodeState(recommended, targetUnit, course, progress) : undefined;
  return <>
    <View style={{ paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, backgroundColor: c.panel, gap: 5 }}>
      <Tap label={"Choose section, Section " + section.number + ", " + section.title} onPress={() => show({ kind: "sections" })}
        style={{ ...between, minHeight: 44 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <T size={13} color={c.muted}>SECTION {section.number} · {section.japanese}</T>
          <T bold size={24}>{section.title}</T>
        </View>
        <ChevronDown size={18} color={c.ink} />
      </Tap>
      {unit && course.playablePreview && section.units.length > 1 ? <Tap label={"Choose unit, Unit " + unit.number + ", " + unit.title}
        style={{ ...between, minHeight: 44 }} onPress={() => show({ kind: "units" })}>
        <T size={15} style={{ flex: 1 }}>{'Unit ' + unit.number + ' · ' + unit.title}</T>
        <ChevronDown size={14} color={c.muted} />
      </Tap> : <T size={15}>{unit ? 'Unit ' + unit.number + ' · ' + unit.title : "Section preview"}</T>}
      {unit && <>
        {progress && trackPreview && <UnitProgress key={unit.id} value={completed / unit.nodes.length} reducedMotion={reducedMotion} />}
        <View style={{ ...between, flexWrap: "wrap" }}>
          {!loadingProgress && <T size={13} color={c.muted} style={{ flexShrink: 1 }}>{!trackPreview ? "Development preview"
            : progress ? completed + " of " + unit.nodes.length + " steps complete" : "Progress unavailable"}</T>}
          <Tap label={"Unit guide for " + unit.title} onPress={() => show({ kind: "guide" })}
            style={{ ...row, minHeight: 44, gap: 6 }}><BookOpen size={17} color={c.ink} /><T size={13} bold>Unit guide</T></Tap>
        </View>
        {loadingProgress && <LoadingSpinner label="Loading progress…" />}
      </>}
    </View>
    {(syncError || cached) && <Tap onPress={retry} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}>
      <T color={c.accent} size={13}> {progress ? "Progress may be out of date." : "Showing the course outline."} Retry sync</T>
    </Tap>}
    {completion && <Tap onPress={() => chooseUnit(completion)} label={completion.title + " complete. Revisit unit."} style={{ ...row, minHeight: 44, paddingHorizontal: 8 }}>
      <MilestoneMark /><T size={13} bold style={{ flex: 1 }}>{completion.title} complete</T>
    </Tap>}
    {target && (browsing || !!targetUnit || !!active) && <Tap onPress={targetUnit ? returnToCurrent : () => launch(target)}
      style={{ ...row, minHeight: 44, alignSelf: "flex-end", paddingHorizontal: 9, gap: 5 }}>
      <ArrowUp size={14} color={c.accent} /><T size={13} bold color={c.accent}>{targetUnit ? "Return to current lesson" : "Resume saved activity"}</T>
    </Tap>}
    <ScrollView key={unit?.id ?? section.number} ref={list} style={{ flex: 1 }} showsVerticalScrollIndicator={false}
      onLayout={event => { viewport.current = event.nativeEvent.layout.height; }}
      contentContainerStyle={{ paddingBottom: 18 }}>
      {unit ? <>
        {course.playablePreview && <T size={13} color={c.accent}>{course.earlyAccess ? "Early access" : "Development preview"}</T>}
        <UnitPathSegment unit={unit} states={states} current={target && trackPreview ? target : undefined}
          fraction={fraction} position={position} open={showNode} />
        <View style={{ gap: 12 }}>
          {recommended && nextState?.eligible && (!active || active.target === recommended.id) && (unit === targetUnit) &&
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.panel, padding: 14, gap: 8 }}>
              <T size={13} color={c.muted}>{active ? "SAVED ACTIVITY" : progress?.recommendation ? "Recommended for you" : "YOUR NEXT STEP"}</T>
              <T bold size={23}>{recommended.title}</T>
              <T>{recommended.outcome}</T>
              {progress?.recommendation && <T size={13} color={c.muted}>{progress.recommendation.message}</T>}
              <View style={{ ...between, flexWrap: "wrap" }}>
                {recommended.lesson && <T size={13} color={c.muted}>{recommended.lesson.minutes} min</T>}
                <T size={13} color={c.muted}>{nodeKinds[recommended.kind]}</T>
              </View>
              <JourneyAction title={active ? "Resume activity" : nextState.status === "reinforce" ? "Retry lesson" : recommended.lesson ? "Start lesson" : "Start assessment"}
                onPress={() => launch(recommended.id)} />
              {!active && recommended.practiceMinutes && <JourneyAction secondary title={'Timed assessment · ' + recommended.practiceMinutes + ' min'} onPress={() => launch(recommended.id, true)} />}
            </View>}
          {unit.challenge && (!progress?.chapters.includes(unit.chapter.id) || active?.target === unit.challenge.id) &&
            <JourneyAction secondary title="Chapter challenge" onPress={() => showNode(unit.challenge!)} />}
          {(completed === unit.nodes.length || later) && <View style={{ gap: 9, borderTopWidth: 1, borderColor: c.line, paddingVertical: 13 }}>
            <View style={row}><MilestoneMark /><T bold size={17} style={{ flex: 1 }}>{completed === unit.nodes.length ? "Unit complete" : "Beyond this unit"}</T></View>
            {completed === unit.nodes.length && <T color={c.muted}>{progress?.finalPassed && !later ? "The final assessment is recorded. Revisit any lesson to review." : "All steps in this unit are recorded."}</T>}
            {later && <JourneyAction secondary title={'Next unit · ' + later.title} onPress={() => chooseUnit(later)} />}
          </View>}
          {earlier && <Tap onPress={() => chooseUnit(earlier)} style={{ ...row, minHeight: 44 }}>
            <ChevronLeft size={18} color={c.muted} /><T color={c.muted}>Previous unit</T>
          </Tap>}
          {!course.preview && !!progress?.due && <JourneyAction secondary title={'Review due concepts · ' + progress.due} onPress={() => review(course.level)} />}
        </View>
      </> : <View style={{ paddingVertical: 24, gap: 10 }}>
        <T bold size={22}>In development</T><T>{section.outcome}</T><T color={c.muted}>This section has no lessons in this edition.</T>
      </View>}
    </ScrollView>
    {sheet?.kind === "sections" && <SectionSelector sections={sections} current={section} course={course} progress={progress}
      close={close} reducedMotion={reducedMotion} choose={choose} />}
    {sheet?.kind === "units" && <JourneySheet title="Choose a unit" eyebrow={section.title} close={close} reducedMotion={reducedMotion}>
      {section.units.map(item => <Tap key={item.id} onPress={() => chooseUnit(item)} selected={item === unit}
        label={"Unit " + item.number + ", " + item.title} style={{ minHeight: 52, padding: 12, borderRadius: 11, backgroundColor: item === unit ? c.panel : c.rail }}>
        <T bold>{item.number} · {item.title}</T>
      </Tap>)}
    </JourneySheet>}
    {sheet?.kind === "guide" && unit && <UnitGuide unit={unit} course={course} close={close} reducedMotion={reducedMotion} />}
    {preview && previewUnit && <LessonPreview node={preview} state={nodeState(preview, previewUnit, course, progress)}
      course={course} active={active} progressLoaded={!!progress} fraction={fraction} reducedMotion={reducedMotion} close={close} launch={launch} />}
  </>;
}

function UnitProgress({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const c = useJourneyColors();
  const fill = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    if (reducedMotion) { fill.setValue(value); return; }
    const motion = Animated.timing(fill, { toValue: value, duration: 220, useNativeDriver: false });
    motion.start();
    return () => motion.stop();
  }, [fill, reducedMotion, value]);
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    accessibilityLabel="Unit progress" style={{ height: 5, borderRadius: 3, backgroundColor: c.line }}>
    <Animated.View style={{ height: 5, borderRadius: 3, backgroundColor: c.passed,
      width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
  </View>;
}

function UnitGuide({ unit, course, close, reducedMotion }: { unit: Unit; course: CourseRoadmap; close: () => void; reducedMotion: boolean }) {
  const c = useJourneyColors();
  const firstLesson = unit.nodes.find(node => node.lesson)?.id;
  const excerpt = useQuery({
    queryKey: ["course-guide", course.id, course.version, firstLesson],
    enabled: !!firstLesson,
    retry: false,
    queryFn: ({ signal }) => cachedContent<{ title: string; blocks: LessonBlock[] }>('/courses/' + course.id + '/guide/' + firstLesson, signal),
  });
  const material = excerpt.data?.value;
  return <JourneySheet title={unit.title} eyebrow={'Unit ' + unit.number + ' guide'} close={close} reducedMotion={reducedMotion}>
    <T>{unit.chapter.outcome}</T>
    <T bold>Learning objectives</T>
    {unit.nodes.flatMap(node => node.lesson ? node.lesson.objectives.map(objective =>
      <T key={node.id + ":" + objective.id} color={c.muted}>• {objective.outcome}</T>) : [])}
    {!!material?.blocks.length && <View style={{ backgroundColor: c.panel, borderRadius: 12, padding: 13, gap: 10 }}>
      <T bold>From {material.title}</T>
      {material.blocks.map(block => "text" in block ? <T key={block.title}>{block.text}</T>
        : "japanese" in block ? <View key={block.title} style={{ gap: 4 }}>
          <T bold size={18}>{block.japanese}</T><T color={c.muted}>{block.english}</T>
        </View> : null)}
    </View>}
    <T size={13} color={c.muted}>The full guide is still in development. Open a lesson for its complete instruction and any audio.</T>
  </JourneySheet>;
}

function SectionSelector({ sections, current, course, progress, close, reducedMotion, choose }: {
  sections: Section[]; current: Section; course: CourseRoadmap; progress?: CourseProgress;
  close: () => void; reducedMotion: boolean; choose: (section: number, unit?: Unit) => void;
}) {
  const c = useJourneyColors();
  return <JourneySheet title="Choose a section" eyebrow="Your N5 journey" close={close} reducedMotion={reducedMotion}>
    {sections.map(section => {
      const steps = section.units.flatMap(unit => unit.nodes.map(node => nodeState(node, unit, course, progress)));
      const status = !steps.length || course.preview && !course.playablePreview ? "Development preview" : !progress ? "Progress unavailable"
        : steps.some(step => step.eligible) ? steps.filter(step => step.done).length + " of " + steps.length + " steps complete"
        : "Locked · " + steps.length + " steps";
      return <Tap key={section.number} selected={section === current} onPress={() => choose(section.number, section.units[0])}
        style={{ minHeight: 54, padding: 12, gap: 4, borderRadius: 11, backgroundColor: section === current ? c.panel : c.rail }}>
        <T bold>{section.number} · {section.title}</T>
        <T size={14}>{section.outcome}</T>
        <T size={12} color={c.muted}>{status}</T>
      </Tap>;
    })}
  </JourneySheet>;
}

function LessonPreview({ node, state, course, active, progressLoaded, fraction, reducedMotion, close, launch }: {
  node: Node; state: ReturnType<typeof nodeState>; course: CourseRoadmap; active?: CourseProgress["active"]; progressLoaded: boolean;
  fraction?: number; reducedMotion: boolean; close: () => void; launch: (id: string, timed?: boolean) => void;
}) {
  const c = useJourneyColors();
  const [references, showReferences] = useState(false);
  const [limit, setLimit] = useState(24);
  const related = useQuery({ queryKey: ["course-references", course.id, course.version, node.id], enabled: references && !!node.lesson,
    queryFn: ({ signal }) => cachedContent<{ data: CourseReference[] }>('/courses/' + course.id + '/references/' + node.id, signal) });
  const anotherActive = active?.target !== node.id ? active : undefined;
  const missing = state.status === "unpublished" ? "This activity is part of the development preview. It is unavailable to start."
    : !progressLoaded ? "Sync your progress to check availability."
    : state.requirements.length ? "Complete these activities to unlock this step."
    : "This step is currently unavailable.";
  const startLabel = state.status === "in-progress" ? "Resume activity" : node.lesson ? state.done ? "Review lesson" : state.status === "reinforce" ? "Retry lesson" : "Start lesson"
    : state.done ? "Retry assessment" : node.placement && state.status !== "current" ? "Try placement" : node.practiceMinutes ? "Start untimed assessment" : "Start assessment";
  return <JourneySheet title={node.title} eyebrow={nodeKinds[node.kind] + " · " + statusLabels[state.status]} close={close} reducedMotion={reducedMotion}>
    <T>{node.outcome}</T>
    {!!(node.lesson?.minutes ?? node.minutes) && <T size={14} color={c.muted}>{node.lesson?.minutes ?? node.minutes} min</T>}
    {node.placement && <T color={c.muted}>This checkpoint is resumable. Demonstrated kana skills can count toward earlier lessons.</T>}
    {state.status === "in-progress" && fraction !== undefined && <Meter value={100 * fraction} color={c.passed} />}
    {state.status === "verified" && <T color={c.muted}>{course.playablePreview
      ? "You recognised these kana in the unit milestone." : "You demonstrated this lesson’s objectives in a chapter challenge."}</T>}
    {state.status === "reinforce" && <T color={c.muted}>Your previous attempt left some objectives to practise.</T>}
    {!state.eligible && <T color={c.muted}>{missing}</T>}
    {!state.eligible && progressLoaded && (!course.preview || course.playablePreview) && state.requirements.map(title => <T key={title}>• {title}</T>)}
    {state.eligible && anotherActive && <T color={c.muted}>Finish your saved activity before starting another.</T>}
    {state.eligible && anotherActive && <JourneyAction title="Resume saved activity" onPress={() => launch(anotherActive.target)} />}
    {state.eligible && !anotherActive && <JourneyAction title={startLabel} onPress={() => launch(node.id)} />}
    {state.eligible && !active && !!node.practiceMinutes && <JourneyAction secondary title={'Timed assessment · ' + node.practiceMinutes + ' min'} onPress={() => launch(node.id, true)} />}
    {!!node.lesson && !course.playablePreview && <JourneyAction secondary title={references ? "Hide catalog entries" : "Show related catalog entries"} onPress={() => showReferences(value => !value)} />}
    {references && <>
      {!related.data && (related.error && !related.isFetching ? <T color={c.muted}>{related.error.message}</T>
        : <LoadingSpinner label="Loading catalog entries…" />)}
      {related.error && <JourneyAction secondary title="Retry catalog entries" onPress={() => { void related.refetch(); }} />}
      {related.data && !related.data.value.data.length && <T color={c.muted}>This lesson has no linked catalog entries.</T>}
      {related.data?.value.data.slice(0, limit).map(entry => <T key={entry.kind + ":" + entry.ref} size={14}>
        {entry.label}{entry.reading && entry.reading !== entry.label ? ' · ' + entry.reading : ""}
      </T>)}
      {(related.data?.value.data.length ?? 0) > limit && <JourneyAction secondary title="Show more entries" onPress={() => setLimit(value => value + 24)} />}
      {!!related.data?.value.data.length && <T size={12} color={c.muted}>OpenJLPT · CC BY-SA 4.0</T>}
    </>}
  </JourneySheet>;
}

