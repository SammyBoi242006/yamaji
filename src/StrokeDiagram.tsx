import React, { useState } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { apiRequest } from "./api";
import { LoadingSpinner } from "./LoadingSpinner";
import { between, Label, Link, Panel, T, Tap, useTheme } from "./ui";
import { formatKanjiReadings, type KanjiReading } from "./libraryData";

export function strokeOrder(character: string) {
  return queryOptions({
    queryKey: ["library", "stroke-order", character],
    queryFn: async ({ signal }) => {
      const { data } = await apiRequest<{ data: { readings: KanjiReading[]; stroke_order: { paths: string[] } | null } }>("/kanji/" + encodeURIComponent(character), undefined, { signal });
      return data;
    },
  });
}

export function StrokeDiagram({ character, readings = false }: { character: string; readings?: boolean }) {
  const result = useQuery(strokeOrder(character));
  const paths = result.data?.stroke_order?.paths ?? [];
  const readingText = readings && result.data ? formatKanjiReadings(result.data.readings) : "";
  return <Panel style={{ borderRadius: 21, borderWidth: 0, padding: 18 }}>
    {!!readingText && <><Label>READINGS</Label><T style={{ lineHeight: 24 }}>{readingText}</T></>}
    <Label>STROKE ORDER</Label>{paths.length ? <StrokeSequence key={character} character={character} paths={paths} />
    : result.isFetching ? <LoadingSpinner label="Loading strokes…" />
    : result.error ? <Link title="Retry stroke order" onPress={() => { void result.refetch(); }} /> : <T>Stroke order is unavailable.</T>}</Panel>;
}

export function StrokeSequence({ character, paths }: { character: string; paths: string[] }) {
  const c = useTheme();
  const [selectedStep, setStep] = useState(1);
  const step = Math.min(selectedStep, paths.length);
  return <>
    <Svg style={{ alignSelf: "center" }} width={160} height={160} viewBox="0 0 109 109" accessibilityLabel={character + ", stroke " + step + " of " + paths.length}>
      <Path d="M0 54.5H109M54.5 0V109" fill="none" stroke={c.line} strokeDasharray="3 3"/>
      {paths.map((d, i) => <Path key={i} d={d} fill="none" stroke={i + 1 === step ? c.accent : c.ink} opacity={i < step ? 1 : 0.14} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
    <View style={between}>
      <Tap disabled={step === 1} onPress={() => setStep(step - 1)}
        style={{ padding: 12, backgroundColor: c.rail, borderRadius: 14 }}>
        <T bold size={14}>Previous</T>
      </Tap>
      <T size={14}>{step} / {paths.length}</T>
      <Tap disabled={step === paths.length} onPress={() => setStep(step + 1)}
        style={{ padding: 12, backgroundColor: c.wash, borderRadius: 14 }}>
        <T bold size={14} color={c.accent}>Next</T>
      </Tap>
    </View>
    <T size={12} color={c.muted}>Adapted from KanjiVG, Ulrich Apel and contributors, CC BY-SA 3.0</T>
  </>;
}

