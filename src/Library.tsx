import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { Text, TextInput } from "./theme/typography";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Search from "lucide-react-native/icons/search";
import { StrokeDiagram } from "./StrokeDiagram";
import { LoadingSpinner } from "./LoadingSpinner";
import { AudioButton } from "./StudyScreens";
import { apiRequest } from "./api";
import { collectionPage, grammarIndex, grammarTitle, levelCounts, libraryCount, pageSize, relatedWords, type Deck, type LibraryItem, type Shelf } from "./libraryData";
import { levels, motifs, subjects, type Level, type Subject } from "./study";
import { between, Button, Label, Link, Panel, row, T, Tap, useTheme } from "./ui";

export const libraryLight = {
  library: true,
  bg: "#F3F2FB", surface: "#FDFCFF", rail: "#E9E7F6", ink: "#25223B", muted: "#5F5A73",
  line: "#CECADE", accent: "#58428C", wash: "#E5DFF8", green: "#443773",
  button: "#51407F", onButton: "#FAF7FF",
};
export const libraryDark = {
  library: true,
  bg: "#161522", surface: "#272538", rail: "#201E30", ink: "#F6F3FF", muted: "#C6BFD6",
  line: "#514B68", accent: "#D0BAFF", wash: "#3E3459", green: "#483B71",
  button: "#D0BAFF", onButton: "#271B42",
};

export const levelColors = { N5: "#B8DECD", N4: "#B8D3FA", N3: "#F2D896", N2: "#EDB8C2", N1: "#CDBCF2" };
export const levelNames = ["Foundations", "Elementary", "Intermediate", "Upper intermediate", "Advanced"];

function LevelBadge({ level }: { level: Level }) {
  return <View style={{ backgroundColor: levelColors[level], alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 }}>
    <T size={12} bold color="#29263B">{level}</T>
  </View>;
}

function Loading({ error, retry }: { error?: string; retry: () => void }) {
  if (error) return <Panel><T>{error}</T><Link title="Try again" onPress={retry} /></Panel>;
  return <LoadingSpinner label="Loading entries…" />;
}

function entryCount(total: number) {
  return `${total.toLocaleString()} ${total === 1 ? "entry" : "entries"}`;
}

export function Library({ initial, browse }: { initial: Subject; browse: (shelf: Shelf) => void }) {
  const c = useTheme();
  const [kind, setKind] = useState(initial);
  const counts = useQuery(levelCounts());
  const total = libraryCount({ kind, scope: "All" }, counts.data);
  return <View style={{ gap: 16 }}>
    <View style={{ ...row, gap: 3, borderRadius: 16, padding: 4, backgroundColor: c.rail, borderWidth: 1, borderColor: c.line }}>
      {subjects.map(s => <Tap key={s} selected={kind === s} onPress={() => setKind(s)} style={{ flex: 1, alignItems: "center", minHeight: 46, justifyContent: "center", borderRadius: 12, backgroundColor: kind === s ? c.wash : "transparent" }}>
        <T size={14} bold color={kind === s ? c.accent : c.muted} style={{ textAlign: "center" }}>{s === "Vocabulary" ? "Vocab" : s}</T>
      </Tap>)}
      <Tap onPress={() => browse({ kind: "Radicals", scope: "All" })} style={{ flex: 1.2, minHeight: 46, alignItems: "center", justifyContent: "center" }}>
        <T size={14} bold color={c.muted} style={{ textAlign: "center" }}>Radical</T>
      </Tap>
    </View>
    <Tap onPress={() => browse({ kind, scope: "All" })} style={{ ...between, padding: 22, minHeight: 114, backgroundColor: c.green, borderRadius: 19 }}>
      <View style={{ flex: 1, gap: 8 }}><T size={26} bold color="#FBF9FF">All {kind.toLowerCase()}</T><T size={14} color="#E4DAFC">{entryCount(total)}</T></View>
      <T size={45} display color="#DDD1FA">{motifs[kind]}</T><ArrowUpRight size={18} color="#DDD1FA" />
    </Tap>
    <Label>Browse by level</Label>
    <View style={{ gap: 8 }}>{levels.map((level, i) => <Tap key={level} onPress={() => browse({ kind, scope: level })} style={{ ...between, minHeight: 72, paddingHorizontal: 15, paddingVertical: 10, backgroundColor: c.surface, borderRadius: 14, borderColor: c.line, borderWidth: 1 }}>
      <View style={{ justifyContent: "center" }}><LevelBadge level={level} /></View>
      <View style={{ flex: 1 }}><T bold>{levelNames[i]}</T><T size={13} color={c.muted}>{entryCount(libraryCount({ kind, scope: level }, counts.data))}</T></View>
      <ChevronRight size={18} color={c.muted} />
    </Tap>)}</View>
  </View>;
}

