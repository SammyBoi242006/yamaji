import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { Instruction } from "./CharacterFrame";
import { Sound } from "./CharacterQuestion";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { scramble } from "./tiles";
import { between, row, T, Tap } from "./ui";

export function ArrangeQuestion({ parts, cue, sound, speed, next }: {
  parts: string[]; cue: string; sound: string; speed: number; next?: (correct: boolean) => void;
}) {
  const c = useLessonColors();
  const [tiles] = useState(() => scramble(parts));
  const [order, setOrder] = useState<number[]>([]);
  const [result, check] = useState<boolean>();
  const locked = result !== undefined;
  const answer = parts.join("");
  const sentence = answer.endsWith("。");
  const remove = (id: number) => setOrder(order.filter(x => x !== id));
  function tile(id: number, placed: boolean) {
    const used = !placed && order.includes(id);
    return <Tap key={id} disabled={locked || used} label={(placed ? "Remove " : "Add ") + tiles[id]}
      onPress={() => placed ? remove(id) : setOrder([...order, id])}
      style={{ backgroundColor: placed ? c.selected : used ? c.rail : c.surface,
        borderRadius: 15, paddingHorizontal: 13, minHeight: 49, minWidth: 47, justifyContent: "center", alignItems: "center",
        borderWidth: 1, borderBottomWidth: 4, borderColor: placed ? c.selection : c.line }}>
      <T size={20} color={used ? "transparent" : c.ink}>{tiles[id]}</T>
    </Tap>;
  }
  return <View style={{ flex: 1, gap: 10 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "space-evenly", gap: 18, paddingVertical: 12 }}>
      <Instruction skill="arrange">{sentence ? "Build the Japanese sentence" : "Build the word"}</Instruction>
      <View style={{ alignItems: "center", gap: 12, padding: 18, backgroundColor: c.surface, borderRadius: 22 }}>
        <T bold size={21} style={{ textAlign: "center" }}>{cue}</T>
        <Sound manual item={{ sound }} speed={speed} heard={() => {}}/>
      </View>
      <View style={{ gap: 6 }}>
        <View style={between}>
          <T color={c.muted}>Your answer · {order.length}/{tiles.length}</T>
          <Tap disabled={locked || !order.length} onPress={() => setOrder([])} style={{ padding: 10 }}><T bold color={c.positive}>Clear</T></Tap>
        </View>
        <View style={{ ...row, flexWrap: "wrap", minHeight: 88, borderRadius: 18, padding: 12, backgroundColor: c.raised }}>
          {order.length ? order.map(id => tile(id, true)) : <T color={c.muted}>Tap the tiles below in order.</T>}
        </View>
      </View>
      <View style={{ ...row, flexWrap: "wrap", justifyContent: "center" }}>{tiles.map((_, id) => tile(id, false))}</View>
    </ScrollView>
    {locked ? <>
      <View accessibilityLiveRegion="polite" style={{ padding: 13, gap: 5, backgroundColor: result ? c.selected : c.correction, borderRadius: 16 }}>
        <T bold>{result ? "Correct!" : "We’ll revisit this"}</T><T size={19}>{answer}</T>
      </View>
      <LessonAction title="Continue" press={() => next?.(result)}/>
    </> : <View style={row}>
      <LessonAction secondary title="Reveal" press={() => check(false)}/>
      <LessonAction style={{ flex: 1 }} title="Check answer" disabled={order.length !== tiles.length}
        press={() => check(order.map(id => tiles[id]).join("") === answer)}/>
    </View>}
  </View>;
}
