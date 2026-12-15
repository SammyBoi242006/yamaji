import React from "react";
import { View, useWindowDimensions } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Check from "lucide-react-native/icons/check";
import type { Entry } from "./study";
import { Label, row, T } from "./ui";

export function DailyKanji({ entry, learned, expanded = false, readings = true }: {
  entry: Entry; learned: boolean; expanded?: boolean; readings?: boolean;
}) {
  const { width } = useWindowDimensions();
  const narrow = width < 375;
  const size = expanded ? narrow ? 90 : 112 : 78;
  return <View style={{ ...row, gap: expanded ? 18 : 14, padding: expanded ? 20 : 15,
    overflow: "hidden", borderRadius: 23, backgroundColor: "#FFF0D2" }}>
    <View pointerEvents="none" style={{ position: "absolute", right: narrow ? -25 : 0, bottom: 0, opacity: narrow || expanded ? .34 : .78 }}>
      <Svg width={155} height={104} viewBox="0 0 155 104">
        <Circle cx="125" cy="40" r="24" fill="#F59469"/>
        <Path d="M0 104Q52 79 93 40L104 40Q125 59 155 67V104Z" fill="#C6C8A5"/>
        <Path d="M72 59L93 40H104L125 56L107 50L106 56L96 49L88 56L89 51Z" fill="#FFFFED"/>
        <Path d="M32 104Q76 90 112 77T155 62V104Z" fill="#92AD8C"/>
        <Path d="M76 104Q124 80 155 84V104Z" fill="#58836A"/>
        <Path d="M121 14q5 -3 8 2q4 -7 10 -5M137 25q3 -2 5 1q3 -4 7 -3" stroke="#814D38" strokeWidth="1.6" fill="none"/>
      </Svg>
    </View>
    <View style={{ width: size, height: size, borderRadius: 17, alignItems: "center", justifyContent: "center",
      backgroundColor: "#FFFAEB", borderColor: "#E5C597", borderWidth: 1 }}>
      <Svg width={size - 8} height={size - 8} viewBox="0 0 100 100" style={{ position: "absolute" }}>
        <Path d="M0 50H100M50 0V100M0 0L100 100M0 100L100 0" stroke="#E8CBA4" strokeDasharray="4 4" fill="none"/>
      </Svg>
      <T size={size * .68} color="#263E33">{entry.term}</T>
    </View>
    <View style={{ flex: 1, gap: 5 }}>
      <Label color="#864425">{expanded ? "JLPT " + entry.level : "KANJI OF THE DAY"}</Label>
      <T bold size={expanded ? 26 : 21} color="#293D31" style={{ textTransform: "capitalize" }}>{entry.meaning}</T>
      {readings && <T size={expanded ? 19 : 16} color="#68442C">{entry.reading}</T>}
      {learned && <View style={{ ...row, gap: 4 }}>
        <Check size={14} color="#225533"/><T bold size={12} color="#225533">Learned</T>
      </View>}
    </View>
  </View>;
}
