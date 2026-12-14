import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Button, Chips, Label, Panel, T, Tap, row, useTheme } from "./ui";
import { entries, shuffle } from "./study";
const cards = entries.filter((e) => e.subject === "Kanji");
export function KanjiReel() {
  const [index, setIndex] = useState(0),
    [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % cards.length),
      5000,
    );
    return () => clearInterval(timer);
  }, [auto]);
  const e = cards[index];
  return (
    <Panel>
      <Label>
        {e.level} · CARD {index + 1} OF {cards.length}
      </Label>
      <T size={82} display style={{ textAlign: "center" }}>
        {e.term}
      </T>
      <T size={27} display style={{ textAlign: "center" }}>
        {e.reading} · {e.meaning}
      </T>
      <T style={{ textAlign: "center" }}>{e.example}</T>
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Button
          title={auto ? "Pause" : "Play slideshow"}
          onPress={() => setAuto((v) => !v)}
        />
        <Button
          title="Next card"
          onPress={() => setIndex((i) => (i + 1) % cards.length)}
        />
      </View>
    </Panel>
  );
}
const seasons = {
  Spring: [
    ["花", "flower"],
    ["雨", "rain"],
    ["鳥", "bird"],
  ],
  Summer: [
    ["海", "sea"],
    ["雲", "cloud"],
    ["風", "wind"],
  ],
  Autumn: [
    ["葉", "leaf"],
    ["栗", "chestnut"],
    ["月", "moon"],
  ],
  Winter: [
    ["雪", "snow"],
    ["氷", "ice"],
    ["星", "star"],
  ],
};
export function SeasonalMatch({ complete }: { complete: () => void }) {
  const c = useTheme();
  const [season, setSeason] = useState<keyof typeof seasons>("Spring"),
    [selected, select] = useState(""),
    [done, setDone] = useState<string[]>([]),
    [hint, setHint] = useState(""),
    [options, setOptions] = useState(() =>
      shuffle(seasons.Spring.map((p) => p[1])),
    );
  function reset(s: keyof typeof seasons) {
    setSeason(s);
    select("");
    setDone([]);
    setHint("");
    setOptions(shuffle(seasons[s].map((p) => p[1])));
  }
  function answer(word: string) {
    if (!selected) {
      setHint("Choose a Japanese character first.");
      return;
    }
    if (seasons[season].some(([j, en]) => j === selected && en === word)) {
      setDone((prev) => [...prev, selected]);
      if (done.length === 2) complete();
      select("");
      setHint("Matched.");
    } else setHint("Try another meaning.");
  }
  return (
    <Panel>
      <Chips
        items={Object.keys(seasons) as (keyof typeof seasons)[]}
        value={season}
        choose={reset}
      />
      <T>Pair each Japanese character with its English meaning.</T>
      <View style={{ ...row, alignItems: "flex-start" }}>
        {[seasons[season].map((p) => p[0]), options].map((column, i) => (
          <View key={i} style={{ flex: 1, gap: 9 }}>
            {column.map((v) => {
              const j = i ? seasons[season].find((p) => p[1] === v)![0] : v,
                matched = done.includes(j);
              return (
                <Tap
                  key={v}
                  onPress={() => {
                    if (!matched) {
                      if (i) answer(v);
                      else {
                        select(v);
                        setHint("");
                      }
                    }
                  }}
                  style={{
                    minHeight: 58,
                    justifyContent: "center",
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: c.line,
                    borderRadius: 8,
                    backgroundColor: selected === v ? c.wash : c.bg,
                    opacity: matched ? 0.55 : 1,
                  }}
                >
                  <T size={i ? 18 : 27}>
                    {matched ? "✓ " : ""}
                    {v}
                  </T>
                </Tap>
              );
            })}
          </View>
        ))}
      </View>
      <T>
        {done.length === 3
          ? "All three pairs matched."
          : hint || done.length + " of 3 pairs matched"}
      </T>
      {done.length === 3 && (
        <Button title="Play again" onPress={() => reset(season)} />
      )}
    </Panel>
  );
}
