import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { learnDurations, type LearnDuration, type LearnPace } from "../../supabase/functions/_shared/learn";
import { apiRequest } from "../api";
import { Chips, T } from "../ui";
import { LoadingSpinner } from "../LoadingSpinner";
import { JourneyAction, JourneySheet } from "./JourneySheet";
import { useJourneyColors } from "./LearningPath";

const paceLabels = { comfortable: "Comfortable", balanced: "Balanced", intensive: "Intensive" } as const;
const paces = Object.keys(paceLabels) as LearnPace[];
const durationLabels = learnDurations.map(minutes => minutes + " min");
type Settings = { learnPace: LearnPace; learnMinutes: LearnDuration };

export function LearnPreferencesSheet({ course, learner, token, close, reducedMotion }: {
  course: string; learner: string; token: string; close: () => void; reducedMotion: boolean;
}) {
  const c = useJourneyColors();
  const client = useQueryClient();
  const path = "/courses/" + course + "/preferences";
  const key = ["learn-preferences", learner, course];
  const current = useQuery({ queryKey: key, queryFn: () => apiRequest<Settings>(path, token) });
  const [draft, setDraft] = useState<Settings>();
  const settings = draft ?? current.data;
  const save = useMutation({
    mutationFn: (value: Settings) => apiRequest<Settings>(path, token, { method: "PATCH", body: JSON.stringify(value) }),
    onSuccess: value => { client.setQueryData(key, value); close(); },
  });
  return <JourneySheet title="Learning preferences" eyebrow="N5 Learn" close={close} reducedMotion={reducedMotion}>
    {!settings && (current.isError && !current.isFetching ? <JourneyAction title="Retry loading preferences" onPress={() => { void current.refetch(); }} />
      : <LoadingSpinner label="Loading preferences…" />)}
    {settings && <>
      <T bold>Learning pace</T>
      <Chips items={paces.map(pace => paceLabels[pace])} value={paceLabels[settings.learnPace]}
        choose={label => setDraft({ ...settings, learnPace: paces.find(pace => paceLabels[pace] === label)! })} />
      <T color={c.muted}>Pace adjusts optional practice. Each objective still uses its required activity.</T>
      <T bold>Session length</T>
      <Chips items={durationLabels} value={settings.learnMinutes + " min"} choose={label =>
        setDraft({ ...settings, learnMinutes: learnDurations[durationLabels.indexOf(label)] })} />
      <T color={c.muted}>Minutes guide the plan. You can pause and resume a lesson.</T>
      {save.isError && <T color={c.accent}>Yamaji couldn’t save these preferences. Try again.</T>}
      {save.isPending ? <LoadingSpinner label="Saving preferences…" /> : <JourneyAction title="Save preferences" onPress={() => save.mutate(settings)} />}
    </>}
  </JourneySheet>;
}
