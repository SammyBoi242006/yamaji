import React from "react";
import { View } from "react-native";
import type { Journal } from "../Journal";
import { levelTotals } from "../levelTotals";
import type { Level } from "../study";
import { between, T, useTheme } from "../ui";

export function LevelProgress({ level, journal, learner }: { level: Level; journal: Journal; learner: string }) {
  const c = useTheme();
  const totals = levelTotals(level, journal, learner);
  return <View style={{ gap: 13, backgroundColor: c.surface, padding: 16, borderRadius: 21 }}>
    {totals.map(({ kind, total, count }, i) => {
      const color = ["#D44F42", "#369752", "#3983CC", "#8952BA"][i];
      return <View key={kind} style={between}>
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
          <T bold size={20} color="white">{["字","語","文","部"][i]}</T>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={between}>
            <T bold size={14}>{kind}</T>
            <T size={12} color={c.muted}>{count} / {total} learned</T>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.rail }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${total ? Math.min(100, count * 100 / total) : 0}%` }}/>
          </View>
        </View>
      </View>;
    })}
  </View>;
}
