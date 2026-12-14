import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Image, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Search from "lucide-react-native/icons/search";
import { levelColors, levelNames, libraryDark } from "./Library";
import { kanjiIndex } from "./libraryData";
import radicals from "./radicals.json";
import { answer, fresh, plan, status, type Progress } from "./kana";
import { CharacterSession } from "./KanaLibrary";
import { prepareKanji, normalizeReading, radicalEntry, type StudyEntry } from "./kanjiLearning";
import { KanjiPractice } from "./KanjiPractice";
import { LoadingSpinner } from "./LoadingSpinner";
import { levels, type Level } from "./study";
import { TextInput } from "./theme/typography";
import { between, Meter, row, T, Tap, useTheme } from "./ui";

const states = ["New", "Learning", "Review", "Learned"] as const;
type State = typeof states[number];

const radicalItems = radicals.map(radicalEntry);
type Props = {
  level: Level | "Radicals"; progress?: Progress; speed: number; save: (p: Progress) => void;
  back: () => void; open: (item: StudyEntry) => void; celebration: React.ReactNode;
};

export function KanjiLevel(props: Props) {
  return props.level === "Radicals" ? <CharacterGrid {...props} entries={radicalItems} />
    : <KanjiGrid {...props} level={props.level} />;
}

function KanjiGrid(props: Props & { level: Level }) {
  const result = useQuery(kanjiIndex(props.level));
  return <CharacterGrid {...props} entries={result.data} retry={result.isError ? () => void result.refetch() : undefined} />;
}