function EntryRow({ item, kind, learned, open }: { item: LibraryItem; kind: Shelf["kind"]; learned: boolean; open: () => void }) {
  const c = useTheme();
  const glyph = kind === "Kanji" || kind === "Radicals";
  const grammar = kind === "Grammar" ? grammarTitle(item.term) : null;
  const subtitle = kind === "Vocabulary" ? item.reading + " · " + item.meaning : grammar ? item.meaning : item.reading || item.meaning;
  return <Tap onPress={open} label={[item.term, subtitle, learned && "learned"].filter(Boolean).join(", ")} style={{ flex: 1, minWidth: 0, minHeight: glyph ? 128 : 82, gap: 8, justifyContent: "space-between", padding: glyph ? 12 : 15, borderWidth: 1, borderColor: c.line, borderRadius: glyph ? 16 : 12, backgroundColor: c.surface }}>
    <View style={between}>{kind === "Radicals" ? <Label>部首</Label> : <LevelBadge level={item.level} />}
      {grammar && <Text numberOfLines={1} style={{ flex: 1, color: c.muted, fontSize: 12 }}>{grammar.qualifier ?? item.tags?.join(" · ")}</Text>}
      {learned ? <T color={c.accent}>✓</T> : <ArrowUpRight size={15} color={c.muted} />}</View>
    <Text numberOfLines={1} style={{ fontSize: glyph ? 36 : 22, color: c.ink, fontWeight: "600" }}>{grammar?.forms[0] ?? item.term}</Text>
    <Text numberOfLines={glyph ? 1 : 2} style={{ color: c.muted, fontSize: 14 }}>{subtitle}</Text>
  </Tap>;
}

export function Collection({ kind, scope, learned, back, open }: Shelf & { learned: string[]; back: () => void; open: (deck: Deck) => void }) {
  const c = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const columns = kind === "Kanji" || kind === "Radicals" ? Math.min(5, Math.max(1, Math.floor((width - 32) / (98 * fontScale)))) : 1;
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");
  const [choosingTopic, setChoosingTopic] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (query.trim() === search) return;
    const timer = setTimeout(() => { setOffset(0); setSearch(query.trim()); }, 220);
    return () => clearTimeout(timer);
  }, [query, search]);
  const serverQuery = kind === "Grammar" ? "" : search;
  const result = useQuery(kind === "Grammar" ? grammarIndex(scope) : collectionPage({ kind, scope }, offset, serverQuery));
  const items = useMemo(() => {
    const entries = result.data?.items ?? [];
    if (kind !== "Grammar") return entries;
    const text = query.toLowerCase().trim();
    return entries.filter(i => (!topic || i.tags?.includes(topic)) && [i.term, i.meaning, i.reading, ...(i.tags ?? [])].some(s => s.toLowerCase().includes(text)));
  }, [result.data, query, topic, kind]);
  const topics = useMemo(() => Array.from(new Set(result.data?.items.flatMap(i => i.tags ?? []))).sort(), [result.data]);
  const total = kind === "Grammar" ? items.length : result.data?.total ?? 0;
  const counts = useQuery({ ...levelCounts(), enabled: kind !== "Radicals" });
  const searchPending = kind !== "Grammar" && query.trim() !== search;
  const filtered = !!(query.trim() || topic);
  const displayCount = searchPending ? undefined : result.data ? total : filtered ? undefined : libraryCount({ kind, scope }, counts.data);
  return <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 14, gap: 12 }}>
    <View style={row}><Tap label="Back to study library" onPress={back} style={{ padding: 12, backgroundColor: c.rail, borderRadius: 12 }}><ArrowLeft size={20} color={c.ink} /></Tap>
      <View style={{ flex: 1 }}><T bold size={24}>{kind === "Grammar" ? "Grammar topics" : kind === "Radicals" ? "Radical index" : kind + " library"}</T>
        <T size={13} color={c.muted}>{scope === "All" ? "All levels" : scope}{displayCount !== undefined ? ` · ${entryCount(displayCount)}` : ""}</T></View></View>
    <View style={{ ...row, minHeight: 48, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 12, borderRadius: 13 }}>
      <Search size={18} color={c.muted} /><TextInput accessibilityLabel={"Search " + kind} placeholder={kind === "Grammar" ? "Search pattern, meaning or topic" : "Search Japanese " + kind.toLowerCase()} placeholderTextColor={c.muted} value={query} onChangeText={setQuery} style={{ flex: 1, minHeight: 48, color: c.ink }} />
      {!!query && <Tap label="Clear search" onPress={() => setQuery("")} style={{ padding: 10 }}><T>×</T></Tap>}
    </View>
    {kind === "Grammar" && topics.length > 0 && <View style={{ ...between, borderBottomWidth: 1, borderColor: c.line }}>
      <Tap label="Choose grammar topic" onPress={() => setChoosingTopic(true)} style={{ ...row, minHeight: 44 }}><T bold>{topic || "All topics"}</T><T color={c.accent}>⌄</T></Tap>
      {!!topic && <Link title="Reset" onPress={() => setTopic("")} />}
    </View>}
    {choosingTopic && <Modal transparent animationType="fade" onRequestClose={() => setChoosingTopic(false)}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" }}>
        <Pressable accessibilityLabel="Close topic picker" onPress={() => setChoosingTopic(false)} style={{ position: "absolute", inset: 0 }} />
        <View style={{ maxHeight: "72%", borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, backgroundColor: c.surface }}>
          <View style={between}><T size={22} bold>Grammar topics</T><Link title="Close" onPress={() => setChoosingTopic(false)} /></View>
          <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>{["", ...topics].map(t => <Tap key={t} selected={t === topic} onPress={() => { setTopic(t); setChoosingTopic(false); }} style={{ ...between, minHeight: 46, borderBottomWidth: 1, borderColor: c.line }}>
            <T>{t || "All topics"}</T>{t === topic && <T color={c.accent}>✓</T>}
          </Tap>)}</ScrollView>
        </View>
      </View>
    </Modal>}
    {!result.data ? <Loading error={result.isFetching ? undefined : result.error?.message} retry={() => { void result.refetch(); }} /> :
      <FlatList key={columns + ":" + offset + ":" + search + ":" + topic} data={items} numColumns={columns} keyExtractor={i => i.id} keyboardShouldPersistTaps="handled"
        columnWrapperStyle={columns > 1 ? { gap: 8 } : undefined} contentContainerStyle={{ paddingBottom: 24, gap: 8 }}
        renderItem={({ item, index }) => <View style={{ width: columns === 1 ? "100%" : (width - 32 - (columns - 1) * 8) / columns }}>
          <EntryRow item={item} kind={kind} learned={learned.includes(item.id)} open={() => open({ kind, scope, items, initial: index, total, offset, query: serverQuery })} /></View>}
        ListEmptyComponent={<T color={c.muted}>No entries match this search.</T>}
        ListFooterComponent={kind !== "Grammar" && total > pageSize ? <View style={{ ...between, paddingVertical: 12 }}>
          <Tap disabled={!offset} onPress={() => setOffset(offset - pageSize)} style={{ padding: 10 }}><T>Previous</T></Tap>
          <T size={13}>{offset + 1}–{offset + items.length} of {total.toLocaleString()}</T>
          <Tap disabled={offset + items.length >= total} onPress={() => setOffset(offset + pageSize)} style={{ padding: 10 }}><T>Next</T></Tap>
        </View> : undefined} />}
  </View>;
}