function CharacterGrid({ level, entries, retry, progress = fresh, speed, save, back, open, celebration }: Props & {
  entries?: StudyEntry[]; retry?: () => void;
}) {
  const c = useTheme();
  const night = c.bg === libraryDark.bg;
  const isRadical = level === "Radicals";
  const title = isRadical ? "Radical index" : level + " Kanji";
  const all = useMemo(() => entries?.map(prepareKanji) ?? [], [entries]);
  const [query, search] = useState("");
  const [filter, select] = useState<State>();
  const [active, show] = useState(false);
  const [summary, setSummary] = useState<string[]>([]);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const { session, cards } = progress;
  const task = session?.queue[0];
  const current = all.find(k => k.glyph === task?.glyph);
  const colors = { New: c.surface, Learning: night ? "#644624" : "#FFE4AA",
    Review: night ? "#51407F" : "#D5C6FA", Learned: night ? "#245747" : "#ABE3C8" };
  const counts = { New: 0, Learning: 0, Review: 0, Learned: 0 };
  const q = query.trim().toLowerCase();
  const reading = normalizeReading(q);
  const visible = all.filter(k => {
    const state = status(cards[k.glyph], now);
    counts[state]++;
    return (!filter || state === filter) && (!q || k.glyph === q || k.meaning.toLowerCase().includes(q)
      || (k.radical && (String(k.radical.number) === q.replace(/^#/, "") || k.radical.forms.includes(q) || k.radical.linkedKanji.includes(q)))
      || (!!reading && k.readings.some(r => r.includes(reading))));
  });
  const upcoming = session ? [...session.group, ...session.reviews] : all.filter(k => !cards[k.glyph]).slice(0,4).map(k => k.glyph);
  const percent = Math.floor(100 * counts.Learned / (all.length || 1));
  function start(review = false) {
    save(plan(all, progress, Date.now(), review));
    show(true);
  }
  function submit(correct: boolean, confusedWith?: string) {
    if (!session) return;
    const updated = answer(progress, correct, Date.now(), confusedWith);
    if (!updated.session) {
      setSummary([...new Set(session.mistakes)]);
      tick(Date.now());
    }
    save(updated);
  }
  return <View style={{ flex: 1, gap: 10, paddingHorizontal: 16, paddingTop: 12 }}>
    <View style={row}>
      <Tap label="Back to study library" onPress={back} style={{ padding: 12, backgroundColor: c.rail, borderRadius: 12 }}>
        <ArrowLeft size={20} color={c.ink} />
      </Tap>
      <View style={{ flex: 1 }}>
        <T bold size={23}>{title}</T>
        <T size={13} color={c.muted}>{isRadical ? "部首 · Kangxi order" : levelNames[levels.indexOf(level)]}</T>
      </View>
    </View>
    {!all.length ? retry ?
      <Tap onPress={retry} style={{ padding: 18 }}><T>Couldn’t load {level}. Tap to retry.</T></Tap>
      : <LoadingSpinner label="Loading kanji…" /> : <>
      <FlatList data={visible} numColumns={5} keyExtractor={k => k.id} style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" initialNumToRender={9}
        ListHeaderComponent={<View style={{ gap: 12, paddingBottom: 9 }}>
          <View style={{ backgroundColor: isRadical ? "#D6C9F7" : levelColors[level], borderRadius: 20, overflow: "hidden", gap: 10, padding: 16 }}>
            <Image source={require("../assets/kana-study.png")} accessible={false} resizeMode="cover"
              style={{ position: "absolute", width: "112%", height: "140%", bottom: 0, opacity: 0.28 }} />
            <View style={between}>
              <T bold size={18} color="#29263B">{counts.Learned} of {all.length} learned</T>
              <T bold size={20} color="#29263B">{percent}%</T>
            </View>
            <Meter value={percent} color="#51407F" />
            <View style={between}>
              <T size={14} color="#29263B">{session ? "In progress" : upcoming.length ? "Up next" : "Review"}</T>
              <T bold color="#29263B" size={20}>{upcoming.length ? upcoming.join("  ") : counts.Review + " due"}</T>
            </View>
          </View>
          <View style={{ ...row, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
            <Search size={18} color={c.muted} />
            <TextInput value={query} onChangeText={search} placeholder={isRadical ? "Radical, number, name or meaning" : "Kanji, meaning or reading"} autoCorrect={false}
              accessibilityLabel={"Search " + title} placeholderTextColor={c.muted} style={{ flex: 1, minHeight: 46, color: c.ink }} />
            {!!q && <Tap label="Clear search" onPress={() => search("")} style={{ padding: 10 }}><T>×</T></Tap>}
          </View>
          <View style={{ ...row, gap: 5 }}>
            {states.map(s => <Tap key={s} selected={filter === s} onPress={() => select(filter === s ? undefined : s)}
              style={{ flex: 1, alignItems: "center", paddingVertical: 7, backgroundColor: colors[s],
                borderWidth: 1.5, borderColor: filter === s ? c.accent : "transparent", borderRadius: 12 }}>
              <T bold>{counts[s]}</T><T size={12}>{s}</T>
            </Tap>)}
          </View>
        </View>}
        ListEmptyComponent={<T color={c.muted}>No matches for this filter.</T>}
        renderItem={({ item }) => {
          const state = status(cards[item.glyph], now);
          return <View style={{ width: "20%", padding: 3 }}>
            <Tap label={item.glyph + ", " + state} onPress={() => open(item)}
              style={{ backgroundColor: colors[state], aspectRatio: 1, borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
              <T size={26}>{item.glyph}</T>
              {item.radical && <T size={10} color={c.muted}>#{item.radical.number}</T>}
            </Tap>
          </View>;
        }} />
      <View style={{ ...row, paddingBottom: 10 }}>
        {!session && counts.Review > 0 && counts.New > 0 && <Tap onPress={() => start(true)} style={{ padding: 12 }}>
          <T bold color={c.accent}>Review ({counts.Review})</T>
        </Tap>}
        <Tap onPress={() => start()} style={{ flex: 1, backgroundColor: c.button, paddingVertical: 15, borderRadius: 14, alignItems: "center" }}>
          <T bold color={c.onButton}>{session ? "Resume lesson" : counts.New ? "Learn " + upcoming.length + (isRadical ? " radicals" : " kanji") : counts.Review ? "Review " + (isRadical ? "radicals" : "kanji") : "Extra practice"}</T>
        </Tap>
      </View>
    </>}
    {!active && celebration}
    {active && <CharacterSession title={title} total={all.length} progress={progress} now={now} summary={summary}
      close={() => { show(false); tick(Date.now()); }} celebration={celebration}>
      {task && current ? <KanjiPractice item={current} pool={all} skill={task.skill} speed={speed} cards={cards} next={submit} />
        : <T>Kanji unavailable. Pause and try again.</T>}
    </CharacterSession>}
  </View>;
}