type Extras = { words?: LibraryItem[]; example?: string; translation?: string };
function useExtras(item: LibraryItem) {
  const result = useQuery<Extras>({
    queryKey: ["library", "extras", item.subject, item.id],
    enabled: !item.linkedKanji && item.subject !== "Grammar",
    queryFn: async ({ signal }) => {
      if (item.subject === "Kanji") return { words: await relatedWords(item.term, signal) };
      if (item.subject === "Vocabulary") {
        const result = await apiRequest<{data: {japanese: string; english: string}[]}>("/vocabulary/" + encodeURIComponent(item.id) + "/sentences?limit=1", undefined, { signal });
        return { example: result.data[0]?.japanese, translation: result.data[0]?.english };
      }
      return {};
    },
  });
  return { ...result.data, loading: result.isFetching && !result.data,
    error: result.error && !result.data && !result.isFetching ? "Related content could not be loaded." : undefined, retry: result.refetch };
}

function CardContent({ item, readings, speed, learned, toggle, word, adaptive }: { item: LibraryItem; readings: boolean; speed: number; learned: string[]; toggle: (id: string) => void; word: (item: LibraryItem) => void; adaptive?: boolean }) {
  const c = useTheme();
  const extras = useExtras(item);
  const example = extras.example || item.example;
  const pattern = item.subject === "Grammar" ? grammarTitle(item.term) : null;
  const [showWords, setShowWords] = useState(false);
  return <View style={{ gap: 14 }}>
    <Panel><Label>{item.linkedKanji ? "RADICAL" : item.level + " · " + item.subject.toUpperCase()}</Label>
      {pattern ? <>
        {pattern.qualifier && <T size={15} bold color={c.accent}>{pattern.qualifier}</T>}
        {pattern.forms.map((form,i) => <T key={i} size={i === 0 ? 28 : 20} bold={i === 0}>{form}</T>)}
        <T size={18}>{item.meaning}</T>
      </> : <View style={{ gap: 10, paddingVertical: 18, alignItems: "center", backgroundColor: c.rail, borderRadius: 12 }}>
        <T display size={item.term.length > 5 ? 30 : 54}>{item.term}</T>
      </View>}
      {!pattern && <T size={20}>{item.meaning}</T>}
      {readings && (item.on || item.kun ? <View style={{ gap: 6 }}>{!!item.kun && <T>Kun’yomi   {item.kun}</T>}{!!item.on && <T>On’yomi   {item.on}</T>}</View> : !!item.reading && <T color={c.muted}>{item.reading}</T>)}
      {!!item.strokes && <T size={13} color={c.muted}>{item.strokes} strokes</T>}
      {item.linkedKanji ? <T>{item.linkedKanji.length ? "Found in " + item.linkedKanji.join("、") : "No linked kanji yet."}</T> : <AudioButton text={item.subject === "Vocabulary" ? item.reading || item.term : pattern?.forms[0] ?? item.term} speed={speed} />}
      {adaptive ? <T size={13} color={c.muted}>Complete lessons and spaced reviews to master this kanji.</T>
        : <Button title={learned.includes(item.id) ? "Mark as learning" : "Mark as learned"} onPress={() => toggle(item.id)} />}
    </Panel>
    {pattern && !!item.formation && <Panel><Label>Formation</Label><T size={18}>{item.formation}</T>{!!item.notes && <T color={c.muted}>{item.notes}</T>}</Panel>}
    {item.subject === "Kanji" && !item.linkedKanji && <StrokeDiagram key={item.term} character={item.term} />}
    {example ? <Panel><Label>IN A SENTENCE</Label><T size={21}>{example}</T><T color={c.muted}>{extras.translation || item.translation}</T><AudioButton text={example} speed={speed} /></Panel> : null}
    {!example && item.subject === "Vocabulary" && extras.loading && <LoadingSpinner label="Loading example sentence…" />}
    {item.subject === "Kanji" && !item.linkedKanji && <Panel><Tap onPress={() => setShowWords(v => !v)} style={{ ...between, minHeight: 44 }}><T bold>Words with {item.term}</T><T color={c.muted}>{extras.words?.length ?? "…"}  {showWords ? "−" : "+"}</T></Tap>
      {showWords && (extras.words ? extras.words.length ? extras.words.map(entry => <Tap key={entry.id} onPress={() => word(entry)} style={{ ...between, minHeight: 52, borderTopWidth: 1, borderColor: c.line }}><View style={{ flex: 1 }}><T size={20}>{entry.term}</T><T size={13} color={c.muted}>{readings ? entry.reading + " · " : ""}{entry.meaning}</T></View><ChevronRight color={c.muted} size={17} /></Tap>) : <T>No linked words yet.</T> : extras.loading && <LoadingSpinner label="Loading words…" />)}
    </Panel>}
    {extras.error && <Loading error={extras.error} retry={extras.retry} />}
  </View>;
}
export function LibraryDeck({ deck, ...props }: { deck: Deck; readings: boolean; speed: number; learned: string[]; toggle: (id: string) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [index,setIndex] = useState(deck.offset + deck.initial);
  const offset = deck.items.length === deck.total ? 0 : Math.floor(index / pageSize) * pageSize;
  const page = useQuery({ ...collectionPage(deck, offset, deck.query), enabled: offset !== deck.offset });
  const items = offset === deck.offset ? deck.items : page.data?.items;
  const item = items?.[index - offset];
  const [selected, word] = useState<LibraryItem | null>(null);
  return <View style={{ gap: 12 }}>
    <View style={between}><Tap disabled={index === 0} onPress={() => setIndex(index - 1)} style={{ paddingVertical: 12 }}><T color={c.accent}>← Previous</T></Tap><T size={13}>{index + 1} of {deck.total.toLocaleString()}</T><Tap disabled={index + 1 >= deck.total} onPress={() => setIndex(index + 1)} style={{ paddingVertical: 12 }}><T color={c.accent}>Next →</T></Tap></View>
    {item ? <CardContent key={item.id} item={item} {...props} adaptive={deck.kind === "Kanji" && deck.scope !== "All"} word={word} /> : <Loading error={page.isFetching ? undefined : page.error?.message} retry={() => { void page.refetch(); }} />}
    {selected && <Modal transparent animationType="slide" onRequestClose={() => word(null)}><View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.48)", paddingTop: insets.top + 24 }}>
      <Pressable accessibilityLabel="Dismiss word" onPress={() => word(null)} style={{ position: "absolute", inset: 0 }} />
      <ScrollView style={{ flexGrow: 0, backgroundColor: c.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20 }} contentContainerStyle={{ gap: 12, padding: 18, paddingBottom: insets.bottom + 20 }}><View style={between}><T display size={24}>Vocabulary</T><Link title="Close" onPress={() => word(null)} /></View><CardContent item={selected} {...props} word={word} /></ScrollView>
    </View></Modal>}
  </View>;
}
